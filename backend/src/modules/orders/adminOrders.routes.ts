import { Router } from 'express';
import { OrderStatus } from '@prisma/client';
import { z } from 'zod';
import { validateBody } from '../../middlewares/validate';
import {
  getAdminOrderDetail,
  listAdminOrders,
  updateOrderStatusByAdmin,
} from './orders.service';

export const adminOrdersRouter = Router();

const listQuerySchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const statusUpdateSchema = z.object({
  status: z.enum(['ACCEPTED', 'REFUSED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED']),
  reason: z.string().trim().max(300).optional(),
});

adminOrdersRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await listAdminOrders(query);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.get('/:id', async (req, res, next) => {
  try {
    const order = await getAdminOrderDetail(req.params.id);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.patch('/:id/status', validateBody(statusUpdateSchema), async (req, res, next) => {
  try {
    const order = await updateOrderStatusByAdmin(
      req.user!.id,
      String(req.params.id),
      req.body.status,
      req.body.reason
    );
    res.json({ order });
  } catch (err) {
    next(err);
  }
});
