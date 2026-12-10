/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_SETTINGS = {
  signatoryName: 'Ifeyinwa Anya, CIH',
  signatoryTitle: 'President, AIHN',
  signatory2Name: 'Dr. Gloria Ayodeji-Fapohunda',
  signatory2Title: 'LOC Chairperson 2026',
  certificateType: 'Certificate of Participation',
  eventDescription:
    'For active participation in the Professional Development Course (PDC) at the AIHN 2026 Annual Conference and Exhibition',
  conferenceTheme:
    'Industrial Hygiene and Occupational Health: Building Partnerships for a Healthier Workplace',
  closingText:
    'In recognition of active participation and commitment to continuing professional development in the practice of industrial hygiene in Nigeria.',
  presentedBy: 'AIHN Education & Training Committee',
  facilitator: '',
  presentationDate: '2026-11-18',
  contactHours: '60 CPD minutes',
  templateId: 'aihn-pdc',
};

const SAMPLE_PDCS = [
  {
    webinarId: 'PDC26A',
    webinarName: 'Risk Evaluation and Management - Demystifying Chronic Exposures',
    ...DEFAULT_SETTINGS,
  },
  {
    webinarId: 'PDC26B',
    webinarName: 'AI and Occupational Hygiene Practice',
    ...DEFAULT_SETTINGS,
  },
];

async function main() {
  console.log('Seeding AIHN SignatorySettings...');
  await prisma.signatorySettings.upsert({
    where: { id: 1 },
    update: DEFAULT_SETTINGS,
    create: {
      id: 1,
      ...DEFAULT_SETTINGS,
    },
  });

  console.log('Seeding sample AIHN 2026 PDCs...');
  for (const pdc of SAMPLE_PDCS) {
    await prisma.webinar.upsert({
      where: { webinarId: pdc.webinarId },
      update: pdc,
      create: pdc,
    });
    console.log(`- Upserted PDC: ${pdc.webinarId} (${pdc.webinarName})`);
  }

  console.log('AIHN database seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
