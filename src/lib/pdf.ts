import { PDFDocument, rgb, StandardFonts, PDFFont, Color } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { AIHN_LOGO_BASE64 } from './aihn-logo-base64';

export interface CertificateData {
  name: string;
  courseName: string;
  issueDate: string;
  certificateId: string;
  signatoryName?: string;
  signatoryTitle?: string;
  signatureImage?: string | null;
  signatory2Name?: string;
  signatory2Title?: string;
  signature2Image?: string | null;
  certificateType?: string;
  eventDescription?: string;
  conferenceTheme?: string;
  closingText?: string;
  presentedBy?: string;
  facilitator?: string;
  presentationDate?: string;
  templateId?: string;
  contactHours?: string;
}

function formatOrdinalDate(dateInput?: string): string {
  if (!dateInput) return '';
  const trimmed = dateInput.trim();
  if (!trimmed) return '';

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let day: number;
  let monthIndex: number;
  let year: number;

  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    monthIndex = parseInt(isoMatch[2], 10) - 1;
    day = parseInt(isoMatch[3], 10);
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return trimmed;
    year = parsed.getUTCFullYear();
    monthIndex = parsed.getUTCMonth();
    day = parsed.getUTCDate();
  }

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  const monthName = months[monthIndex] ?? '';
  if (!monthName) return trimmed;

  const mod100 = day % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (day % 10 === 1) suffix = 'st';
    else if (day % 10 === 2) suffix = 'nd';
    else if (day % 10 === 3) suffix = 'rd';
  }

  return `${day}${suffix} ${monthName} ${year}`;
}

function wrapTextToLines(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${currentLine} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);
  return lines;
}

function readPublicAsset(filename: string): Buffer | null {
  try {
    const assetPath = path.join(process.cwd(), 'public', filename);
    if (fs.existsSync(assetPath)) {
      return fs.readFileSync(assetPath);
    }
  } catch (err) {
    console.error(`Failed to read public asset ${filename}:`, err);
  }
  return null;
}

