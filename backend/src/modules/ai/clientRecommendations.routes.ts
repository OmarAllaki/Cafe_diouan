import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { callAiService } from './ai.client';

export const clientRecommendationsRouter = Router();

clientRecommendationsRouter.use(requireAuth, requireRole('CLIENT'));

interface AiRecommendationResponse {
  status: 'ok' | 'insufficient_data';
  message?: string;
  strategy?: string;
  items?: Array<{
    productId: string;
    name: string;
    categoryName: string;
    score: number;
    reason?: string;
  }>;
}

clientRecommendationsRouter.get('/me', async (req, res) => {
  try {
    const aiResp = await callAiService<AiRecommendationResponse>(
      `/recommendations/${req.user!.id}?limit=5`
    );

    if (aiResp.status !== 'ok' || !Array.isArray(aiResp.items) || aiResp.items.length === 0) {
      res.json({
        status: 'insufficient_data',
        message:
          aiResp.message ||
          "Pas encore assez d'historique pour personnaliser vos recommandations.",
        items: [],
      });
      return;
    }

    const ids = aiResp.items.map((i) => i.productId);
    const activeProducts = await prisma.product.findMany({
      where: {
        id: { in: ids },
        isArchived: false,
        isAvailable: true,
        category: { isActive: true },
      },
      include: { category: true },
    });

    const productMap = new Map(activeProducts.map((p) => [p.id, p]));
    const filteredItems = aiResp.items
      .filter((i) => productMap.has(i.productId))
      .map((i) => {
        const p = productMap.get(i.productId)!;
        return {
          productId: p.id,
          name: p.name,
          categoryName: p.category.name,
          imageUrl: p.imageUrl,
          score: i.score,
          reason: i.reason ?? null,
        };
      });

    res.json({
      status: filteredItems.length > 0 ? 'ok' : 'insufficient_data',
      ...(filteredItems.length === 0
        ? { message: "Pas encore assez d'historique pour personnaliser vos recommandations." }
        : {}),
      items: filteredItems,
    });
  } catch {
    res.json({
      status: 'insufficient_data',
      message: "Pas encore assez d'historique pour personnaliser vos recommandations.",
      items: [],
    });
  }
});
