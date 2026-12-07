import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { conflict, notFound } from '../../lib/errors';
import { validateBody } from '../../middlewares/validate';
import { toAdminCategory } from '../../serializers';
import { slugify } from '../../utils/slug';

export const adminCategoriesRouter = Router();

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  sortOrder: z.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

const updateCategorySchema = createCategorySchema.partial();

async function buildUniqueCategorySlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || 'categorie';
  let candidate = base;
  let idx = 2;
  while (true) {
    const existing = await prisma.category.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${idx++}`;
  }
}

adminCategoriesRouter.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { products: true } },
      },
    });
    res.json({ categories: categories.map((c) => toAdminCategory(c)) });
  } catch (err) {
    next(err);
  }
});

adminCategoriesRouter.post('/', validateBody(createCategorySchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createCategorySchema>;
    const slug = await buildUniqueCategorySlug(body.name);
    const created = await prisma.category.create({
      data: {
        name: body.name,
        slug,
        description: body.description ?? null,
        imageUrl: body.imageUrl ?? null,
        sortOrder: body.sortOrder ?? 0,
        isActive: body.isActive ?? true,
      },
      include: { _count: { select: { products: true } } },
    });
    res.status(201).json({ category: toAdminCategory(created) });
  } catch (err) {
    next(err);
  }
});

adminCategoriesRouter.patch('/:id', validateBody(updateCategorySchema), async (req, res, next) => {
  try {
    const existing = await prisma.category.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) throw notFound('Catégorie introuvable.');

    const body = req.body as z.infer<typeof updateCategorySchema>;
    const slug = body.name ? await buildUniqueCategorySlug(body.name, existing.id) : undefined;

    const updated = await prisma.category.update({
      where: { id: existing.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(slug !== undefined ? { slug } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
      include: { _count: { select: { products: true } } },
    });

    res.json({ category: toAdminCategory(updated) });
  } catch (err) {
    next(err);
  }
});

adminCategoriesRouter.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) throw notFound('Catégorie introuvable.');

    if (existing._count.products > 0) {
      throw conflict(
        'CONFLICT',
        'Impossible de supprimer une catégorie contenant des produits. Désactivez-la plutôt.'
      );
    }

    await prisma.category.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
