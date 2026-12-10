import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

function extractEmails(raw: string): string[] {
  const matches = raw.match(EMAIL_REGEX) || [];
  const unique = new Set<string>();
  for (const m of matches) {
    unique.add(m.trim().toLowerCase());
  }
  return Array.from(unique);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const emails = await prisma.allowedEmail.findMany({
      where: { webinarId: id },
      orderBy: [{ claimed: 'desc' }, { email: 'asc' }],
    });
    return NextResponse.json(emails);
  } catch (error) {
    console.error('Failed to fetch allowed emails:', error);
    return NextResponse.json({ error: 'Failed to fetch allowed emails' }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;

    const webinar = await prisma.webinar.findUnique({ where: { webinarId: id } });
    if (!webinar) {
      return NextResponse.json({ error: 'PDC / Webinar not found' }, { status: 404 });
    }

    let rawText = '';
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const text = formData.get('emails') as string | null;
      if (file) {
        rawText += (await file.text()) + '\n';
      }
      if (text) {
        rawText += text;
      }
    } else {
      const body = await request.json();
      if (Array.isArray(body.emails)) {
        rawText = body.emails.join('\n');
      } else if (typeof body.emails === 'string') {
        rawText = body.emails;
      }
    }

    const parsedEmails = extractEmails(rawText);
    if (parsedEmails.length === 0) {
      return NextResponse.json(
        { error: 'No valid email addresses found in the uploaded file or text.' },
        { status: 400 }
      );
    }

    const result = await prisma.allowedEmail.createMany({
      data: parsedEmails.map((email) => ({
        webinarId: id,
        email,
      })),
      skipDuplicates: true,
    });

    const totalCount = await prisma.allowedEmail.count({ where: { webinarId: id } });

    return NextResponse.json({
      added: result.count,
      submitted: parsedEmails.length,
      total: totalCount,
    });
  } catch (error) {
    console.error('Failed to upload allowed emails:', error);
    return NextResponse.json({ error: 'Failed to upload allowed emails' }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { emailId } = body;

    if (!emailId) {
      return NextResponse.json({ error: 'emailId is required' }, { status: 400 });
    }

    const updated = await prisma.allowedEmail.updateMany({
      where: { id: emailId, webinarId: id },
      data: {
        claimed: false,
        claimedAt: null,
        certificateId: null,
      },
    });

    if (updated.count === 0) {
      return NextResponse.json({ error: 'Email record not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to reset email claim:', error);
    return NextResponse.json({ error: 'Failed to reset email claim' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const emailId = searchParams.get('emailId');
    const clearAll = searchParams.get('clearAll') === 'true';

    if (clearAll) {
      await prisma.allowedEmail.deleteMany({ where: { webinarId: id } });
      return NextResponse.json({ success: true });
    }

    if (!emailId) {
      return NextResponse.json({ error: 'emailId or clearAll=true is required' }, { status: 400 });
    }

    await prisma.allowedEmail.deleteMany({
      where: { id: emailId, webinarId: id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete allowed email:', error);
    return NextResponse.json({ error: 'Failed to delete allowed email' }, { status: 500 });
  }
}
