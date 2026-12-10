import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const DEFAULT_EVENT_DESCRIPTION =
  'For active participation in the Professional Development Course (PDC) at the AIHN 2026 Annual Conference and Exhibition';
const DEFAULT_CONFERENCE_THEME =
  'Industrial Hygiene and Occupational Health: Building Partnerships for a Healthier Workplace';
const DEFAULT_CLOSING_TEXT =
  'In recognition of active participation and commitment to continuing professional development in the practice of industrial hygiene in Nigeria.';

export async function GET() {
  try {
    const webinars = await prisma.webinar.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const counts = await prisma.allowedEmail.groupBy({
      by: ['webinarId', 'claimed'],
      _count: { _all: true },
    });

    const statsMap: Record<string, { total: number; claimed: number }> = {};
    for (const row of counts) {
      if (!statsMap[row.webinarId]) {
        statsMap[row.webinarId] = { total: 0, claimed: 0 };
      }
      statsMap[row.webinarId].total += row._count._all;
      if (row.claimed) {
        statsMap[row.webinarId].claimed += row._count._all;
      }
    }

    const enriched = webinars.map((w) => ({
      ...w,
      allowedEmailCount: statsMap[w.webinarId]?.total ?? 0,
      claimedEmailCount: statsMap[w.webinarId]?.claimed ?? 0,
    }));

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('Failed to fetch webinars:', error);
    return NextResponse.json({ error: 'Failed to fetch webinars' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Generate a unique 6-character shortcode
    const webinarId = Math.random().toString(36).substring(2, 8).toUpperCase();

    const webinar = await prisma.webinar.create({
      data: {
        webinarId,
        webinarName: body.webinarName,
        webinarBannerImage: body.webinarBannerImage || null,
        certificateType: body.certificateType || 'Certificate of Participation',
        eventDescription: body.eventDescription || DEFAULT_EVENT_DESCRIPTION,
        conferenceTheme: body.conferenceTheme || DEFAULT_CONFERENCE_THEME,
        closingText: body.closingText || DEFAULT_CLOSING_TEXT,
        presentedBy: body.presentedBy || 'AIHN Education & Training Committee',
        facilitator: body.facilitator || '',
        presentationDate: body.presentationDate || '2026-11-18',
        signatoryName: body.signatoryName || 'Ifeyinwa Anya, CIH',
        signatoryTitle: body.signatoryTitle || 'President, AIHN',
        signatureImage: body.signatureImage || null,
        signatory2Name: body.signatory2Name || 'Dr. Gloria Ayodeji-Fapohunda',
        signatory2Title: body.signatory2Title || 'LOC Chairperson 2026',
        signature2Image: body.signature2Image || null,
        templateId: body.templateId || 'aihn-pdc',
        contactHours: body.contactHours || '60 CPD minutes',
      },
    });

    return NextResponse.json(webinar, { status: 201 });
  } catch (error) {
    console.error('Failed to create webinar:', error);
    return NextResponse.json({ error: 'Failed to create webinar' }, { status: 500 });
  }
}
