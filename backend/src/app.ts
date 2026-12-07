import express, { Router } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { requireAuth, requireRole } from './middlewares/auth';
import { errorHandler, notFoundHandler } from './middlewares/error';
import { uploadDirectory } from './middlewares/upload';
import { authRouter } from './modules/auth/auth.routes';
import { publicRouter } from './modules/public/public.routes';
import { clientOrdersRouter } from './modules/orders/orders.routes';
import { adminOrdersRouter } from './modules/orders/adminOrders.routes';
import { profileRouter } from './modules/profile/profile.routes';
import { notificationsRouter } from './modules/notifications/notifications.routes';
import { clientRecommendationsRouter } from './modules/ai/clientRecommendations.routes';
import { adminCategoriesRouter } from './modules/categories/adminCategories.routes';
import { adminProductsRouter } from './modules/products/adminProducts.routes';
import { adminUploadsRouter } from './modules/uploads/adminUploads.routes';
import { adminCustomersRouter } from './modules/customers/adminCustomers.routes';
import { adminMatchesRouter } from './modules/matches/adminMatches.routes';
import { adminSettingsRouter } from './modules/settings/adminSettings.routes';
import { adminStatsRouter } from './modules/stats/adminStats.routes';
import { adminExportsRouter } from './modules/exports/adminExports.routes';
import { adminAiRouter } from './modules/ai/adminAi.routes';
import { adminUsersRouter } from './modules/users/adminUsers.routes';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.use('/uploads', express.static(uploadDirectory));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/orders', clientOrdersRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/recommendations', clientRecommendationsRouter);

  const adminRouter = Router();
  adminRouter.use(requireAuth, requireRole('ADMIN'));
  adminRouter.use('/orders', adminOrdersRouter);
  adminRouter.use('/categories', adminCategoriesRouter);
  adminRouter.use('/products', adminProductsRouter);
  adminRouter.use('/uploads', adminUploadsRouter);
  adminRouter.use('/customers', adminCustomersRouter);
  adminRouter.use('/matches', adminMatchesRouter);
  adminRouter.use('/settings', adminSettingsRouter);
  adminRouter.use('/stats', adminStatsRouter);
  adminRouter.use('/exports', adminExportsRouter);
  adminRouter.use('/ai', adminAiRouter);
  adminRouter.use('/users', adminUsersRouter);

  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