export async function generateCertificatePdf(data: CertificateData): Promise<Uint8Array> {
  const {
    name,
    courseName,
    issueDate,
    certificateId,
    signatoryName = 'Ifeyinwa Anya',
    signatoryTitle = 'President, AIHN',
    signatureImage,
    signatory2Name = 'Dr. Ayodeji-Fapohunda, N. Gloria',
    signatory2Title = 'LOC Chairperson 2026',
    signature2Image,
    certificateType = 'Certificate of Participation',
    facilitator = '',
    presentationDate,
    contactHours = '60 CPD minutes',
  } = data;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  // Set metadata
  pdfDoc.setTitle(`AIHN Certificate - ${name}`);
  pdfDoc.setAuthor('Association of Industrial Hygienists, Nigeria');
  pdfDoc.setSubject('Official Professional Development Certification');
  pdfDoc.setCreationDate(new Date());

  // A4 Landscape
  const page = pdfDoc.addPage([841.89, 595.28]);
  const { width, height } = page.getSize();

  // Load fonts
  const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontTimes = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontTimesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontTimesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const signatureFontPath = path.join(process.cwd(), 'public', 'fonts', 'MrDeHaviland-Regular.ttf');
  let fontSignature: PDFFont = fontTimesItalic;
  if (fs.existsSync(signatureFontPath)) {
    const signatureFontBytes = fs.readFileSync(signatureFontPath);
    fontSignature = await pdfDoc.embedFont(signatureFontBytes);
  }

  // AIHN Brand Colors
  const aihnBlue = rgb(43 / 255, 47 / 255, 143 / 255); // #2B2F8F
  const deepNavy = rgb(35 / 255, 41 / 255, 122 / 255); // #23297A
  const aihnOrange = rgb(243 / 255, 127 / 255, 31 / 255); // #F37F1F
  const white = rgb(1, 1, 1);
  const black = rgb(0, 0, 0);
  const mutedGray = rgb(0.4, 0.4, 0.45);
  const softWhite = rgb(0.92, 0.94, 1);

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://aihn-certificates.vercel.app';

  // --- 1. BACKGROUND ---
  const bgBytes = readPublicAsset('aihn-bg.jpg');
  if (bgBytes) {
    try {
      const bgImg = await pdfDoc.embedJpg(bgBytes);
      page.drawImage(bgImg, { x: 0, y: 0, width, height });
    } catch (e) {
      console.error('Failed to embed AIHN background:', e);
      page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(250 / 255, 250 / 255, 248 / 255) });
    }
  } else {
    page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(250 / 255, 250 / 255, 248 / 255) });
  }

  // Helper for centered text with auto-scaling
  const drawCenteredText = (
    text: string,
    yPos: number,
    font: PDFFont,
    size: number,
    color: Color,
    centerX = width / 2,
    maxWidth = 640
  ) => {
    if (!text) return;
    let finalSize = size;
    let tWidth = font.widthOfTextAtSize(text, finalSize);
    if (tWidth > maxWidth) {
      finalSize = size * (maxWidth / tWidth);
      tWidth = font.widthOfTextAtSize(text, finalSize);
    }
    page.drawText(text, {
      x: centerX - tWidth / 2,
      y: yPos,
      size: finalSize,
      font,
      color,
    });
  };

  // --- 2. TOP AIHN LOGO ---
  const topLogoBytes = readPublicAsset('aihn-logo.jpg') ?? Buffer.from(AIHN_LOGO_BASE64, 'base64');
  if (topLogoBytes) {
    try {
      const topLogo = await pdfDoc.embedJpg(topLogoBytes);
      const topDims = topLogo.scaleToFit(165, 58);
      page.drawImage(topLogo, {
        x: (width - topDims.width) / 2,
        y: height - 92,
        width: topDims.width,
        height: topDims.height,
      });
    } catch (e) {
      console.error('Failed to embed AIHN top logo:', e);
    }
  }

  // --- 3. CERTIFICATE TITLE, SUBTITLE & PARTICIPANT NAME ---
  drawCenteredText(
    certificateType || 'Certificate of Participation',
    height - 134,
    fontTimesBold,
    34,
    aihnBlue,
    width / 2,
    660
  );

  drawCenteredText('Is proudly presented to', height - 164, fontTimesItalic, 15.5, deepNavy);

  drawCenteredText(name || 'Participant Name', height - 198, fontTimesBold, 27, deepNavy, width / 2, 620);

  // --- 4. EVENT DATE & PDC ---
  const formattedDate = formatOrdinalDate(presentationDate);
  const dateLine = formattedDate
    ? `For attending the Professional Development Course (PDC) on ${formattedDate}`
    : 'For attending the Professional Development Course (PDC)';
  drawCenteredText(dateLine, height - 238, fontTimesItalic, 13.5, deepNavy, width / 2, 640);

  // --- 5. BLUE TOPIC BANNER ---
  const bannerWidth = 480;
  const bannerX = (width - bannerWidth) / 2;
  const blueBannerY = height - 324;
  const blueBannerHeight = 52;

  page.drawRectangle({
    x: bannerX,
    y: blueBannerY,
    width: bannerWidth,
    height: blueBannerHeight,
    color: aihnBlue,
  });

  page.drawText('TOPIC:', {
    x: bannerX + 18,
    y: blueBannerY + 22,
    size: 11,
    font: fontTimes,
    color: softWhite,
  });

  const topicAreaStartX = bannerX + 68;
  const topicAreaWidth = bannerX + bannerWidth - 14 - topicAreaStartX;
  const topicAreaCenterX = topicAreaStartX + topicAreaWidth / 2;

  const topicText = (courseName || 'Professional Development Course').trim();
  let topicSize = 14;
  let topicLines = wrapTextToLines(topicText, fontHelveticaBold, topicSize, topicAreaWidth);
  while (topicLines.length > 2 && topicSize > 9.5) {
    topicSize -= 0.5;
    topicLines = wrapTextToLines(topicText, fontHelveticaBold, topicSize, topicAreaWidth);
  }

  if (topicLines.length <= 1) {
    drawCenteredText(topicText, blueBannerY + 21, fontHelveticaBold, topicSize, white, topicAreaCenterX, topicAreaWidth);
  } else {
    const line1 = topicLines[0];
    const line2 = topicLines.slice(1).join(' ');
    drawCenteredText(line1, blueBannerY + 30, fontHelveticaBold, topicSize, white, topicAreaCenterX, topicAreaWidth);
    drawCenteredText(line2, blueBannerY + 12, fontHelveticaBold, topicSize, white, topicAreaCenterX, topicAreaWidth);
  }

  // --- 6. FACILITATOR(S) ---
  const facilitatorLines = (facilitator || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (facilitatorLines.length === 1) {
    drawCenteredText(
      `Facilitated by: ${facilitatorLines[0]}`,
      height - 362,
      fontTimesBold,
      13.5,
      deepNavy,
      width / 2,
      620
    );
  } else if (facilitatorLines.length > 1) {
    drawCenteredText('Facilitated by:', height - 350, fontTimesItalic, 12, deepNavy, width / 2, 620);
    facilitatorLines.slice(0, 4).forEach((facLine, idx) => {
      drawCenteredText(
        facLine,
        height - 370 - idx * 18,
        fontTimesBold,
        13,
        deepNavy,
        width / 2,
        620
      );
    });
  }

  // --- 8. BOTTOM ROW: 4 NON-OVERLAPPING ZONES (x = 45..796) ---

  // Zone 1: QR Verification Box (x = 52, y = 52, w = 166, h = 64)
  const boxX = 52;
  const boxY = 52;
  const boxW = 166;
  const boxH = 64;

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    borderColor: aihnOrange,
    borderWidth: 1.5,
    color: white,
  });

  const qrBase64 = await QRCode.toDataURL(`${baseUrl}/verify/${certificateId}`, {
    errorCorrectionLevel: 'H',
    margin: 1,
    color: { dark: '#2B2F8F', light: '#ffffff' },
  });
  const qrImage = await pdfDoc.embedPng(qrBase64);
  const qrSize = 50;
  const qrImgX = boxX + 7;
  const qrImgY = boxY + (boxH - qrSize) / 2;
  page.drawImage(qrImage, { x: qrImgX, y: qrImgY, width: qrSize, height: qrSize });

  const qrTextX = qrImgX + qrSize + 7;
  const iDateObj = new Date(issueDate || Date.now());
  const iDateStr = Number.isNaN(iDateObj.getTime())
    ? new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : iDateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  let displayHours = contactHours || '60 CPD minutes';
  if (!displayHours.toLowerCase().includes('cpd')) {
    displayHours = displayHours.replace(/minutes/i, 'CPD minutes').replace(/minute/i, 'CPD minute');
  }

  page.drawText(`Issued: ${iDateStr}`, { x: qrTextX, y: 97, size: 7.5, font: fontHelveticaBold, color: aihnBlue });
  page.drawText('AIHN VERIFIED', { x: qrTextX, y: 85, size: 8.5, font: fontHelveticaBold, color: aihnOrange });
  page.drawText(displayHours, { x: qrTextX, y: 73, size: 7.5, font: fontHelvetica, color: black });
  page.drawText(`ID: ${certificateId}`, { x: qrTextX, y: 61, size: 6.5, font: fontHelvetica, color: mutedGray });

  // Helper to render signatory image or fallback
  const renderSignatory = async (opts: {
    centerX: number;
    sigImage: string | null | undefined;
    defaultAssetFile: string;
    isDefaultName: boolean;
    actualName: string;
    actualTitle: string;
  }) => {
    const { centerX, sigImage, defaultAssetFile, isDefaultName, actualName, actualTitle } = opts;
    let embedded = false;

    if (sigImage) {
      try {
        const base64Data = sigImage.includes(',') ? sigImage.split(',')[1] : sigImage;
        const imgBytes = Buffer.from(base64Data, 'base64');
        const isJpg = sigImage.toLowerCase().includes('jpeg') || sigImage.toLowerCase().includes('jpg');
        const img = isJpg ? await pdfDoc.embedJpg(imgBytes) : await pdfDoc.embedPng(imgBytes);
        const sDims = img.scaleToFit(135, 42);
        page.drawImage(img, {
          x: centerX - sDims.width / 2,
          y: 94,
          width: sDims.width,
          height: sDims.height,
        });
        embedded = true;
      } catch (e) {
        console.error('Failed to embed custom signature image:', e);
      }
    } else if (isDefaultName) {
      const sigBytes = readPublicAsset(defaultAssetFile);
      if (sigBytes) {
        try {
          const img = await pdfDoc.embedPng(sigBytes);
          const sDims = img.scaleToFit(135, 42);
          page.drawImage(img, {
            x: centerX - sDims.width / 2,
            y: 94,
            width: sDims.width,
            height: sDims.height,
          });
          embedded = true;
        } catch (e) {
          console.error(`Failed to embed default signature ${defaultAssetFile}:`, e);
        }
      }
    }

    if (!embedded && actualName) {
      const safeSigName = actualName.replace(/\./g, '');
      drawCenteredText(safeSigName, 98, fontSignature, 34, deepNavy, centerX, 145);
    }

    drawCenteredText(actualName, 80, fontTimesBold, 12.5, deepNavy, centerX, 175);
    drawCenteredText(actualTitle, 67, fontTimes, 9.5, deepNavy, centerX, 175);
  };

  // Zone 2: Primary Signatory (centered at x = 308)
  const actualSig1Name = (signatoryName || 'Ifeyinwa Anya').trim();
  await renderSignatory({
    centerX: 308,
    sigImage: signatureImage,
    defaultAssetFile: 'sig-president.png',
    isDefaultName: actualSig1Name.toLowerCase() === 'ifeyinwa anya',
    actualName: actualSig1Name,
    actualTitle: (signatoryTitle || 'President, AIHN').trim(),
  });

  // Zone 3: Secondary Signatory (centered at x = 515)
  const actualSig2Name = (signatory2Name || 'Dr. Ayodeji-Fapohunda, N. Gloria').trim();
  await renderSignatory({
    centerX: 515,
    sigImage: signature2Image,
    defaultAssetFile: 'sig-loc.png',
    isDefaultName: actualSig2Name.toLowerCase().includes('ayodeji-fapohunda'),
    actualName: actualSig2Name,
    actualTitle: (signatory2Title || 'LOC Chairperson 2026').trim(),
  });

  // Zone 4: AIHN 2026 Conference Logo (x = 648..792, center = 720)
  const confLogoBytes = readPublicAsset('aihn-2026-logo.png');
  const confCenterX = 720;
  if (confLogoBytes) {
    try {
      const confLogo = await pdfDoc.embedPng(confLogoBytes);
      const confDims = confLogo.scaleToFit(136, 72);
      page.drawImage(confLogo, {
        x: confCenterX - confDims.width / 2,
        y: 74,
        width: confDims.width,
        height: confDims.height,
      });
    } catch (e) {
      console.error('Failed to embed AIHN 2026 conference logo:', e);
    }
  }
  drawCenteredText('Association of Industrial Hygienists, Nigeria', 64, fontTimes, 7, deepNavy, confCenterX, 144);
  drawCenteredText('www.aihn.org', 54, fontTimes, 7, deepNavy, confCenterX, 144);

  return await pdfDoc.save();
}
