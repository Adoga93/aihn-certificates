import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const DEFAULT_EVENT_DESCRIPTION =
  'For active participation in the Professional Development Course (PDC) at the AIHN 2026 Annual Conference and Exhibition';
const DEFAULT_CONFERENCE_THEME =
  'Industrial Hygiene and Occupational Health: Building Partnerships for a Healthier Workplace';
const DEFAULT_CLOSING_TEXT =
  'In recognition of active participation and commitment to continuing professional development in the practice of industrial hygiene in Nigeria.';

export async function GET() {
  try {
    let settings = await prisma.signatorySettings.findUnique({ where: { id: 1 } });
    if (!settings) {
      settings = await prisma.signatorySettings.create({
        data: {
          signatoryName: 'Ifeyinwa Anya, CIH',
          signatoryTitle: 'President, AIHN',
          signatory2Name: 'Dr. Gloria Ayodeji-Fapohunda',
          signatory2Title: 'LOC Chairperson 2026',
          certificateType: 'Certificate of Participation',
          eventDescription: DEFAULT_EVENT_DESCRIPTION,
          conferenceTheme: DEFAULT_CONFERENCE_THEME,
          closingText: DEFAULT_CLOSING_TEXT,
          presentedBy: 'AIHN Education & Training Committee',
          facilitator: '',
          presentationDate: '2026-11-18',
          contactHours: '60 CPD minutes',
          templateId: 'aihn-pdc',
        },
      });
    }
    return NextResponse.json(settings);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const settings = await prisma.signatorySettings.upsert({
      where: { id: 1 },
      update: {
        signatoryName: body.signatoryName,
        signatoryTitle: body.signatoryTitle,
        signatureImage: body.signatureImage,
        signatory2Name: body.signatory2Name,
        signatory2Title: body.signatory2Title,
        signature2Image: body.signature2Image,
        certificateType: body.certificateType,
        eventDescription: body.eventDescription,
        conferenceTheme: body.conferenceTheme,
        closingText: body.closingText,
        presentedBy: body.presentedBy,
        facilitator: body.facilitator ?? '',
        presentationDate: body.presentationDate,
        templateId: body.templateId,
        contactHours: body.contactHours,
      },
      create: {
        id: 1,
        signatoryName: body.signatoryName || 'Ifeyinwa Anya, CIH',
        signatoryTitle: body.signatoryTitle || 'President, AIHN',
        signatureImage: body.signatureImage,
        signatory2Name: body.signatory2Name || 'Dr. Gloria Ayodeji-Fapohunda',
        signatory2Title: body.signatory2Title || 'LOC Chairperson 2026',
        signature2Image: body.signature2Image,
        certificateType: body.certificateType || 'Certificate of Participation',
        eventDescription: body.eventDescription || DEFAULT_EVENT_DESCRIPTION,
        conferenceTheme: body.conferenceTheme || DEFAULT_CONFERENCE_THEME,
        closingText: body.closingText || DEFAULT_CLOSING_TEXT,
        presentedBy: body.presentedBy || 'AIHN Education & Training Committee',
        facilitator: body.facilitator || '',
        presentationDate: body.presentationDate || '2026-11-18',
        templateId: body.templateId || 'aihn-pdc',
        contactHours: body.contactHours || '60 CPD minutes',
      },
    });
    return NextResponse.json(settings);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
