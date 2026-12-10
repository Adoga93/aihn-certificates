import { NextResponse } from 'next/server';
import { generateCertificatePdf } from '@/lib/pdf';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, courseName, issueDate } = body;

    const settings = await prisma.signatorySettings.findUnique({ where: { id: 1 } });

    const certificateId = crypto.randomUUID().split('-')[0].toUpperCase();

    const pdfBytes = await generateCertificatePdf({
      name: name || 'Jane Doe',
      courseName: courseName || 'AI and Occupational Hygiene Practice',
      issueDate: issueDate || new Date().toISOString().split('T')[0],
      certificateId,
      signatoryName: settings?.signatoryName || 'Ifeyinwa Anya, CIH',
      signatoryTitle: settings?.signatoryTitle || 'President, AIHN',
      signatureImage: settings?.signatureImage ?? null,
      signatory2Name: settings?.signatory2Name || 'Dr. Gloria Ayodeji-Fapohunda',
      signatory2Title: settings?.signatory2Title || 'LOC Chairperson 2026',
      signature2Image: settings?.signature2Image ?? null,
      certificateType: settings?.certificateType || 'Certificate of Participation',
      eventDescription: settings?.eventDescription,
      conferenceTheme: settings?.conferenceTheme,
      closingText: settings?.closingText,
      presentedBy: settings?.presentedBy || 'AIHN Education & Training Committee',
      facilitator: settings?.facilitator || '',
      presentationDate: settings?.presentationDate || '2026-11-18',
      templateId: settings?.templateId || 'aihn-pdc',
      contactHours: settings?.contactHours || '60 CPD minutes',
    });

    await prisma.certificate.create({
      data: {
        name: name || 'Jane Doe',
        courseName: courseName || 'AI and Occupational Hygiene Practice',
        issueDate: new Date(issueDate || new Date()),
        certificateId,
      },
    });

    const buffer = pdfBytes.buffer.slice(
      pdfBytes.byteOffset,
      pdfBytes.byteLength + pdfBytes.byteOffset
    ) as ArrayBuffer;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="aihn-certificate-${certificateId}.pdf"`,
      },
    });
  } catch (err) {
    console.error('PDF generation error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate PDF' },
      { status: 500 }
    );
  }
}
