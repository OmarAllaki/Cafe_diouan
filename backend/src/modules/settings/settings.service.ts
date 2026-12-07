import { CafeSettings } from '@prisma/client';
import { prisma } from '../../lib/prisma';

const DEFAULT_OPENING_HOURS = {
  monday: [{ open: '08:00', close: '23:00' }],
  tuesday: [{ open: '08:00', close: '23:00' }],
  wednesday: [{ open: '08:00', close: '23:00' }],
  thursday: [{ open: '08:00', close: '23:00' }],
  friday: [{ open: '08:00', close: '23:00' }],
  saturday: [{ open: '08:00', close: '23:00' }],
  sunday: [{ open: '08:00', close: '23:00' }],
};

export async function getCafeSettings(): Promise<CafeSettings> {
  const existing = await prisma.cafeSettings.findUnique({ where: { id: 1 } });
  if (existing) return existing;

  return prisma.cafeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: 'Café Diouan',
      address: 'Nahda 1, Rabat',
      city: 'Rabat',
      timezone: 'Africa/Casablanca',
      openingHours: DEFAULT_OPENING_HOURS,
      homepageContent: {
        heroTitle: 'Café Diouan — Nahda 1, Rabat',
        heroSubtitle: 'Pré-commandez vos boissons et retrouvez-les prêtes à votre arrivée.',
        about: 'Votre café de quartier à Nahda 1, Rabat. Boissons chaudes, jus frais et diffusion des grands matchs.',
        highlights: [],
        gallery: [],
      },
      followedLeagues: [],
    },
  });
}
