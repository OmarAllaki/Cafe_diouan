import { PrismaClient } from '@prisma/client';

/**
 * Normalizes a name part: NFD strip accents, lowercase, remove anything outside [a-z0-9].
 */
export function slugifyNamePart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Builds the base username `slug(firstName).slug(lastName)`.
 */
export function buildUsernameBase(firstName: string, lastName: string): string {
  const first = slugifyNamePart(firstName) || 'user';
  const last = slugifyNamePart(lastName) || 'diouan';
  return `${first}.${last}`;
}

/**
 * Computes the next available username given existing usernames matching `^base(\d+)?$`.
 * Pure helper for easy unit testing.
 */
export function pickNextUsername(base: string, existingUsernames: string[]): string {
  const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}(\\d+)?$`);

  let maxSuffix = 0;
  let baseTaken = false;

  for (const candidate of existingUsernames) {
    const match = pattern.exec(candidate);
    if (!match) continue;
    if (!match[1]) {
      baseTaken = true;
      if (maxSuffix < 1) maxSuffix = 1;
    } else {
      const num = Number.parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxSuffix) {
        maxSuffix = num;
      }
    }
  }

  if (!baseTaken && maxSuffix === 0) {
    return base;
  }

  return `${base}${Math.max(maxSuffix, 1) + 1}`;
}

export async function generateUniqueUsername(
  prisma: Pick<PrismaClient, 'user'>,
  firstName: string,
  lastName: string
): Promise<string> {
  const base = buildUsernameBase(firstName, lastName);
  const existing = await prisma.user.findMany({
    where: {
      username: {
        startsWith: base,
      },
    },
    select: { username: true },
  });

  return pickNextUsername(
    base,
    existing.map((u) => u.username)
  );
}
