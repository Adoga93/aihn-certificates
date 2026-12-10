import { NextResponse } from 'next/server';
import { generateCertificatePdf } from '@/lib/pdf';

const DEFAULT_EVENT_DESCRIPTION =
  'For active participation in the Professional Development Course (PDC) at the AIHN 2026 Annual Conference and Exhibition';
const DEFAULT_CONFERENCE_THEME =
  'Industrial Hygiene and Occupational Health: Building Partnerships for a Healthier Workplace';
const DEFAULT_CLOSING_TEXT =
  'In recognition of active participation and commitment to continuing professional development in the practice of industrial hygiene in Nigeria.';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const pdfBytes = await generateCertificatePdf({
      name: 'Jane Doe',
      courseName: body.webinarName || 'Risk Evaluation and Management - Demystifying Chronic Exposures',
      issueDate: new Date().toISOString(),
      certificateId: 'SAMPLE-1234',
      certificateType: body.certificateType || 'Certificate of Participation',
      eventDescription: body.eventDescription || DEFAULT_EVENT_DESCRIPTION,
      conferenceTheme: body.conferenceTheme || DEFAULT_CONFERENCE_THEME,
      closingText: body.closingText || DEFAULT_CLOSING_TEXT,
      presentedBy: body.presentedBy || 'AIHN Education & Training Committee',
      facilitator: body.facilitator || 'Dr. Jane Doe',
      presentationDate: body.presentationDate || '2026-11-18',
      signatoryName: body.signatoryName || 'Ifeyinwa Anya, CIH',
      signatoryTitle: body.signatoryTitle || 'President, AIHN',
      signatureImage: body.signatureImage || null,
      signatory2Name: body.signatory2Name || 'Dr. Gloria Ayodeji-Fapohunda',
      signatory2Title: body.signatory2Title || 'LOC Chairperson 2026',
      signature2Image: body.signature2Image || null,
      templateId: body.templateId || 'aihn-pdc',
      contactHours: body.contactHours || '60 CPD minutes',
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="aihn-preview.pdf"',
      },
    });
  } catch (error) {
    console.error('Failed to generate preview:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
