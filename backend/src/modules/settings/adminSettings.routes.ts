import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma';
import { validateBody } from '../../middlewares/validate';
import { toAdminSettings } from '../../serializers';
import { getCafeSettings } from './settings.service';

export const adminSettingsRouter = Router();

const intervalSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
});

const openingHoursSchema = z.object({
  monday: z.array(intervalSchema).optional(),
  tuesday: z.array(intervalSchema).optional(),
  wednesday: z.array(intervalSchema).optional(),
  thursday: z.array(intervalSchema).optional(),
  friday: z.array(intervalSchema).optional(),
  saturday: z.array(intervalSchema).optional(),
  sunday: z.array(intervalSchema).optional(),
});

const updateSettingsSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  address: z.string().trim().max(300).nullable().optional(),
  city: z.string().trim().max(100).optional(),
  mapsUrl: z.string().trim().max(1000).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  whatsapp: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal('').transform(() => null)),
  socials: z.record(z.string()).optional(),
  timezone: z.string().trim().min(1).max(60).optional(),
  openingHours: openingHoursSchema.optional(),
  homepageContent: z.record(z.any()).optional(),
  acceptingOrders: z.boolean().optional(),
  orderMinLeadMinutes: z.number().int().min(0).max(1440).optional(),
  orderMaxDaysAhead: z.number().int().min(1).max(60).optional(),
  maxItemsPerOrder: z.number().int().min(1).max(200).optional(),
  clientCancelEnabled: z.boolean().optional(),
  clientCancelMinMinutesBefore: z.number().int().min(0).max(1440).optional(),
  followedLeagues: z.array(z.number().int().positive()).optional(),
});

adminSettingsRouter.get('/', async (_req, res, next) => {
  try {
    const settings = await getCafeSettings();
    res.json({ settings: toAdminSettings(settings) });
  } catch (err) {
    next(err);
  }
});

async function handleUpdateSettings(body: z.infer<typeof updateSettingsSchema>) {
  await getCafeSettings();
  const updated = await prisma.cafeSettings.update({
    where: { id: 1 },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.address !== undefined ? { address: body.address } : {}),
      ...(body.city !== undefined ? { city: body.city } : {}),
      ...(body.mapsUrl !== undefined ? { mapsUrl: body.mapsUrl } : {}),
      ...(body.latitude !== undefined
        ? { latitude: body.latitude === null ? null : new Prisma.Decimal(body.latitude.toFixed(6)) }
        : {}),
      ...(body.longitude !== undefined
        ? { longitude: body.longitude === null ? null : new Prisma.Decimal(body.longitude.toFixed(6)) }
        : {}),
      ...(body.phone !== undefined ? { phone: body.phone } : {}),
      ...(body.whatsapp !== undefined ? { whatsapp: body.whatsapp } : {}),
      ...(body.email !== undefined ? { email: body.email } : {}),
      ...(body.socials !== undefined ? { socials: body.socials } : {}),
      ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
      ...(body.openingHours !== undefined ? { openingHours: body.openingHours } : {}),
      ...(body.homepageContent !== undefined ? { homepageContent: body.homepageContent } : {}),
      ...(body.acceptingOrders !== undefined ? { acceptingOrders: body.acceptingOrders } : {}),
      ...(body.orderMinLeadMinutes !== undefined
        ? { orderMinLeadMinutes: body.orderMinLeadMinutes }
        : {}),
      ...(body.orderMaxDaysAhead !== undefined ? { orderMaxDaysAhead: body.orderMaxDaysAhead } : {}),
      ...(body.maxItemsPerOrder !== undefined ? { maxItemsPerOrder: body.maxItemsPerOrder } : {}),
      ...(body.clientCancelEnabled !== undefined
        ? { clientCancelEnabled: body.clientCancelEnabled }
        : {}),
      ...(body.clientCancelMinMinutesBefore !== undefined
        ? { clientCancelMinMinutesBefore: body.clientCancelMinMinutesBefore }
        : {}),
      ...(body.followedLeagues !== undefined ? { followedLeagues: body.followedLeagues } : {}),
    },
  });

  return toAdminSettings(updated);
}

adminSettingsRouter.patch('/', validateBody(updateSettingsSchema), async (req, res, next) => {
  try {
    const settings = await handleUpdateSettings(req.body);
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

adminSettingsRouter.put('/', validateBody(updateSettingsSchema), async (req, res, next) => {
  try {
    const settings = await handleUpdateSettings(req.body);
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});
