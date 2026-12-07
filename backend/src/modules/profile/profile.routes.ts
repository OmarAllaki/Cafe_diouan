import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { unauthorized } from '../../lib/errors';
import { comparePassword, hashPassword } from '../../lib/password';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import { toUserResponse } from '../../serializers';
import { passwordSchema } from '../auth/auth.schemas';

export const profileRouter = Router();

profileRouter.use(requireAuth);

const moroccanPhoneRegex = /^(\+212|0)[5-7]\d{8}$/;

const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  phone: z
    .string()
    .trim()
    .regex(moroccanPhoneRegex, 'Numéro de téléphone marocain invalide.')
    .nullable()
    .optional(),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format de date attendu : YYYY-MM-DD')
    .nullable()
    .optional(),
  marketingOptIn: z.boolean().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

profileRouter.patch('/', requireRole('CLIENT'), validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof updateProfileSchema>;

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(body.firstName !== undefined ? { firstName: body.firstName } : {}),
        ...(body.lastName !== undefined ? { lastName: body.lastName } : {}),
        customerProfile: {
          upsert: {
            create: {
              phone: body.phone ?? null,
              birthDate: body.birthDate ? new Date(`${body.birthDate}T00:00:00.000Z`) : null,
              marketingOptIn: body.marketingOptIn ?? false,
            },
            update: {
              ...(body.phone !== undefined ? { phone: body.phone } : {}),
              ...(body.birthDate !== undefined
                ? { birthDate: body.birthDate ? new Date(`${body.birthDate}T00:00:00.000Z`) : null }
                : {}),
              ...(body.marketingOptIn !== undefined ? { marketingOptIn: body.marketingOptIn } : {}),
            },
          },
        },
      },
      include: {
        role: true,
        customerProfile: true,
      },
    });

    res.json({ user: toUserResponse(updated, true) });
  } catch (err) {
    next(err);
  }
});

profileRouter.post('/change-password', validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      throw unauthorized();
    }

    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw unauthorized('INVALID_CREDENTIALS', 'Mot de passe actuel incorrect.');
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ message: 'Mot de passe modifié.' });
  } catch (err) {
    next(err);
  }
});
