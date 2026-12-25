import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Generates a high-entropy 192-bit URL-safe token and its SHA-256 hex hash.
 * Only the hash is stored in PostgreSQL; the raw token is never persisted.
 *
 * @returns {{ rawToken: string, tokenHash: string }}
 */
function generateDemoToken() {
  const rawToken = crypto.randomBytes(24).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  return { rawToken, tokenHash };
}

/**
 * Curated greenfield ItemType catalog.
 * Provenance fields are intentionally marked DRAFT_PLACEHOLDER until
 * authoritative regional guidelines are linked and human-reviewed.
 */
const ITEM_TYPES = [
  {
    slug: 'laptops-notebooks',
    name: 'Laptops & Notebooks',
    shortDescription: 'Portable computers including chargers when handed over together.',
    hazardLevel: 'MEDIUM',
    requiresDataWipe: true,
    prepInstructions:
      'Back up important files, sign out of cloud accounts, and perform a factory reset before handoff. Keep the laptop intact rather than prying out the internal battery.',
    hazardWarning: 'Contains a lithium-ion battery. Do not bend, crush, or puncture the device.',
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'smartphones-tablets',
    name: 'Smartphones & Tablets',
    shortDescription: 'Mobile phones, e-readers, and handheld tablets.',
    hazardLevel: 'MEDIUM',
    requiresDataWipe: true,
    prepInstructions:
      'Remove SIM and memory cards, disable device-lock features (FRP / Find My Device), back up data, and run a factory reset.',
    hazardWarning: 'Contains a lithium-ion battery. Separate swollen devices and alert staff at handoff.',
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'desktops-towers',
    name: 'Desktop PCs & Towers',
    shortDescription: 'Desktop system units, workstations, and mini-PCs.',
    hazardLevel: 'LOW',
    requiresDataWipe: true,
    prepInstructions:
      'Back up files and erase or remove storage drives before disposal. Disconnect power cables and bundle peripherals separately if needed.',
    hazardWarning: null,
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'monitors-tvs',
    name: 'Monitors & Televisions',
    shortDescription: 'LCD, LED, OLED displays, and older CRT monitors or TVs.',
    hazardLevel: 'HIGH',
    requiresDataWipe: false,
    prepInstructions:
      'Keep screens upright and avoid shattering glass during transport. Note clearly if the display is an older CRT model.',
    hazardWarning:
      'Older CRT displays and certain fluorescent backlights require specialized handling. Do not dismantle at home; seek official recycler instructions.',
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'loose-batteries',
    name: 'Batteries (Li-Ion / Power Banks)',
    shortDescription: 'Loose rechargeable batteries, laptop packs, and power banks.',
    hazardLevel: 'HIGH',
    requiresDataWipe: false,
    prepInstructions:
      'Place in a dry, non-metallic container away from heat sources. Avoid mixing loose batteries directly with sharp metal items.',
    hazardWarning:
      'Fire/thermal hazard if damaged, leaking, or swollen. Do not place in household trash or regular mail. Consult authorized local collection rules before transport.',
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'cables-chargers',
    name: 'Cables, Chargers & Adapters',
    shortDescription: 'USB cords, power bricks, Ethernet cables, and extension strips.',
    hazardLevel: 'LOW',
    requiresDataWipe: false,
    prepInstructions:
      'Coil cables neatly and group them in a dry bag or box. Keep frayed wires separate from intact working adapters.',
    hazardWarning: null,
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'printers-scanners',
    name: 'Printers & Scanners',
    shortDescription: 'Home and small-office inkjet, laser printers, and flatbed scanners.',
    hazardLevel: 'MEDIUM',
    requiresDataWipe: true,
    prepInstructions:
      'Clear queued jobs or stored scans on networked office printers. Keep ink/toner cartridges upright to prevent spills during transport.',
    hazardWarning: 'Toner dust and waste ink cartridges require spill-safe handling.',
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
  {
    slug: 'small-appliances',
    name: 'Small Household Electronics',
    shortDescription: 'Routers, keyboards, mice, headphones, remotes, and small gadgets.',
    hazardLevel: 'LOW',
    requiresDataWipe: false,
    prepInstructions:
      'Remove loose alkaline batteries from remotes or mice before dropping off. Factory-reset Wi-Fi routers to clear saved network settings.',
    hazardWarning: null,
    sourceName: 'Draft Placeholder — Pending Official Source Review',
    sourceUrl: null,
    regionApplicability: 'India (General Draft)',
    lastReviewedAt: null,
    reviewStatus: 'DRAFT_PLACEHOLDER',
  },
];

const DEMO_HUBS = [
  {
    slug: 'demo-campus-hub',
    name: 'DEMO — Campus Collection Desk',
    cityArea: 'Demo Zone A (Not a real site)',
    address: 'Example Engineering Block, Room 101 (DEMO placeholder address)',
    openingHours: 'Mon–Fri, 10:00–16:00 (DEMO)',
    acceptedNotes: 'Demonstration hub only. Not an active e-waste collection partner.',
    isDemo: true,
  },
  {
    slug: 'demo-community-center',
    name: 'DEMO — Community Drop-Off Point',
    cityArea: 'Demo Zone B (Not a real site)',
    address: 'Example Civic Library Annex (DEMO placeholder address)',
    openingHours: 'Sat, 09:00–13:00 (DEMO)',
    acceptedNotes: 'Demonstration hub only. Verify real authorized centers before disposing of e-waste.',
    isDemo: true,
  },
];

async function seedItemTypes() {
  for (const item of ITEM_TYPES) {
    await prisma.itemType.upsert({
      where: { slug: item.slug },
      update: item,
      create: item,
    });
  }
  console.log(`Seeded ${ITEM_TYPES.length} ItemType records (DRAFT_PLACEHOLDER provenance).`);
}

async function seedDemoHubs() {
  for (const hub of DEMO_HUBS) {
    await prisma.dropOffHub.upsert({
      where: { slug: hub.slug },
      update: hub,
      create: hub,
    });
  }
  console.log(`Seeded ${DEMO_HUBS.length} DEMO DropOffHub records.`);
}

async function seedAdminUser() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'EcoTrack Dev Admin';

  if (!email || !password) {
    console.log(
      'Skipped admin seed: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in server/.env to create a dev admin account.'
    );
    return;
  }

  if (password.length < 10) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters.');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin user already exists for ${email} (skipped).`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: { email, name, passwordHash, role: 'ADMIN', isActive: true },
  });
  console.log(`Created dev ADMIN account: ${email}`);
}

