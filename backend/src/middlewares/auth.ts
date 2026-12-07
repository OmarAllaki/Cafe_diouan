import { NextFunction, Request, Response } from 'express';
import { RoleName } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { verifyAccessToken } from '../lib/jwt';
import { forbidden, unauthorized } from '../lib/errors';

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: RoleName;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw unauthorized('UNAUTHORIZED', 'Jeton d’authentification manquant.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw unauthorized('UNAUTHORIZED', 'Jeton d’authentification manquant.');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw unauthorized('TOKEN_EXPIRED', 'Votre session a expiré.');
      }
      throw unauthorized('UNAUTHORIZED', 'Jeton d’authentification invalide.');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });

    if (!user) {
      throw unauthorized('UNAUTHORIZED', 'Utilisateur introuvable.');
    }

    if (!user.isActive) {
      throw forbidden('ACCOUNT_DISABLED', 'Votre compte a été désactivé.');
    }

    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.name,
      isActive: user.isActive,
    };

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Role guard:
 * - requireRole('CLIENT') -> only CLIENT
 * - requireRole('ADMIN') -> ADMIN or SUPER_ADMIN
 * - requireRole('SUPER_ADMIN') -> only SUPER_ADMIN
 */
export function requireRole(...roles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(unauthorized());
      return;
    }

    const userRole = req.user.role;
    const allowed = roles.some((required) => {
      if (required === 'ADMIN') {
        return userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';
      }
      return userRole === required;
    });

    if (!allowed) {
      next(forbidden('FORBIDDEN', 'Vous n’avez pas les droits nécessaires pour cette action.'));
      return;
    }

    next();
  };
}
