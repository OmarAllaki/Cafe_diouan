import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { validateBody } from '../../middlewares/validate';
import {
  cancelClientOrder,
  createClientOrder,
  getClientOrderDetail,
  listClientOrders,
} from './orders.service';

export const clientOrdersRouter = Router();

clientOrdersRouter.use(requireAuth, requireRole('CLIENT'));

const createOrderSchema = z.object({
  arrivalAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  partySize: z.number().int().min(1).max(20).optional(),
  clientNote: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        note: z.string().trim().max(250).optional(),
      })
    )
    .min(1, 'Votre panier est vide.'),
});

const listQuerySchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const cancelSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

clientOrdersRouter.post('/', validateBody(createOrderSchema), async (req, res, next) => {
  try {
    const order = await createClientOrder(req.user!.id, req.body);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

clientOrdersRouter.get('/my', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await listClientOrders(req.user!.id, query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

clientOrdersRouter.get('/:id', async (req, res, next) => {
  try {
    const order = await getClientOrderDetail(req.user!.id, req.params.id);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

clientOrdersRouter.post('/:id/cancel', validateBody(cancelSchema), async (req, res, next) => {
  try {
    const order = await cancelClientOrder(req.user!.id, String(req.params.id), req.body.reason);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});
