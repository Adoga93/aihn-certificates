import { NextResponse } from 'next/server';
import { generateCertificatePdf } from '@/lib/pdf';
import { prisma } from '@/lib/prisma';
import Papa from 'papaparse';
import JSZip from 'jszip';

export const dynamic = 'force-dynamic';

interface CsvRow {
  name?: string;
  courseName?: string;
  issueDate?: string;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const fileContent = await file.text();

    const { data: rows, errors } = Papa.parse<CsvRow>(fileContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => {
        const lower = header.trim().toLowerCase();
        if (lower === 'name') return 'name';
        if (lower === 'coursename') return 'courseName';
        if (lower === 'issuedate') return 'issueDate';
        return header.trim();
      },
    });

    if (errors.length > 0) {
      console.warn('CSV parsing warnings:', errors);
    }

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'CSV is empty or invalid' }, { status: 400 });
    }

    const settings = await prisma.signatorySettings.findUnique({ where: { id: 1 } });

    const zip = new JSZip();
    const certificatesToCreate: {
      name: string;
      courseName: string;
      issueDate: Date;
      certificateId: string;
    }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = row.name?.trim();
      const courseName = row.courseName?.trim() || 'AI and Occupational Hygiene Practice';
      const issueDate = row.issueDate?.trim() || new Date().toISOString().split('T')[0];

      if (!name) continue;

      const certificateId = crypto.randomUUID().split('-')[0].toUpperCase();

      const pdfBytes = await generateCertificatePdf({
        name,
        courseName,
        issueDate,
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

      certificatesToCreate.push({
        name,
        courseName,
        issueDate: new Date(issueDate),
        certificateId,
      });

      const fileName = `${name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}-${certificateId}.pdf`;
      zip.file(fileName, pdfBytes);
    }

    if (certificatesToCreate.length === 0) {
      return NextResponse.json(
        { error: 'No valid rows found in CSV (missing name column?)' },
        { status: 400 }
      );
    }

    await prisma.certificate.createMany({
      data: certificatesToCreate,
    });

    const zipData = await zip.generateAsync({ type: 'arraybuffer' });

    return new NextResponse(zipData, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="aihn-certificates-batch.zip"',
      },
    });
  } catch (err) {
    console.error('Batch generation error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to process batch generation' },
      { status: 500 }
    );
  }
}