async function seedDemoRequests() {
  const existingLaptopDemo = await prisma.eWasteRequest.findUnique({
    where: { referenceCode: 'ECO-DEMO-0001' },
  });

  if (!existingLaptopDemo) {
    const laptopType = await prisma.itemType.findUniqueOrThrow({
      where: { slug: 'laptops-notebooks' },
    });
    const demoHub = await prisma.dropOffHub.findUniqueOrThrow({
      where: { slug: 'demo-campus-hub' },
    });
    const { tokenHash } = generateDemoToken();

    await prisma.eWasteRequest.create({
      data: {
        referenceCode: 'ECO-DEMO-0001',
        trackingTokenHash: tokenHash,
        itemTypeId: laptopType.id,
        customLabel: 'DEMO — Old study notebook',
        condition: 'NON_WORKING',
        quantity: 1,
        sourceType: 'INDIVIDUAL',
        intakeMethod: 'DROP_OFF',
        hubId: demoHub.id,
        hazardAcknowledged: false,
        status: 'COLLECTED',
        verificationLevel: 'DEMO_SIMULATED',
        submitterName: 'DEMO Citizen (Fictional)',
        submitterEmail: null,
        isDemo: true,
        custodyEvents: {
          create: [
            {
              fromStatus: null,
              toStatus: 'SUBMITTED',
              verificationLevel: 'DEMO_SIMULATED',
              publicNote: 'DEMO sample request created for demonstration.',
            },
            {
              fromStatus: 'SUBMITTED',
              toStatus: 'COLLECTED',
              verificationLevel: 'DEMO_SIMULATED',
              hubOrFacility: demoHub.name,
              publicNote: 'DEMO simulated handoff at drop-off desk.',
            },
          ],
        },
      },
    });
    console.log('Created DEMO request ECO-DEMO-0001 (tracking token hash stored; raw token not logged).');
  } else {
    console.log('DEMO request ECO-DEMO-0001 already exists (skipped).');
  }

  const existingBatteryDemo = await prisma.eWasteRequest.findUnique({
    where: { referenceCode: 'ECO-DEMO-0002' },
  });

  if (!existingBatteryDemo) {
    const batteryType = await prisma.itemType.findUniqueOrThrow({
      where: { slug: 'loose-batteries' },
    });
    const { tokenHash } = generateDemoToken();

    await prisma.eWasteRequest.create({
      data: {
        referenceCode: 'ECO-DEMO-0002',
        trackingTokenHash: tokenHash,
        itemTypeId: batteryType.id,
        customLabel: 'DEMO — Spare power bank pack',
        condition: 'DAMAGED',
        quantity: 2,
        sourceType: 'ORGANIZATION',
        intakeMethod: 'PICKUP',
        hazardAcknowledged: true,
        status: 'SUBMITTED',
        verificationLevel: 'DEMO_SIMULATED',
        submitterName: 'DEMO Lab Coordinator (Fictional)',
        submitterEmail: 'demo-placeholder@example.invalid',
        pickupArea: 'DEMO Zone C (Not a real address)',
        isDemo: true,
        custodyEvents: {
          create: [
            {
              fromStatus: null,
              toStatus: 'SUBMITTED',
              verificationLevel: 'DEMO_SIMULATED',
              publicNote: 'DEMO sample hazardous pickup request awaiting scheduling.',
            },
          ],
        },
      },
    });
    console.log('Created DEMO request ECO-DEMO-0002 (tracking token hash stored; raw token not logged).');
  } else {
    console.log('DEMO request ECO-DEMO-0002 already exists (skipped).');
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Configure server/.env with your Neon pooled URL first.');
  }

  await seedItemTypes();
  await seedAdminUser();

  if (process.env.SEED_DEMO_DATA === 'true') {
    await seedDemoHubs();
    await seedDemoRequests();
  } else {
    console.log('Skipped DEMO hubs/requests (set SEED_DEMO_DATA=true to include them).');
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
