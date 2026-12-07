import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { notFound } from '../../lib/errors';
import { validateBody } from '../../middlewares/validate';
import { toAdminProduct } from '../../serializers';
import { slugify } from '../../utils/slug';

export const adminProductsRouter = Router();

const priceSchema = z
  .union([z.number(), z.string()])
  .transform((v) => {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? n : NaN;
  })
  .refine((n) => !Number.isNaN(n) && n >= 0 && n <= 100000, 'Prix invalide.')
  .nullable()
  .optional();

const createProductSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  price: priceSchema,
  isAvailable: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().default(0),
});

const updateProductSchema = createProductSchema.partial().extend({
  isArchived: z.boolean().optional(),
});

const listQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  includeArchived: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  search: z.string().trim().optional(),
});

async function buildUniqueProductSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || 'produit';
  let candidate = base;
  let idx = 2;
  while (true) {
    const existing = await prisma.product.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${idx++}`;
  }
}

adminProductsRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const where: Prisma.ProductWhereInput = {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.includeArchived ? {} : { isArchived: false }),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }, { name: 'asc' }],
    });

    res.json({ products: products.map((p) => toAdminProduct(p)) });
  } catch (err) {
    next(err);
  }
});

adminProductsRouter.post('/', validateBody(createProductSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createProductSchema>;
    const cat = await prisma.category.findUnique({ where: { id: body.categoryId } });
    if (!cat) throw notFound('Catégorie introuvable.');

    const slug = await buildUniqueProductSlug(body.name);
    const created = await prisma.product.create({
      data: {
        categoryId: body.categoryId,
        name: body.name,
        slug,
        description: body.description ?? null,
        imageUrl: body.imageUrl ?? null,
        price: body.price !== undefined && body.price !== null ? new Prisma.Decimal(body.price.toFixed(2)) : null,
        isAvailable: body.isAvailable ?? true,
        sortOrder: body.sortOrder ?? 0,
      },
      include: { category: true },
    });

    res.status(201).json({ product: toAdminProduct(created) });
  } catch (err) {
    next(err);
  }
});

adminProductsRouter.patch('/:id', validateBody(updateProductSchema), async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw notFound('Produit introuvable.');

    const body = req.body as z.infer<typeof updateProductSchema>;
    if (body.categoryId) {
      const cat = await prisma.category.findUnique({ where: { id: body.categoryId } });
      if (!cat) throw notFound('Catégorie introuvable.');
    }

    const slug = body.name ? await buildUniqueProductSlug(body.name, existing.id) : undefined;

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        ...(body.categoryId !== undefined ? { categoryId: body.categoryId } : {}),
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(slug !== undefined ? { slug } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.price !== undefined
          ? { price: body.price === null ? null : new Prisma.Decimal(body.price.toFixed(2)) }
          : {}),
        ...(body.isAvailable !== undefined ? { isAvailable: body.isAvailable } : {}),
        ...(body.isArchived !== undefined ? { isArchived: body.isArchived } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
      include: { category: true },
    });

    res.json({ product: toAdminProduct(updated) });
  } catch (err) {
    next(err);
  }
});

adminProductsRouter.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!existing) throw notFound('Produit introuvable.');

    if (existing._count.orderItems > 0) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { isArchived: true, isAvailable: false },
      });
      res.json({ deleted: true, archived: true });
      return;
    }

    await prisma.product.delete({ where: { id: existing.id } });
    res.json({ deleted: true, archived: false });
  } catch (err) {
    next(err);
  }
});
