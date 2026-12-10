import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const DEFAULT_EVENT_DESCRIPTION =
  'For active participation in the Professional Development Course (PDC) at the AIHN 2026 Annual Conference and Exhibition';
const DEFAULT_CONFERENCE_THEME =
  'Industrial Hygiene and Occupational Health: Building Partnerships for a Healthier Workplace';
const DEFAULT_CLOSING_TEXT =
  'In recognition of active participation and commitment to continuing professional development in the practice of industrial hygiene in Nigeria.';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;

    const webinar = await prisma.webinar.findUnique({
      where: { webinarId: id },
      select: {
        webinarId: true,
        webinarName: true,
        webinarBannerImage: true,
        presentationDate: true,
        facilitator: true,
        contactHours: true,
        conferenceTheme: true,
      },
    });

    if (!webinar) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(webinar);
  } catch (error) {
    console.error('Failed to fetch webinar:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;

    await prisma.certificate.deleteMany({
      where: { webinarId: id },
    });

    await prisma.allowedEmail.deleteMany({
      where: { webinarId: id },
    });

    const deletedWebinar = await prisma.webinar.delete({
      where: { webinarId: id },
    });

    return NextResponse.json({ success: true, deleted: deletedWebinar });
  } catch (error) {
    console.error('Failed to delete webinar:', error);
    return NextResponse.json({ error: 'Failed to delete webinar' }, { status: 500 });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updatedWebinar = await prisma.webinar.update({
      where: { webinarId: id },
      data: {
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

    return NextResponse.json(updatedWebinar);
  } catch (error) {
    console.error('Failed to update webinar:', error);
    return NextResponse.json({ error: 'Failed to update webinar' }, { status: 500 });
  }
}
