import { Router } from 'express';
import { callAiService } from './ai.client';

export const adminAiRouter = Router();

adminAiRouter.post('/forecast/train', async (req, res, next) => {
  try {
    const data = await callAiService('/forecast/train', {
      method: 'POST',
      body: req.body ?? {},
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

adminAiRouter.get('/forecast/demand', async (req, res, next) => {
  try {
    const params = new URLSearchParams();
    if (req.query.days) params.set('days', String(req.query.days));
    if (req.query.productId) params.set('productId', String(req.query.productId));
    const qs = params.toString();
    const data = await callAiService(`/forecast/demand${qs ? `?${qs}` : ''}`);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

adminAiRouter.get('/insights/customers', async (_req, res, next) => {
  try {
    const data = await callAiService('/insights/customers');
    res.json(data);
  } catch (err) {
    next(err);
  }
});

adminAiRouter.get('/insights/associations', async (req, res, next) => {
  try {
    const params = new URLSearchParams();
    if (req.query.minSupport) params.set('minSupport', String(req.query.minSupport));
    if (req.query.limit) params.set('limit', String(req.query.limit));
    const qs = params.toString();
    const data = await callAiService(`/insights/associations${qs ? `?${qs}` : ''}`);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

adminAiRouter.get('/insights/match-impact', async (_req, res, next) => {
  try {
    const data = await callAiService('/insights/match-impact');
    res.json(data);
  } catch (err) {
    next(err);
  }
});
