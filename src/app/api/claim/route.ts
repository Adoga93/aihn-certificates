import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateCertificatePdf } from '@/lib/pdf';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { webinarId, firstName, lastName, email } = body;

    if (!webinarId || !firstName || !lastName || !email) {
      return NextResponse.json({ error: 'First name, last name, and email are required' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }

    const webinar = await prisma.webinar.findUnique({
      where: { webinarId },
    });

    if (!webinar) {
      return NextResponse.json({ error: 'PDC / Webinar not found' }, { status: 404 });
    }

    const allowed = await prisma.allowedEmail.findUnique({
      where: {
        webinarId_email: {
          webinarId: webinar.webinarId,
          email: normalizedEmail,
        },
      },
    });

    if (!allowed) {
      return NextResponse.json(
        { error: 'This email address is not on the approved attendee list for this PDC.' },
        { status: 403 }
      );
    }

    if (allowed.claimed) {
      return NextResponse.json(
        { error: 'A certificate has already been downloaded with this email address. Each attendee may only download once.' },
        { status: 409 }
      );
    }

    const fullName = `${firstName} ${lastName}`.trim();
    const certificateId = Math.random().toString(36).substring(2, 10).toUpperCase();

    const pdfBytes = await generateCertificatePdf({
      name: fullName,
      courseName: webinar.webinarName,
      issueDate: new Date().toISOString(),
      certificateId: certificateId,
      certificateType: webinar.certificateType,
      eventDescription: webinar.eventDescription,
      conferenceTheme: webinar.conferenceTheme,
      closingText: webinar.closingText,
      presentedBy: webinar.presentedBy,
      facilitator: webinar.facilitator,
      presentationDate: webinar.presentationDate,
      signatoryName: webinar.signatoryName,
      signatoryTitle: webinar.signatoryTitle,
      signatureImage: webinar.signatureImage,
      signatory2Name: webinar.signatory2Name,
      signatory2Title: webinar.signatory2Title,
      signature2Image: webinar.signature2Image,
      templateId: webinar.templateId || 'aihn-pdc',
      contactHours: webinar.contactHours,
    });

    const claimedOk = await prisma.$transaction(async (tx) => {
      const updated = await tx.allowedEmail.updateMany({
        where: {
          id: allowed.id,
          claimed: false,
        },
        data: {
          claimed: true,
          claimedAt: new Date(),
          certificateId,
        },
      });

      if (updated.count === 0) {
        return false;
      }

      await tx.certificate.create({
        data: {
          name: fullName,
          email: normalizedEmail,
          courseName: webinar.webinarName,
          issueDate: new Date(),
          certificateId: certificateId,
          webinarId: webinar.webinarId,
        },
      });

      return true;
    });

    if (!claimedOk) {
      return NextResponse.json(
        { error: 'A certificate has already been downloaded with this email address. Each attendee may only download once.' },
        { status: 409 }
      );
    }

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="aihn-certificate-${certificateId}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Failed to process claim:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
