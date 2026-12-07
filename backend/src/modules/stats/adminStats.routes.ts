import { Router } from 'express';
import { getAnalyticsStats, getDashboardStats } from './stats.service';

export const adminStatsRouter = Router();

adminStatsRouter.get('/dashboard', async (req, res, next) => {
  try {
    const result = await getDashboardStats({
      period: req.query.period as string | undefined,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminStatsRouter.get('/analytics', async (req, res, next) => {
  try {
    const result = await getAnalyticsStats({
      period: req.query.period as string | undefined,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});
