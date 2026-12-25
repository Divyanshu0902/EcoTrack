import { getPrisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';

function requirePrisma() {
  const prisma = getPrisma();
  if (!prisma) throw new ApiError(503, 'DB_UNAVAILABLE', 'Database is not configured.');
  return prisma;
}

/** GET /api/item-types — Public catalog with safety & provenance metadata. */
export async function listItemTypes(_req, res) {
  const prisma = requirePrisma();
  const items = await prisma.itemType.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      shortDescription: true,
      hazardLevel: true,
      requiresDataWipe: true,
      prepInstructions: true,
      hazardWarning: true,
      sourceName: true,
      sourceUrl: true,
      regionApplicability: true,
      lastReviewedAt: true,
      reviewStatus: true,
    },
  });
  res.json({ data: items });
}

/** GET /api/hubs — Public drop-off hubs (clearly flagged with isDemo). */
export async function listHubs(_req, res) {
  const prisma = requirePrisma();
  const hubs = await prisma.dropOffHub.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      cityArea: true,
      address: true,
      openingHours: true,
      acceptedNotes: true,
      isDemo: true,
    },
  });
  res.json({ data: hubs });
}

