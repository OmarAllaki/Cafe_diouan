import 'dotenv/config';
import { PrismaClient, RoleName } from '@prisma/client';
import { hashPassword } from '../src/lib/password';
import { generateUniqueUsername } from '../src/utils/username';

const prisma = new PrismaClient();

const DEFAULT_OPENING_HOURS = {
  monday: [{ open: '08:00', close: '23:00' }],
  tuesday: [{ open: '08:00', close: '23:00' }],
  wednesday: [{ open: '08:00', close: '23:00' }],
  thursday: [{ open: '08:00', close: '23:00' }],
  friday: [{ open: '08:00', close: '23:00' }],
  saturday: [{ open: '08:00', close: '23:00' }],
  sunday: [{ open: '08:00', close: '23:00' }],
};

const SEED_CATEGORIES = [
  {
    name: 'Boissons chaudes',
    slug: 'boissons-chaudes',
    sortOrder: 1,
    products: [
      { name: 'Café noir', slug: 'cafe-noir', sortOrder: 1, imageUrl: '/images/products/cafe-noir.jpg' },
      { name: 'Café crème', slug: 'cafe-creme', sortOrder: 2, imageUrl: '/images/products/cafe-creme.jpg' },
      { name: 'Thé marocain', slug: 'the-marocain', sortOrder: 3, imageUrl: '/images/products/the-marocain.jpg' },
      { name: 'Thé chamali', slug: 'the-chamali', sortOrder: 4, imageUrl: '/images/products/the-chamali.jpg' },
      { name: 'Lait au chocolat', slug: 'lait-au-chocolat', sortOrder: 5, imageUrl: '/images/products/lait-chocolat.jpg' },
    ],
  },
  {
    name: 'Jus',
    slug: 'jus',
    sortOrder: 2,
    products: [
      { name: "Jus d'orange", slug: 'jus-d-orange', sortOrder: 1, imageUrl: '/images/products/jus-orange.jpg' },
      { name: 'Jus de banane', slug: 'jus-de-banane', sortOrder: 2, imageUrl: '/images/products/jus-banane.jpg' },
      { name: "Jus d'avocat", slug: 'jus-d-avocat', sortOrder: 3, imageUrl: '/images/products/jus-avocat.jpg' },
      { name: 'Jus de pomme', slug: 'jus-de-pomme', sortOrder: 4, imageUrl: '/images/products/jus-pomme.jpg' },
      { name: 'Panaché', slug: 'panache', sortOrder: 5, imageUrl: '/images/products/panache.jpg' },
    ],
  },
  {
    name: 'Boissons froides',
    slug: 'boissons-froides',
    sortOrder: 3,
    products: [
      { name: 'Soda', slug: 'soda', sortOrder: 1, imageUrl: '/images/products/soda.jpg' },
      { name: 'Oulmes', slug: 'oulmes', sortOrder: 2, imageUrl: '/images/products/oulmes.jpg' },
      { name: 'Oulmès Tropical', slug: 'oulmes-tropical', sortOrder: 3, imageUrl: '/images/products/oulmes-tropical.jpg' },
      { name: 'Eau minérale', slug: 'eau-minerale', sortOrder: 4, imageUrl: '/images/products/eau-minerale.jpg' },
    ],
  },
];

async function main() {
  // 1. Roles
  const roleDefinitions: Array<{ name: RoleName; description: string }> = [
    { name: 'CLIENT', description: 'Client du café (pré-commandes)' },
    { name: 'ADMIN', description: 'Gérant / équipe du café' },
    { name: 'SUPER_ADMIN', description: 'Administrateur principal' },
  ];

  for (const r of roleDefinitions) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
  }

  // 2. CafeSettings (id = 1)
  await prisma.cafeSettings.upsert({
    where: { id: 1 },
    update: {
      logoUrl: '/logo-diouan.png',
      mapsUrl: 'https://maps.app.goo.gl/kqGPr8HtKbfT5A5X6',
      latitude: 33.979041,
      longitude: -6.817426,
    },
    create: {
      id: 1,
      name: 'Café Diouan',
      logoUrl: '/logo-diouan.png',
      address: 'Nahda 1, Rabat',
      city: 'Rabat',
      mapsUrl: 'https://maps.app.goo.gl/kqGPr8HtKbfT5A5X6',
      latitude: 33.979041,
      longitude: -6.817426,
      timezone: 'Africa/Casablanca',
      acceptingOrders: true,
      orderMinLeadMinutes: 15,
      orderMaxDaysAhead: 7,
      maxItemsPerOrder: 30,
      clientCancelEnabled: true,
      clientCancelMinMinutesBefore: 30,
      openingHours: DEFAULT_OPENING_HOURS,
      followedLeagues: [],
      homepageContent: {
        heroTitle: 'Café Diouan — Nahda 1, Rabat',
        heroSubtitle: 'Pré-commandez vos boissons et retrouvez-les prêtes à votre arrivée.',
        about:
          'Votre café de quartier à Nahda 1, Rabat. Boissons chaudes, jus frais et diffusion des grands matchs.',
        highlights: [],
        gallery: [],
      },
    },
  });

  // 3. Initial SUPER_ADMIN from env
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const superAdminRole = await prisma.role.findUniqueOrThrow({
      where: { name: 'SUPER_ADMIN' },
    });
    const firstName = process.env.SEED_ADMIN_FIRST_NAME?.trim() || 'Admin';
    const lastName = process.env.SEED_ADMIN_LAST_NAME?.trim() || 'Diouan';

    const existingAdmin =
      (await prisma.user.findUnique({ where: { email: adminEmail } })) ??
      (await prisma.user.findFirst({ where: { roleId: superAdminRole.id } }));
    const passwordHash = await hashPassword(adminPassword);
    if (existingAdmin) {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          email: adminEmail,
          passwordHash,
          firstName,
          lastName,
          isActive: true,
        },
      });
    } else {
      const username = await generateUniqueUsername(prisma, firstName, lastName);
      await prisma.user.create({
        data: {
          username,
          email: adminEmail,
          passwordHash,
          firstName,
          lastName,
          roleId: superAdminRole.id,
          isActive: true,
        },
      });
    }
  } else {
    console.warn(
      '[SEED] SEED_ADMIN_EMAIL ou SEED_ADMIN_PASSWORD non défini — création de l’admin initial ignorée.'
    );
  }

  // 4. Categories & Products (price: null always)
  for (const catData of SEED_CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { slug: catData.slug },
      update: {},
      create: {
        name: catData.name,
        slug: catData.slug,
        sortOrder: catData.sortOrder,
        isActive: true,
      },
    });

    for (const prod of catData.products) {
      await prisma.product.upsert({
        where: { slug: prod.slug },
        update: {
          imageUrl: prod.imageUrl,
        },
        create: {
          categoryId: category.id,
          name: prod.name,
          slug: prod.slug,
          imageUrl: prod.imageUrl,
          price: null,
          isAvailable: true,
          isArchived: false,
          sortOrder: prod.sortOrder,
        },
      });
    }
  }

  console.info('[SEED] Seed Café Diouan terminé avec succès.');
}

main()
  .catch((err) => {
    console.error('[SEED] Erreur lors du seed :', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
