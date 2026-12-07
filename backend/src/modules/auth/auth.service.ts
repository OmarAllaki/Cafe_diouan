import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { conflict, forbidden, unauthorized } from '../../lib/errors';
import { generateOpaqueToken, hashToken, signAccessToken } from '../../lib/jwt';
import { comparePassword, hashPassword } from '../../lib/password';
import { sendPasswordResetEmail } from '../../lib/mailer';
import { generateUniqueUsername } from '../../utils/username';
import { toUserResponse } from '../../serializers';
import { env } from '../../config/env';

function refreshExpiryDate(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
}

async function createRefreshTokenForUser(userId: string, userAgent?: string): Promise<string> {
  const rawToken = generateOpaqueToken(48);
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(rawToken),
      expiresAt: refreshExpiryDate(),
      userAgent: userAgent?.slice(0, 500),
    },
  });
  return rawToken;
}

export async function registerClient(
  input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
    marketingOptIn?: boolean;
  },
  userAgent?: string
) {
  const existingEmail = await prisma.user.findUnique({ where: { email: input.email } });
  if (existingEmail) {
    throw conflict('EMAIL_ALREADY_EXISTS', 'Un compte existe déjà avec cette adresse e-mail.');
  }

  const clientRole = await prisma.role.findUnique({ where: { name: 'CLIENT' } });
  if (!clientRole) {
    throw new Error('Role CLIENT missing in database. Run prisma:seed.');
  }

  const passwordHash = await hashPassword(input.password);

  // Retry up to 3 times on rare username unique collision
  let createdUser = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const username = await generateUniqueUsername(prisma, input.firstName, input.lastName);
    try {
      createdUser = await prisma.user.create({
        data: {
          username,
          email: input.email,
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          roleId: clientRole.id,
          isActive: true,
          customerProfile: {
            create: {
              phone: input.phone ?? null,
              marketingOptIn: input.marketingOptIn ?? false,
            },
          },
        },
        include: {
          role: true,
          customerProfile: true,
        },
      });
      break;
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002' &&
        attempt < 2
      ) {
        const target = (err.meta?.target as string[] | undefined) ?? [];
        if (target.includes('email')) {
          throw conflict('EMAIL_ALREADY_EXISTS', 'Un compte existe déjà avec cette adresse e-mail.');
        }
        continue;
      }
      throw err;
    }
  }

  if (!createdUser) {
    throw conflict('CONFLICT', 'Impossible de générer un nom d’utilisateur unique.');
  }

  const accessToken = signAccessToken({
    sub: createdUser.id,
    role: createdUser.role.name,
    username: createdUser.username,
  });
  const refreshToken = await createRefreshTokenForUser(createdUser.id, userAgent);

  return {
    accessToken,
    refreshToken,
    user: toUserResponse(createdUser),
  };
}

export async function loginUser(
  input: { identifier: string; password: string },
  userAgent?: string
) {
  const normalized = input.identifier.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalized }, { username: normalized }],
    },
    include: {
      role: true,
      customerProfile: true,
    },
  });

  if (!user) {
    throw unauthorized('INVALID_CREDENTIALS', 'Identifiant ou mot de passe incorrect.');
  }

  const valid = await comparePassword(input.password, user.passwordHash);
  if (!valid) {
    throw unauthorized('INVALID_CREDENTIALS', 'Identifiant ou mot de passe incorrect.');
  }

  if (!user.isActive) {
    throw forbidden('ACCOUNT_DISABLED', 'Votre compte a été désactivé.');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role.name,
    username: user.username,
  });
  const refreshToken = await createRefreshTokenForUser(user.id, userAgent);

  return {
    accessToken,
    refreshToken,
    user: toUserResponse(user),
  };
}

export async function rotateRefreshToken(rawToken: string | undefined, userAgent?: string) {
  if (!rawToken) {
    throw unauthorized('INVALID_REFRESH_TOKEN', 'Jeton de rafraîchissement manquant.');
  }

  const tokenHash = hashToken(rawToken);
  const record = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: { role: true },
      },
    },
  });

  if (!record || record.revokedAt || record.expiresAt <= new Date()) {
    throw unauthorized('INVALID_REFRESH_TOKEN', 'Jeton de rafraîchissement invalide ou expiré.');
  }

  if (!record.user.isActive) {
    throw forbidden('ACCOUNT_DISABLED', 'Votre compte a été désactivé.');
  }

  const newRawToken = generateOpaqueToken(48);
  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: record.userId,
        tokenHash: hashToken(newRawToken),
        expiresAt: refreshExpiryDate(),
        userAgent: userAgent?.slice(0, 500),
      },
    }),
  ]);

  const accessToken = signAccessToken({
    sub: record.user.id,
    role: record.user.role.name,
    username: record.user.username,
  });

  return {
    accessToken,
    refreshToken: newRawToken,
  };
}

export async function logoutRefreshToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      customerProfile: true,
    },
  });

  if (!user) {
    throw unauthorized();
  }

  return toUserResponse(user, true);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.isActive) {
    return;
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const resetUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password?token=${rawToken}`;
  await sendPasswordResetEmail(user.email, resetUrl);
}

export async function resetPasswordWithToken(rawToken: string, newPassword: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
  });

  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    throw unauthorized('INVALID_CREDENTIALS', 'Lien de réinitialisation invalide ou expiré.');
  }

  const passwordHash = await hashPassword(newPassword);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}
