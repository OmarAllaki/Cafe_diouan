import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { conflict, forbidden, notFound } from '../../lib/errors';
import { hashPassword } from '../../lib/password';
import { requireRole } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import { toUserResponse } from '../../serializers';
import { generateUniqueUsername } from '../../utils/username';
import { passwordSchema } from '../auth/auth.schemas';

export const adminUsersRouter = Router();

adminUsersRouter.use(requireRole('SUPER_ADMIN'));

const createAdminSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: passwordSchema,
});

const patchAdminSchema = z.object({
  isActive: z.boolean(),
});

adminUsersRouter.get('/', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        role: { name: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      },
      include: { role: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ users: users.map((u) => toUserResponse(u)) });
  } catch (err) {
    next(err);
  }
});

adminUsersRouter.post('/', validateBody(createAdminSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createAdminSchema>;
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      throw conflict('EMAIL_ALREADY_EXISTS', 'Un compte existe déjà avec cette adresse e-mail.');
    }

    const adminRole = await prisma.role.findUnique({ where: { name: 'ADMIN' } });
    if (!adminRole) {
      throw new Error('Role ADMIN missing in database.');
    }

    const username = await generateUniqueUsername(prisma, body.firstName, body.lastName);
    const passwordHash = await hashPassword(body.password);

    const created = await prisma.user.create({
      data: {
        username,
        email: body.email,
        passwordHash,
        firstName: body.firstName,
        lastName: body.lastName,
        roleId: adminRole.id,
        isActive: true,
      },
      include: { role: true },
    });

    res.status(201).json({ user: toUserResponse(created) });
  } catch (err) {
    next(err);
  }
});

adminUsersRouter.patch('/:id', validateBody(patchAdminSchema), async (req, res, next) => {
  try {
    if (req.params.id === req.user!.id) {
      throw forbidden('FORBIDDEN', 'Vous ne pouvez pas modifier votre propre statut.');
    }

    const target = await prisma.user.findFirst({
      where: {
        id: String(req.params.id),
        role: { name: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      },
      include: { role: true },
    });
    if (!target) throw notFound('Administrateur introuvable.');

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { isActive: req.body.isActive },
      include: { role: true },
    });

    res.json({ user: toUserResponse(updated) });
  } catch (err) {
    next(err);
  }
});
