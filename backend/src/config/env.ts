import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1).default('postgresql://diouan:diouan_dev_password@localhost:5432/cafe_diouan?schema=public'),

  JWT_ACCESS_SECRET: z.string().min(16).default('dev-access-secret-change-in-production-32chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),

  SEED_ADMIN_EMAIL: z.string().email().optional().or(z.literal('')),
  SEED_ADMIN_PASSWORD: z.string().optional(),
  SEED_ADMIN_FIRST_NAME: z.string().default('Admin'),
  SEED_ADMIN_LAST_NAME: z.string().default('Diouan'),

  API_FOOTBALL_KEY: z.string().optional().default(''),
  SPORTS_SYNC_CRON: z.string().default('0 */3 * * *'),
  SPORTS_SYNC_DAYS_AHEAD: z.coerce.number().int().positive().default(7),

  AI_SERVICE_URL: z.string().default('http://localhost:8000'),
  AI_INTERNAL_KEY: z.string().default('change-me-internal-ai-key'),

  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().default('Café Diouan <no-reply@cafediouan.ma>'),

  UPLOAD_DIR: z.string().default('uploads'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(5),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
