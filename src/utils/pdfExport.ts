import type {
  BulletinNote,
  CareerEntry,
  CepCandidate,
  DailyAttendanceRecord,
  DailyStaffAttendanceRecord,
  EducatorIdentity,
  ExamPaper,
  GradeRecord,
  LessonPlan,
  OnlineTrainingCourse,
  ParentAccount,
  SchoolInfo,
  SchoolTeacher,
  Student,
  Trimester,
} from '../types/education';
import {
  SUBJECTS,
  calculateStudentAverage,
  computeAnalytics,
  countCepPieces,
  findStudentCepTableNumber,
  formatCirconscriptionHeader,
  formatDepartementGenitive,
  formatSchoolCardHeaderName,
  getMention,
  isCepComplete,
  rankStudents,
} from './educationMath';
import {
  BENIN_ARMOIRIES_HEIGHT,
  BENIN_ARMOIRIES_JPEG_B64,
  BENIN_ARMOIRIES_WIDTH,
  base64ToUint8Array,
  uint8ArrayToLatin1,
} from './beninArmoiriesAsset';
import { buildStaffAttendanceExportRows } from './staffAttendance';
import { formatDateFr } from './dateFormat';

/* ========================================================================== */
/* A4 PAGE GEOMETRY & TYPOGRAPHY CONSTANTS (595 x 842 pt = ISO A4)            */
/* ========================================================================== */

export const A4_WIDTH = 595;
export const A4_HEIGHT = 842;
const MARGIN_X = 36;
const CONTENT_RIGHT = A4_WIDTH - MARGIN_X; // 559
const CONTENT_WIDTH = CONTENT_RIGHT - MARGIN_X; // 523
const TOP_Y = 804;
const FOOTER_RULE_Y = 40;
const FOOTER_TEXT_Y = 25;
const BODY_MIN_Y = 54;

const MONTHS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

export function formatPdfEditTimestamp(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_FR[date.getMonth()] ?? String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `Édité le ${day} ${month} ${year} à ${hours}h${minutes}`;
}

/* ========================================================================== */
/* WINANSI ENCODING & HELVETICA METRICS                                       */
/* ========================================================================== */

function encodeWinAnsiOctal(text: string): string {
  const winAnsiMap: Record<string, number> = {
    '€': 0x80,
    '’': 0x92,
    '‘': 0x91,
    '“': 0x93,
    '”': 0x94,
    '–': 0x96,
    '—': 0x97,
    '«': 0xab,
    '»': 0xbb,
    '°': 0xb0,
    'À': 0xc0,
    'Â': 0xc2,
    'Ç': 0xc7,
    'È': 0xc8,
    'É': 0xc9,
    'Ê': 0xca,
    'Ë': 0xcb,
    'Î': 0xce,
    'Ï': 0xcf,
    'Ô': 0xd4,
    'Ù': 0xd9,
    'Û': 0xdb,
    'Ü': 0xdc,
    'à': 0xe0,
    'â': 0xe2,
    'ç': 0xe7,
    'è': 0xe8,
    'é': 0xe9,
    'ê': 0xea,
    'ë': 0xeb,
    'î': 0xee,
    'ï': 0xef,
    'ô': 0xf4,
    'ù': 0xf9,
    'û': 0xfb,
    'ü': 0xfc,
    '·': 0xb7,
  };

  let out = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (ch === '(' || ch === ')' || ch === '\\') {
      out += `\\${ch}`;
    } else if (code >= 32 && code <= 126) {
      out += ch;
    } else if (winAnsiMap[ch] !== undefined) {
      out += `\\${winAnsiMap[ch].toString(8).padStart(3, '0')}`;
    } else if (code >= 160 && code <= 255) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else {
      out += ' ';
    }
  }
  return out;
}

const CHAR_WIDTH_1000: Record<string, number> = {
  ' ': 278,
  '!': 278,
  '"': 355,
  '#': 556,
  '$': 556,
  '%': 889,
  '&': 667,
  "'": 191,
  '’': 222,
  '‘': 222,
  '(': 333,
  ')': 333,
  '*': 389,
  '+': 584,
  ',': 278,
  '-': 333,
  '–': 556,
  '—': 1000,
  '.': 278,
  '/': 278,
  ':': 278,
  ';': 278,
  '<': 584,
  '=': 584,
  '>': 584,
  '?': 556,
  '@': 1015,
  '[': 278,
  '\\': 278,
  ']': 278,
  '_': 556,
  '·': 278,
  '°': 400,
  '«': 556,
  '»': 556,
  'I': 278,
  'Î': 278,
  'Ï': 278,
  'J': 500,
  'L': 556,
  'M': 833,
  'W': 944,
  'f': 278,
  'i': 222,
  'î': 222,
  'ï': 222,
  'j': 222,
  'l': 222,
  'm': 833,
  'r': 333,
  't': 278,
  'w': 722,
};

function getCharWidth1000(ch: string, bold: boolean): number {
  let w = CHAR_WIDTH_1000[ch];
  if (w === undefined) {
    if (ch >= '0' && ch <= '9') w = 556;
    else if (ch >= 'A' && ch <= 'Z') w = 680;
    else if ('ÀÂÇÈÉÊËÔÙÛÜ'.includes(ch)) w = 680;
    else w = 525;
  }
  return bold ? Math.round(w * 1.055) : w;
}

export function measurePdfTextWidth(text: string, fontSize: number, bold = false): number {
  let total = 0;
  for (const ch of text) {
    total += getCharWidth1000(ch, bold);
  }
  return (total * fontSize) / 1000;
}

function wrapTextToWidth(text: string, maxWidth: number, fontSize: number, bold = false): string[] {
  const clean = text.replace(/\r/g, '');
  const paragraphs = clean.split('\n');
  const result: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      result.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    const pushLongWord = (word: string) => {
      let chunk = '';
      for (const ch of word) {
        const candidate = chunk + ch;
        if (chunk && measurePdfTextWidth(candidate, fontSize, bold) > maxWidth) {
          result.push(chunk);
          chunk = ch;
        } else {
          chunk = candidate;
        }
      }
      if (chunk) current = chunk;
    };

    for (const word of words) {
      if (!current) {
        if (measurePdfTextWidth(word, fontSize, bold) > maxWidth) {
          pushLongWord(word);
        } else {
          current = word;
        }
      } else {
        const candidate = `${current} ${word}`;
        if (measurePdfTextWidth(candidate, fontSize, bold) <= maxWidth) {
          current = candidate;
        } else {
          result.push(current);
          current = '';
          if (measurePdfTextWidth(word, fontSize, bold) > maxWidth) {
            pushLongWord(word);
          } else {
            current = word;
          }
        }
      }
    }
    if (current) {
      result.push(current);
    }
  }

  return result.length > 0 ? result : [''];
}

/* ========================================================================== */
/* PUBLIC INTERFACES & VECTOR PDF ENGINE                                      */
/* ========================================================================== */

export interface PdfTextColumn {
  text: string;
  x: number;
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface PdfDocumentSection {
  heading?: string;
  paragraphs?: string[];
  tableHeaders?: PdfTextColumn[];
  tableRows?: PdfTextColumn[][];
  tableFontSize?: number;
  tablePadX?: number;
}

export interface StructuredPdfDocument {
  title: string;
  subtitle?: string;
  metadata?: string[];
  sections: PdfDocumentSection[];
  editedAt?: Date;
}

interface TableColumnBox {
  xStart: number;
  xEnd: number;
  width: number;
  text: string;
  bold: boolean;
  align: 'left' | 'center' | 'right';
}

function buildColumnBoxes(headers: PdfTextColumn[]): { xStart: number; xEnd: number; width: number }[] {
  const boxes: { xStart: number; xEnd: number; width: number }[] = [];
  for (let i = 0; i < headers.length; i += 1) {
    const xStart = i === 0 ? MARGIN_X : Math.max(MARGIN_X, headers[i].x - 4);
    const xEnd =
      i < headers.length - 1
        ? Math.max(xStart + 20, headers[i + 1].x - 4)
        : CONTENT_RIGHT;
    boxes.push({ xStart, xEnd, width: xEnd - xStart });
  }
  return boxes;
}

function pdfTextOp(
  text: string,
  x: number,
  y: number,
  size: number,
  bold: boolean,
  rgb = '0.059 0.090 0.165',
  family: 'sans' | 'serif' = 'sans'
): string {
  const font = family === 'serif' ? (bold ? 'F4' : 'F3') : bold ? 'F2' : 'F1';
  return `BT\n${rgb} rg\n/${font} ${size} Tf\n1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm\n(${encodeWinAnsiOctal(text)}) Tj\nET`;
}

function pdfImageOp(name: string, x: number, yBottom: number, w: number, h: number): string {
  return `q\n${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${yBottom.toFixed(2)} cm\n/${name} Do\nQ`;
}

function pdfFillRectOp(x: number, yBottom: number, w: number, h: number, rgb: string): string {
  return `q\n${rgb} rg\n${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f\nQ`;
}

function pdfStrokeLineOp(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  rgb: string
): string {
  return `q\n${width.toFixed(2)} w\n${rgb} RG\n${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\nQ`;
}

function pdfStrokeRectOp(
  x: number,
  yBottom: number,
  w: number,
  h: number,
  lineWidth: number,
  rgb: string
): string {
  return `q\n${lineWidth.toFixed(2)} w\n${rgb} RG\n${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S\nQ`;
}

interface PageState {
  ops: string[];
  y: number;
}

function renderCenteredHeader(doc: StructuredPdfDocument): { ops: string[]; endY: number } {
  const ops: string[] = [];
  let y = TOP_Y;

  // Top subtle accent bar
  ops.push(pdfFillRectOp(MARGIN_X, y + 12, CONTENT_WIDTH, 3, '0.059 0.463 0.431'));

  // Centered brand badge line
  const brandLine = 'MAHOUBLOEDUC · SYSTÈME DE GESTION SCOLAIRE & PÉDAGOGIQUE';
  const brandW = measurePdfTextWidth(brandLine, 8, true);
  ops.push(pdfTextOp(brandLine, (A4_WIDTH - brandW) / 2, y, 8, true, '0.059 0.463 0.431'));
  y -= 16;

  // Centered Title
  for (const line of wrapTextToWidth(doc.title.toUpperCase(), CONTENT_WIDTH - 24, 13, true)) {
    const w = measurePdfTextWidth(line, 13, true);
    ops.push(pdfTextOp(line, (A4_WIDTH - w) / 2, y, 13, true, '0.059 0.090 0.165'));
    y -= 17;
  }

  // Centered Subtitle
  if (doc.subtitle) {
    for (const line of wrapTextToWidth(doc.subtitle, CONTENT_WIDTH - 24, 9.5, false)) {
      const w = measurePdfTextWidth(line, 9.5, false);
      ops.push(pdfTextOp(line, (A4_WIDTH - w) / 2, y, 9.5, false, '0.200 0.255 0.333'));
      y -= 13;
    }
  }

  // Centered Metadata lines
  if (doc.metadata && doc.metadata.length > 0) {
    for (const meta of doc.metadata) {
      for (const line of wrapTextToWidth(meta, CONTENT_WIDTH - 24, 8.5, false)) {
        const w = measurePdfTextWidth(line, 8.5, false);
        ops.push(pdfTextOp(line, (A4_WIDTH - w) / 2, y, 8.5, false, '0.278 0.333 0.412'));
        y -= 12;
      }
    }
  }

  // Clean horizontal separator under centered header
  y -= 2;
  ops.push(pdfStrokeLineOp(MARGIN_X, y, CONTENT_RIGHT, y, 1.0, '0.059 0.463 0.431'));
  y -= 16;

  return { ops, endY: y };
}

interface PdfJpegAsset {
  name: string;
  width: number;
  height: number;
  jpegBinary: string;
  colorSpace: 'DeviceRGB' | 'DeviceGray';
}

function extractJpegFromDataUrl(dataUrl?: string): Omit<PdfJpegAsset, 'name'> | null {
  if (!dataUrl) return null;
  const match = dataUrl.match(/^data:image\/jpe?g;base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  try {
    const bytes = base64ToUint8Array(match[1]);
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = bytes[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = (bytes[i + 5] << 8) | bytes[i + 6];
        const width = (bytes[i + 7] << 8) | bytes[i + 8];
        const components = bytes[i + 9];
        if (width > 0 && height > 0 && (components === 3 || components === 1)) {
          return {
            width,
            height,
            jpegBinary: uint8ArrayToLatin1(bytes),
            colorSpace: components === 1 ? 'DeviceGray' : 'DeviceRGB',
          };
        }
        return null;
      }
      if (marker === 0xd8 || marker === 0xd9 || marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      if (i + 3 >= bytes.length) break;
      const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
      if (segLen < 2) break;
      i += 2 + segLen;
    }
  } catch {
    return null;
  }
  return null;
}

function finalizePdfFromPages(
  pageStreams: string[],
  editTimestamp: string,
  imageAssets: PdfJpegAsset[] = [],
  options: { includeFooter?: boolean } = {}
): Uint8Array {
  const { includeFooter = true } = options;
  const objects: string[] = [];
  const addObject = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const fontRegularId = addObject(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  );
  const fontBoldId = addObject(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  );
  const fontSerifRegularId = addObject(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'
  );
  const fontSerifBoldId = addObject(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>'
  );

  const imageResourceEntries: string[] = [];
  for (const img of imageAssets) {
    const imgId = addObject(
      `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /${img.colorSpace} /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpegBinary.length} >>\nstream\n${img.jpegBinary}\nendstream`
    );
    imageResourceEntries.push(`/${img.name} ${imgId} 0 R`);
  }
  const xObjectDict =
    imageResourceEntries.length > 0 ? ` /XObject << ${imageResourceEntries.join(' ')} >>` : '';

  const pageIds: number[] = [];
  const pagesPlaceholderId = addObject('');
  const totalPages = Math.max(1, pageStreams.length);

  for (let i = 0; i < totalPages; i += 1) {
    const bodyOps = pageStreams[i] ?? '';
    const footerOps: string[] = [];

    if (includeFooter) {
      // Footer horizontal rule
      footerOps.push(pdfStrokeLineOp(MARGIN_X, FOOTER_RULE_Y, CONTENT_RIGHT, FOOTER_RULE_Y, 0.6, '0.796 0.835 0.882'));

      // Footer left: brand
      footerOps.push(
        pdfTextOp('MahoubloEduc · MAHOUBLO NOUBI SERVICES', MARGIN_X, FOOTER_TEXT_Y, 8, false, '0.392 0.455 0.545')
      );

      // Footer center: exact date (day, month, year) and hour of edit
      const editW = measurePdfTextWidth(editTimestamp, 8, true);
      footerOps.push(
        pdfTextOp(editTimestamp, (A4_WIDTH - editW) / 2 + 24, FOOTER_TEXT_Y, 8, true, '0.200 0.255 0.333')
      );

      // Footer right: page counter
      const pageStr = `Page ${i + 1}/${totalPages}`;
      const pageW = measurePdfTextWidth(pageStr, 8, false);
      footerOps.push(
        pdfTextOp(pageStr, CONTENT_RIGHT - pageW, FOOTER_TEXT_Y, 8, false, '0.392 0.455 0.545')
      );
    }

    const streamText = footerOps.length > 0 ? `${bodyOps}\n${footerOps.join('\n')}` : bodyOps;
    const contentId = addObject(
      `<< /Length ${streamText.length} >>\nstream\n${streamText}\nendstream`
    );
    const pageId = addObject(
      `<< /Type /Page /Parent ${pagesPlaceholderId} 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R /F3 ${fontSerifRegularId} 0 R /F4 ${fontSerifBoldId} 0 R >>${xObjectDict} >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[pagesPlaceholderId - 1] = `<< /Type /Pages /Kids [${pageIds
    .map((id) => `${id} 0 R`)
    .join(' ')}] /Count ${pageIds.length} >>`;

  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesPlaceholderId} 0 R >>`);

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function generateDocumentPdfBytes(doc: StructuredPdfDocument): Uint8Array {
  const editTimestamp = formatPdfEditTimestamp(doc.editedAt ?? new Date());
  const pages: PageState[] = [];

  const startNewPage = (): PageState => {
    const header = renderCenteredHeader(doc);
    const page: PageState = { ops: [...header.ops], y: header.endY };
    pages.push(page);
    return page;
  };

  let currentPage = startNewPage();

  const ensureSpace = (neededHeight: number): void => {
    if (currentPage.y - neededHeight < BODY_MIN_Y) {
      currentPage = startNewPage();
    }
  };

  const renderTableRow = (
    cells: TableColumnBox[],
    fontSize: number,
    isHeader: boolean,
    rowIndex: number,
    padX = 5
  ): { ops: string[]; height: number } => {
    const padY = 5;
    const lineHeight = fontSize + 3;

    const wrappedCells = cells.map((cell) => {
      const usableW = Math.max(12, cell.width - padX * 2);
      return {
        cell,
        lines: wrapTextToWidth(cell.text, usableW, fontSize, isHeader || cell.bold),
      };
    });

    const maxLines = Math.max(1, ...wrappedCells.map((w) => w.lines.length));
    const rowHeight = maxLines * lineHeight + padY * 2;
    const yTop = currentPage.y;
    const yBottom = yTop - rowHeight;
    const rowOps: string[] = [];

    // Row fill background
    if (isHeader) {
      rowOps.push(pdfFillRectOp(MARGIN_X, yBottom, CONTENT_WIDTH, rowHeight, '0.886 0.949 0.937'));
    } else if (rowIndex % 2 === 1) {
      rowOps.push(pdfFillRectOp(MARGIN_X, yBottom, CONTENT_WIDTH, rowHeight, '0.973 0.980 0.988'));
    }

    // Cell border grid (outer box + vertical column dividers)
    const borderRgb = isHeader ? '0.059 0.463 0.431' : '0.796 0.835 0.882';
    const borderW = isHeader ? 0.9 : 0.55;
    rowOps.push(pdfStrokeRectOp(MARGIN_X, yBottom, CONTENT_WIDTH, rowHeight, borderW, borderRgb));

    for (let c = 1; c < cells.length; c += 1) {
      const dividerX = cells[c].xStart;
      rowOps.push(pdfStrokeLineOp(dividerX, yTop, dividerX, yBottom, borderW, borderRgb));
    }

    // Cell text lines
    for (const { cell, lines } of wrappedCells) {
      const isBold = isHeader || cell.bold;
      const textRgb = isHeader ? '0.059 0.255 0.235' : '0.059 0.090 0.165';
      for (let li = 0; li < lines.length; li += 1) {
        const lineText = lines[li];
        const baselineY = yTop - padY - fontSize + 1 - li * lineHeight;
        let textX = cell.xStart + padX;
        if (cell.align === 'right') {
          const tw = measurePdfTextWidth(lineText, fontSize, isBold);
          textX = Math.max(cell.xStart + padX, cell.xEnd - padX - tw);
        } else if (cell.align === 'center') {
          const tw = measurePdfTextWidth(lineText, fontSize, isBold);
          textX = Math.max(cell.xStart + padX, cell.xStart + (cell.width - tw) / 2);
        }
        rowOps.push(pdfTextOp(lineText, textX, baselineY, fontSize, isBold, textRgb));
      }
    }

    return { ops: rowOps, height: rowHeight };
  };

  for (const section of doc.sections) {
    if (section.heading) {
      ensureSpace(26);
      // Section heading with left teal accent bar and light slate strip
      const stripH = 18;
      const stripBottom = currentPage.y - stripH + 4;
      currentPage.ops.push(pdfFillRectOp(MARGIN_X, stripBottom, CONTENT_WIDTH, stripH, '0.945 0.961 0.976'));
      currentPage.ops.push(pdfFillRectOp(MARGIN_X, stripBottom, 3.5, stripH, '0.059 0.463 0.431'));
      currentPage.ops.push(
        pdfTextOp(section.heading, MARGIN_X + 10, currentPage.y - 9, 10.5, true, '0.059 0.090 0.165')
      );
      currentPage.y -= stripH + 8;
    }

    if (section.paragraphs) {
      for (const p of section.paragraphs) {
        const lines = wrapTextToWidth(p, CONTENT_WIDTH - 8, 9.5, false);
        for (const line of lines) {
          ensureSpace(14);
          currentPage.ops.push(pdfTextOp(line, MARGIN_X + 4, currentPage.y, 9.5, false));
          currentPage.y -= 13.5;
        }
        currentPage.y -= 3;
      }
    }

    if (section.tableHeaders && section.tableHeaders.length > 0) {
      const colBoxes = buildColumnBoxes(section.tableHeaders);
      const headerColumns: TableColumnBox[] = section.tableHeaders.map((h, idx) => ({
        xStart: colBoxes[idx].xStart,
        xEnd: colBoxes[idx].xEnd,
        width: colBoxes[idx].width,
        text: h.text,
        bold: true,
        align: h.align ?? 'left',
      }));

      const tPadX = section.tablePadX ?? 5;
      const headerFont = section.tableFontSize ?? 8.5;
      const bodyFont = section.tableFontSize ?? 8.2;

      const drawHeaderRow = () => {
        const rendered = renderTableRow(headerColumns, headerFont, true, 0, tPadX);
        if (currentPage.y - rendered.height < BODY_MIN_Y) {
          currentPage = startNewPage();
        }
        const reRendered = renderTableRow(headerColumns, headerFont, true, 0, tPadX);
        currentPage.ops.push(...reRendered.ops);
        currentPage.y -= reRendered.height;
      };

      drawHeaderRow();

      if (!section.tableRows || section.tableRows.length === 0) {
        const emptyRow: TableColumnBox[] = [
          {
            xStart: MARGIN_X,
            xEnd: CONTENT_RIGHT,
            width: CONTENT_WIDTH,
            text: 'Aucune donnée enregistrée.',
            bold: false,
            align: 'center',
          },
        ];
        ensureSpace(22);
        const renderedEmpty = renderTableRow(emptyRow, headerFont, false, 0, tPadX);
        currentPage.ops.push(...renderedEmpty.ops);
        currentPage.y -= renderedEmpty.height;
      } else {
        for (let rIdx = 0; rIdx < section.tableRows.length; rIdx += 1) {
          const row = section.tableRows[rIdx];
          const rowColumns: TableColumnBox[] = colBoxes.map((box, idx) => ({
            xStart: box.xStart,
            xEnd: box.xEnd,
            width: box.width,
            text: row[idx]?.text ?? '',
            bold: Boolean(row[idx]?.bold),
            align: row[idx]?.align ?? 'left',
          }));

          const preMeasure = renderTableRow(rowColumns, bodyFont, false, rIdx, tPadX);
          if (currentPage.y - preMeasure.height < BODY_MIN_Y) {
            currentPage = startNewPage();
            drawHeaderRow();
          }
          const renderedRow = renderTableRow(rowColumns, bodyFont, false, rIdx, tPadX);
          currentPage.ops.push(...renderedRow.ops);
          currentPage.y -= renderedRow.height;
        }
      }
      currentPage.y -= 10;
    } else {
      currentPage.y -= 6;
    }
  }

  return finalizePdfFromPages(
    pages.map((p) => p.ops.join('\n')),
    editTimestamp
  );
}

export function triggerPdfDownload(bytes: Uint8Array, fileName: string): string {
  const safeName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return safeName;
}

export function downloadDocumentPdf(fileName: string, doc: StructuredPdfDocument): string {
  const bytes = generateDocumentPdfBytes(doc);
  return triggerPdfDownload(bytes, fileName);
}

/* ========================================================================== */
/* SPECIFIC MODULE PDF GENERATORS                                             */
/* ========================================================================== */

export function generateStaffAttendancePdfBytes(params: {
  mode: 'day' | 'week';
  selectedDate: string;
  school: SchoolInfo;
  teachers: SchoolTeacher[];
  records: DailyStaffAttendanceRecord[];
  editedAt?: Date;
}): Uint8Array {
  const { dates, rows } = buildStaffAttendanceExportRows({
    mode: params.mode,
    selectedDate: params.selectedDate,
    teachers: params.teachers,
    records: params.records,
  });

  const periodLabel =
    params.mode === 'week'
      ? `Semaine du ${formatDateFr(dates[0])} au ${formatDateFr(dates[dates.length - 1])}`
      : `Journée du ${formatDateFr(params.selectedDate)}`;

  return generateDocumentPdfBytes({
    title: 'MahoubloEduc — Fiche de présence du personnel',
    subtitle: `${params.school.nom || 'Établissement scolaire'} (${params.school.codeEtablissement})`,
    metadata: [
      `Directeur : ${params.school.directeur || '—'} · Période : ${periodLabel}`,
    ],
    editedAt: params.editedAt,
    sections: [
      {
        heading: 'Pointage journalier du personnel enseignant',
        tableHeaders: [
          { text: 'Date', x: 36 },
          { text: 'Enseignant', x: 108 },
          { text: 'Classe', x: 256 },
          { text: 'Statut', x: 312 },
          { text: 'Matin', x: 388 },
          { text: 'Soir', x: 434 },
          { text: 'Observation', x: 480 },
        ],
        tableRows:
          rows.length === 0
            ? []
            : rows.map((row) => [
                { text: formatDateFr(row.date), x: 36 },
                { text: row.teacherName, x: 108 },
                { text: row.classe, x: 256 },
                { text: row.status, x: 312 },
                { text: row.morningTime, x: 388 },
                { text: row.eveningTime, x: 434 },
                { text: row.note || '—', x: 480 },
              ]),
      },
      ...(rows.length === 0
        ? [
            {
              paragraphs: ['Aucun membre du personnel enregistré pour cette période.'],
            },
          ]
        : []),
    ],
  });
}

export function downloadStaffAttendancePdf(params: {
  mode: 'day' | 'week';
  selectedDate: string;
  school: SchoolInfo;
  teachers: SchoolTeacher[];
  records: DailyStaffAttendanceRecord[];
}): string {
  const bytes = generateStaffAttendancePdfBytes(params);
  const fileName =
    params.mode === 'week'
      ? `fiche-presence-personnel-semaine-${params.selectedDate}.pdf`
      : `fiche-presence-personnel-jour-${params.selectedDate}.pdf`;
  return triggerPdfDownload(bytes, fileName);
}

export function downloadAnalyticsReportPdf(params: {
  trimestre: Trimester;
  students: Student[];
  grades: GradeRecord[];
  cepCandidates: CepCandidate[];
  lessonPlans: LessonPlan[];
  teachers: SchoolTeacher[];
  parents: ParentAccount[];
  attendanceRecords: DailyAttendanceRecord[];
}): string {
  const summary = computeAnalytics({
    students: params.students,
    grades: params.grades,
    cepCandidates: params.cepCandidates,
    lessonPlans: params.lessonPlans,
    trimestre: params.trimestre,
  });

  return downloadDocumentPdf(`rapport-activites-T${params.trimestre}.pdf`, {
    title: `MahoubloEduc — Rapport des activités (Trimestre ${params.trimestre})`,
    subtitle: 'Synthèse statistique et indicateurs de pilotage scolaire',
    metadata: [
      `Effectif élèves : ${summary.totalStudents} (${summary.girlsCount} filles, ${summary.boysCount} garçons)`,
      `Moyenne générale : ${summary.globalAverage !== null ? `${summary.globalAverage.toFixed(2)}/20` : '—'} · Taux de réussite : ${summary.evaluatedCount > 0 ? `${summary.passRate}%` : '—'}`,
      `Candidats CEP : ${summary.cepTotal} (${summary.cepCompletionRate}% complets) · Parents : ${params.parents.length}`,
      `Personnel : ${params.teachers.length} · Fiches APC validées : ${summary.lessonPlansValidated}/${summary.lessonPlansTotal} · Feuilles d'appel : ${params.attendanceRecords.length}`,
    ],
    sections: [
      {
        heading: 'Répartition par classe (Maternelle 1 à CM2)',
        tableHeaders: [
          { text: 'Classe', x: 36 },
          { text: 'Effectif', x: 260, align: 'center' },
          { text: `Taux de réussite (T${params.trimestre})`, x: 400, align: 'center' },
        ],
        tableRows: summary.classBreakdown.map((row) => [
          { text: row.classe, x: 36 },
          { text: String(row.count), x: 260, align: 'center' },
          { text: row.passRate !== null ? `${row.passRate}%` : '—', x: 400, align: 'center' },
        ]),
      },
      {
        heading: `Moyennes par discipline (Trimestre ${params.trimestre})`,
        tableHeaders: [
          { text: 'Discipline', x: 36 },
          { text: 'Coefficient', x: 310, align: 'center' },
          { text: 'Moyenne obtenue', x: 420, align: 'center' },
        ],
        tableRows: summary.subjectAverages.map((subj) => {
          const coef = SUBJECTS.find((s) => s.key === subj.key)?.coef ?? 1;
          return [
            { text: subj.shortLabel, x: 36 },
            { text: String(coef), x: 310, align: 'center' },
            {
              text: subj.average !== null ? `${subj.average.toFixed(2)} / 20` : '—',
              x: 420,
              align: 'center',
            },
          ];
        }),
      },
    ],
  });
}

export function generateStudentsListPdfBytes(
  school: SchoolInfo,
  students: Student[],
  filterLabel: string,
  editedAt?: Date
): Uint8Array {
  return generateDocumentPdfBytes({
    title: 'MahoubloEduc — Registre nominatif des élèves',
    subtitle: `${school.nom || 'Établissement scolaire'} · Filtre : ${filterLabel}`,
    metadata: [`Effectif affiché : ${students.length} élève(s)`],
    editedAt,
    sections: [
      {
        heading: 'Liste officielle des élèves inscrits',
        tableFontSize: 7.2,
        tablePadX: 3.5,
        tableHeaders: [
          { text: 'Matricule', x: 36 },
          { text: 'Nom', x: 100 },
          { text: 'Prénom', x: 166 },
          { text: 'Sexe', x: 240, align: 'center' },
          { text: 'Date de naissance', x: 272, align: 'center' },
          { text: 'Lieu de naissance', x: 334 },
          { text: 'Nationalité', x: 400, align: 'center' },
          { text: 'NPI', x: 454, align: 'center' },
          { text: 'Contact du parent', x: 504 },
        ],
        tableRows: students.map((st) => [
          { text: st.matricule, x: 36 },
          { text: st.nom, x: 100 },
          { text: st.prenoms, x: 166 },
          { text: st.sexe, x: 240, align: 'center' },
          { text: formatDateFr(st.dateNaissance), x: 272, align: 'center' },
          { text: st.lieuNaissance || '—', x: 334 },
          { text: st.nationalite || '—', x: 400, align: 'center' },
          { text: st.npi || '—', x: 454, align: 'center' },
          { text: st.tuteurContact || '—', x: 504 },
        ]),
      },
    ],
  });
}

export function downloadStudentsListPdf(
  school: SchoolInfo,
  students: Student[],
  filterLabel: string
): string {
  const bytes = generateStudentsListPdfBytes(school, students, filterLabel);
  return triggerPdfDownload(bytes, `registre-eleves-${filterLabel.toLowerCase()}.pdf`);
}

export function downloadStudentAttendancePdf(params: {
  school: SchoolInfo;
  date: string;
  classe: string;
  students: Student[];
  entries: { studentId: string; status: string; note: string }[];
}): string {
  const presentCount = params.students.filter((st) => {
    const entry = params.entries.find((e) => e.studentId === st.id);
    return (entry?.status ?? 'Présent') === 'Présent';
  }).length;
  const absentCount = params.students.filter((st) => {
    const entry = params.entries.find((e) => e.studentId === st.id);
    return entry?.status === 'Absent';
  }).length;
  const permCount = params.students.filter((st) => {
    const entry = params.entries.find((e) => e.studentId === st.id);
    return entry?.status === 'Permissionnaire';
  }).length;

  return downloadDocumentPdf(`presence-eleves-${params.classe}-${params.date}.pdf`, {
    title: "MahoubloEduc — Fiche d'appel des élèves",
    subtitle: `${params.school.nom || 'Établissement scolaire'} · Classe ${params.classe}`,
    metadata: [
      `Date de l'appel : ${formatDateFr(params.date)} · Effectif : ${params.students.length} élève(s)`,
      `Présents : ${presentCount} · Absents : ${absentCount} · Permissionnaires : ${permCount}`,
    ],
    sections: [
      {
        heading: "Registre journalier de présence",
        tableHeaders: [
          { text: 'Nom', x: 36 },
          { text: 'Prénom', x: 135 },
          { text: 'Sexe', x: 245, align: 'center' },
          { text: 'Statut', x: 315, align: 'center' },
          { text: 'Motif (si permissionnaire)', x: 390 },
        ],
        tableRows: params.students.map((st) => {
          const entry = params.entries.find((e) => e.studentId === st.id);
          const status = entry?.status ?? 'Présent';
          const motif = status === 'Permissionnaire' ? entry?.note?.trim() || '—' : '—';
          return [
            { text: st.nom, x: 36 },
            { text: st.prenoms, x: 135 },
            { text: st.sexe, x: 245, align: 'center' },
            { text: status, x: 315, align: 'center' },
            { text: motif, x: 390 },
          ];
        }),
      },
    ],
  });
}

export function downloadGradesTablePdf(params: {
  trimestre: Trimester;
  selectedClass: string;
  students: Student[];
  grades: GradeRecord[];
}): string {
  const gradeMap = new Map<string, GradeRecord>();
  for (const g of params.grades) {
    if (g.trimestre === params.trimestre) gradeMap.set(g.studentId, g);
  }
  const withAvg = params.students.map((st) => {
    const rec = gradeMap.get(st.id);
    const average = rec ? calculateStudentAverage(rec.scores) : null;
    return { st, rec, average };
  });
  const ranks = rankStudents(
    withAvg.map((r) => ({ studentId: r.st.id, average: r.average }))
  );

  return downloadDocumentPdf(`releve-notes-T${params.trimestre}-${params.selectedClass}.pdf`, {
    title: `MahoubloEduc — Relevé de notes (/20) · Trimestre ${params.trimestre}`,
    subtitle: `Classe : ${params.selectedClass} · Effectif : ${params.students.length} élève(s)`,
    sections: [
      {
        heading: 'Tableau récapitulatif des évaluations',
        tableFontSize: 6.8,
        tablePadX: 2.2,
        tableHeaders: [
          { text: 'Élève', x: 32 },
          { text: 'Cl.', x: 136, align: 'center' },
          { text: 'EE', x: 164, align: 'center' },
          { text: 'Lec.', x: 194, align: 'center' },
          { text: 'ES', x: 224, align: 'center' },
          { text: 'EST', x: 254, align: 'center' },
          { text: 'Maths', x: 284, align: 'center' },
          { text: 'Dic.', x: 314, align: 'center' },
          { text: 'Des.', x: 344, align: 'center' },
          { text: 'C/P/C', x: 374, align: 'center' },
          { text: 'EPS', x: 404, align: 'center' },
          { text: 'Moy.', x: 436, align: 'center' },
          { text: 'Rang', x: 468, align: 'center' },
          { text: 'Mention', x: 504 },
        ],
        tableRows: withAvg.map(({ st, rec, average }) => {
          const rInfo = ranks.get(st.id);
          const mention = getMention(average);
          const fmt = (v: number | null | undefined) =>
            v !== null && v !== undefined ? v.toFixed(1) : '—';
          return [
            { text: `${st.nom} ${st.prenoms}`, x: 32 },
            { text: st.classe, x: 136, align: 'center' },
            { text: fmt(rec?.scores.expressionEcrite), x: 164, align: 'center' },
            { text: fmt(rec?.scores.lecture), x: 194, align: 'center' },
            { text: fmt(rec?.scores.es), x: 224, align: 'center' },
            { text: fmt(rec?.scores.est), x: 254, align: 'center' },
            { text: fmt(rec?.scores.mathematiques), x: 284, align: 'center' },
            { text: fmt(rec?.scores.dictee), x: 314, align: 'center' },
            { text: fmt(rec?.scores.dessin), x: 344, align: 'center' },
            { text: fmt(rec?.scores.chantPoesieConte), x: 374, align: 'center' },
            { text: fmt(rec?.scores.eps), x: 404, align: 'center' },
            { text: average !== null ? average.toFixed(2) : '—', x: 436, bold: true, align: 'center' },
            { text: rInfo ? rInfo.rankLabel : '—', x: 468, align: 'center' },
            { text: mention.label, x: 504 },
          ];
        }),
      },
    ],
  });
}

export function downloadReportCardPdf(params: {
  school: SchoolInfo;
  anneeScolaire: string;
  trimestre: Trimester;
  student: Student | null;
  gradeRecord?: GradeRecord;
  bulletin?: BulletinNote;
  rankLabel: string;
  totalRanked: number;
}): string {
  if (!params.student) {
    return downloadDocumentPdf('releve-de-notes.pdf', {
      title: 'MahoubloEduc — Relevé de notes',
      sections: [{ paragraphs: ['Aucun élève sélectionné pour l’édition du relevé de notes.'] }],
    });
  }
  const st = params.student;
  const average = params.gradeRecord ? calculateStudentAverage(params.gradeRecord.scores) : null;
  const mention = getMention(average);

  return downloadDocumentPdf(`releve-de-notes-${st.nom}-${st.prenoms}-T${params.trimestre}.pdf`, {
    title: `Relevé de notes — Trimestre ${params.trimestre}`,
    subtitle: `${params.school.nom || 'Établissement scolaire'} · ${params.school.commune || ''} · Année ${params.anneeScolaire}`,
    metadata: [
      `Circonscription : ${params.school.circonscription || '—'}`,
      `Élève : ${st.nom} ${st.prenoms} · Classe : ${st.classe} · Matricule : ${st.matricule}`,
      `Né(e) le ${formatDateFr(st.dateNaissance)} à ${st.lieuNaissance || params.school.commune || '—'}`,
    ],
    sections: [
      {
        heading: 'Résultats par discipline',
        tableHeaders: [
          { text: 'Matière', x: 36 },
          { text: 'Coef', x: 236, align: 'center' },
          { text: 'Note / 20', x: 286, align: 'center' },
          { text: 'Points pondérés', x: 360, align: 'center' },
          { text: 'Observation', x: 458 },
        ],
        tableRows: SUBJECTS.map((subj) => {
          const score = params.gradeRecord?.scores[subj.key] ?? null;
          const weighted = score !== null ? score * subj.coef : null;
          const obs = getMention(score).label;
          return [
            { text: subj.label, x: 36 },
            { text: String(subj.coef), x: 236, align: 'center' },
            { text: score !== null ? score.toFixed(2) : '—', x: 286, align: 'center' },
            { text: weighted !== null ? weighted.toFixed(2) : '—', x: 360, align: 'center' },
            { text: obs, x: 458 },
          ];
        }),
      },
      {
        heading: 'Bilan trimestriel et décision du conseil des maîtres',
        tableHeaders: [
          { text: 'Rubrique', x: 36 },
          { text: 'Appréciation / Valeur', x: 230 },
        ],
        tableRows: [
          [
            { text: 'Moyenne générale', x: 36, bold: true },
            { text: average !== null ? `${average.toFixed(2)} / 20` : 'En attente', x: 230, bold: true },
          ],
          [
            { text: `Rang dans la classe (${st.classe})`, x: 36 },
            { text: params.totalRanked > 0 ? `${params.rankLabel} / ${params.totalRanked}` : '—', x: 230 },
          ],
          [
            { text: 'Mention obtenue', x: 36 },
            { text: mention.label, x: 230 },
          ],
          [
            { text: 'Assiduité', x: 36 },
            { text: params.bulletin?.assiduite ?? 'Excellente', x: 230 },
          ],
          [
            { text: 'Décision du conseil', x: 36 },
            { text: params.bulletin?.decision || mention.decisionSuggestion, x: 230 },
          ],
          [
            { text: 'Observation du titulaire', x: 36 },
            { text: params.bulletin?.appreciation || mention.decisionSuggestion, x: 230 },
          ],
        ],
      },
    ],
  });
}

export function downloadCepCandidatesPdf(school: SchoolInfo, candidates: CepCandidate[]): string {
  return downloadDocumentPdf('liste-candidats-cep.pdf', {
    title: 'MahoubloEduc — Inscriptions au CEP',
    subtitle: `${school.nom || 'Établissement scolaire'} · ${candidates.length} candidat(s) enregistré(s)`,
    sections: [
      {
        heading: 'Liste officielle des candidats présentés au CEP',
        tableHeaders: [
          { text: 'N° Table', x: 36 },
          { text: 'Candidat', x: 108 },
          { text: 'Naissance', x: 256, align: 'center' },
          { text: 'Centre', x: 336 },
          { text: 'EPS', x: 444, align: 'center' },
          { text: 'Dossier', x: 488, align: 'center' },
        ],
        tableRows: candidates.map((c) => [
          { text: c.numeroTable, x: 36 },
          { text: `${c.nom} ${c.prenoms}`, x: 108 },
          { text: formatDateFr(c.dateNaissance), x: 256, align: 'center' },
          { text: c.centreExamen, x: 336 },
          { text: c.epreuveEps, x: 444, align: 'center' },
          { text: isCepComplete(c) ? 'Complet (4/4)' : `${countCepPieces(c)}/4`, x: 488, align: 'center' },
        ]),
      },
    ],
  });
}

export const STUDENT_CARD_WIDTH_CM = 9.5;
export const STUDENT_CARD_HEIGHT_CM = 5.5;
const PT_PER_CM = 72 / 2.54;
export const STUDENT_CARD_WIDTH_PT = Number((STUDENT_CARD_WIDTH_CM * PT_PER_CM).toFixed(2)); // 269.29 pt
export const STUDENT_CARD_HEIGHT_PT = Number((STUDENT_CARD_HEIGHT_CM * PT_PER_CM).toFixed(2)); // 155.91 pt

function truncatePdfTextToWidth(text: string, maxWidth: number, fontSize: number, bold = false): string {
  const clean = text.trim();
  if (!clean) return '';
  if (measurePdfTextWidth(clean, fontSize, bold) <= maxWidth) return clean;
  const ellipsis = '...';
  let out = '';
  for (const ch of clean) {
    if (measurePdfTextWidth(`${out}${ch}${ellipsis}`, fontSize, bold) > maxWidth) {
      break;
    }
    out += ch;
  }
  return out ? `${out}${ellipsis}` : clean.slice(0, 1);
}

export function generateStudentCardsPdfBytes(
  school: SchoolInfo,
  identity: EducatorIdentity,
  students: Student[],
  editedAt: Date = new Date(),
  cepCandidates: CepCandidate[] = []
): Uint8Array {
  const docMeta: StructuredPdfDocument = {
    title: "MahoubloEduc — Cartes d'identité scolaire",
    subtitle: `${school.nom || 'Établissement scolaire'} · Année scolaire ${identity.anneeScolaire}`,
    metadata: [
      `Format officiel : ${STUDENT_CARD_WIDTH_CM} cm x ${STUDENT_CARD_HEIGHT_CM} cm · Nombre de cartes : ${students.length}`,
    ],
    sections: [],
    editedAt,
  };

  if (students.length === 0) {
    return generateDocumentPdfBytes({
      ...docMeta,
      sections: [{ paragraphs: ['Aucun élève enregistré pour générer les cartes scolaires.'] }],
    });
  }

  const editTimestamp = formatPdfEditTimestamp(editedAt);
  const imageAssets: PdfJpegAsset[] = [
    {
      name: 'ImArmoiries',
      width: BENIN_ARMOIRIES_WIDTH,
      height: BENIN_ARMOIRIES_HEIGHT,
      jpegBinary: uint8ArrayToLatin1(base64ToUint8Array(BENIN_ARMOIRIES_JPEG_B64)),
      colorSpace: 'DeviceRGB',
    },
  ];

  const studentPhotoNames = new Map<string, string>();
  students.forEach((st, idx) => {
    const parsed = extractJpegFromDataUrl(st.photoUrl);
    if (parsed) {
      const name = `ImStu${idx}`;
      imageAssets.push({ name, ...parsed });
      studentPhotoNames.set(st.id, name);
    }
  });

  const cols = 2;
  const rowsPerPage = 5;
  const cardsPerPage = cols * rowsPerPage;
  const gapX = 14;
  const gapY = 8;
  const startX = (A4_WIDTH - (cols * STUDENT_CARD_WIDTH_PT + gapX)) / 2;
  const startY =
    A4_HEIGHT -
    (A4_HEIGHT - (rowsPerPage * STUDENT_CARD_HEIGHT_PT + (rowsPerPage - 1) * gapY)) / 2;

  const deptLine2 = `MATERNEL ET PRIMAIRE ${formatDepartementGenitive(school.departement)}`;
  const csHeader = formatCirconscriptionHeader(school.circonscription, school.commune);
  const schoolNameUpper = formatSchoolCardHeaderName(school.nom);
  const anneeClean = (identity.anneeScolaire || '2026-2027').replace(/\s+/g, '');
  const directorName = school.directeur || `${identity.prenoms} ${identity.nom}`.trim();
  const schoolPhone = school.telephone || identity.telephone || '';

  const pageStreams: string[] = [];

  for (let pageOffset = 0; pageOffset < students.length; pageOffset += cardsPerPage) {
    const ops: string[] = [];

    const chunk = students.slice(pageOffset, pageOffset + cardsPerPage);
    chunk.forEach((st, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cardX = startX + col * (STUDENT_CARD_WIDTH_PT + gapX);
      const cardYTop = startY - row * (STUDENT_CARD_HEIGHT_PT + gapY);
      const cardYBottom = cardYTop - STUDENT_CARD_HEIGHT_PT;
      const centerX = cardX + STUDENT_CARD_WIDTH_PT / 2;

      // Pure white 9.5 cm x 5.5 cm card canvas
      ops.push(pdfFillRectOp(cardX, cardYBottom, STUDENT_CARD_WIDTH_PT, STUDENT_CARD_HEIGHT_PT, '1 1 1'));

      // 1. Left & right Benin coat of arms emblems in header (enlarged proportionally)
      const emblemW = 32;
      const emblemH = 28.7;
      const emblemY = cardYTop - 3.5 - emblemH;
      ops.push(pdfImageOp('ImArmoiries', cardX + 4.5, emblemY, emblemW, emblemH));
      ops.push(
        pdfImageOp(
          'ImArmoiries',
          cardX + STUDENT_CARD_WIDTH_PT - 4.5 - emblemW,
          emblemY,
          emblemW,
          emblemH
        )
      );

      // 2. Centered official hierarchy header (Times-Bold, cleared between emblems, zero truncation)
      const headerMaxW = STUDENT_CARD_WIDTH_PT - 2 * (4.5 + emblemW + 4);
      const line1 = 'DIRECTION DEPARTEMENTALE DES ENSEIGNEMENTS';
      const l1Font = measurePdfTextWidth(line1, 5.4, true) <= headerMaxW ? 5.4 : 4.9;
      ops.push(
        pdfTextOp(
          line1,
          centerX - measurePdfTextWidth(line1, l1Font, true) / 2,
          cardYTop - 10.0,
          l1Font,
          true,
          '0.000 0.000 0.000',
          'serif'
        )
      );

      const deptLines = wrapTextToWidth(deptLine2, headerMaxW, 5.4, true).slice(0, 1);
      const l2 = deptLines[0] || deptLine2;
      ops.push(
        pdfTextOp(
          l2,
          centerX - measurePdfTextWidth(l2, 5.4, true) / 2,
          cardYTop - 16.5,
          5.4,
          true,
          '0.000 0.000 0.000',
          'serif'
        )
      );

      // Subtle 15-dot rule under DDEMP
      const dotSeparator = '.'.repeat(15);
      ops.push(
        pdfTextOp(
          dotSeparator,
          centerX - measurePdfTextWidth(dotSeparator, 5.5, false) / 2,
          cardYTop - 20.4,
          5.5,
          false,
          '0.450 0.490 0.550',
          'serif'
        )
      );

      const csLines = wrapTextToWidth(csHeader, headerMaxW, 5.7, true);
      const l3 = csLines[0] || csHeader;
      ops.push(
        pdfTextOp(
          l3,
          centerX - measurePdfTextWidth(l3, 5.7, true) / 2,
          cardYTop - 26.2,
          5.7,
          true,
          '0.106 0.259 0.451',
          'serif'
        )
      );

      const schoolHeaderMaxW = headerMaxW;
      const schoolFontSize =
        measurePdfTextWidth(schoolNameUpper, 6.7, true) <= schoolHeaderMaxW ? 6.7 : 5.7;
      const schoolLines = wrapTextToWidth(schoolNameUpper, schoolHeaderMaxW, schoolFontSize, true).slice(0, 2);
      const schoolBaseY = schoolLines.length > 1 ? cardYTop - 32.5 : cardYTop - 35.8;
      schoolLines.forEach((sLine, sIdx) => {
        ops.push(
          pdfTextOp(
            sLine,
            centerX - measurePdfTextWidth(sLine, schoolFontSize, true) / 2,
            schoolBaseY - sIdx * 6.5,
            schoolFontSize,
            true,
            '0.545 0.000 0.000',
            'serif'
          )
        );
      });

      // 3. Full-width Royal Blue Banner (#0b70b9)
      const bannerH = 14.0;
      const bannerBottom = cardYTop - 40.5 - bannerH;
      ops.push(pdfFillRectOp(cardX, bannerBottom, STUDENT_CARD_WIDTH_PT, bannerH, '0.043 0.439 0.725'));
      const bannerText = `CARTE D'IDENTITE SCOLAIRE : ${anneeClean}`;
      ops.push(
        pdfTextOp(
          bannerText,
          centerX - measurePdfTextWidth(bannerText, 7.6, true) / 2,
          bannerBottom + 4.0,
          7.6,
          true,
          '1 1 1',
          'serif'
        )
      );

      // 4. Bottom Benin Flag Tricolor Strip (green / yellow / red) inside small white margin
      const flagPad = 3.5;
      const flagH = 8.5;
      const flagY = cardYBottom + flagPad;
      const flagTop = flagY + flagH;
      const flagTotalW = STUDENT_CARD_WIDTH_PT - flagPad * 2;
      const thirdW = flagTotalW / 3;
      ops.push(pdfFillRectOp(cardX + flagPad, flagY, thirdW, flagH, '0.000 0.529 0.318'));
      ops.push(pdfFillRectOp(cardX + flagPad + thirdW, flagY, thirdW, flagH, '0.988 0.820 0.086'));
      ops.push(pdfFillRectOp(cardX + flagPad + thirdW * 2, flagY, thirdW, flagH, '0.910 0.067 0.176'));

      // 5. Left Portrait Photo (exact 4,50 x 3,50 ratio -> 61.7 pt height x 48 pt width) + Candidate Signature Space Below
      const photoX = cardX + 6;
      const photoW = 48;
      const photoH = 61.7;
      const photoTop = bannerBottom - 3.5;
      const photoY = photoTop - photoH;
      const photoAssetName = studentPhotoNames.get(st.id);
      if (photoAssetName) {
        ops.push(pdfImageOp(photoAssetName, photoX, photoY, photoW, photoH));
        ops.push(pdfStrokeRectOp(photoX, photoY, photoW, photoH, 0.4, '0.780 0.820 0.870'));
      } else {
        ops.push(pdfFillRectOp(photoX, photoY, photoW, photoH, '0.953 0.965 0.976'));
        ops.push(pdfStrokeRectOp(photoX, photoY, photoW, photoH, 0.5, '0.780 0.820 0.870'));
        const initials = `${(st.nom || '?').slice(0, 1)}${(st.prenoms || '').slice(0, 1)}`.toUpperCase();
        const initW = measurePdfTextWidth(initials, 12, true);
        ops.push(
          pdfTextOp(
            initials,
            photoX + (photoW - initW) / 2,
            photoY + photoH / 2 - 2,
            12,
            true,
            '0.106 0.259 0.451',
            'serif'
          )
        );
      }

      // Open blank candidate signature zone directly underneath the photo (no label printed)

      // 6. Center 8 Identity Rows (flush from under blue banner, evenly distributed, zero truncation)
      const labelX = photoX + photoW + 7.5;
      const valX = labelX + 58;
      const sigLeftX = cardX + STUDENT_CARD_WIDTH_PT - 76;
      const tableNum = findStudentCepTableNumber(st, cepCandidates);

      const rows: { label: string; value: string; rgb?: string; fullWidthUpper?: boolean }[] = [
        { label: 'N° de Table :', value: tableNum, fullWidthUpper: true },
        { label: 'Nom :', value: st.nom.toUpperCase(), fullWidthUpper: true },
        { label: 'Prénom (s) :', value: st.prenoms, rgb: '0.106 0.294 0.478', fullWidthUpper: true },
        { label: 'Sexe :', value: st.sexe, fullWidthUpper: true },
        { label: 'Date de naissance :', value: formatDateFr(st.dateNaissance) },
        {
          label: 'Lieu de naissance :',
          value: (st.lieuNaissance || school.commune || '').toUpperCase(),
        },
        { label: 'N° matricule :', value: st.matricule },
        { label: 'Classe :', value: st.classe },
      ];

      const fieldFontSize = 6.3;
      const wrapLineStep = 6.7;
      const wrappedRows = rows.map((r) => {
        if (!r.value) return { ...r, lines: [] as string[] };
        const allowedW = r.fullWidthUpper
          ? cardX + STUDENT_CARD_WIDTH_PT - 8 - valX
          : sigLeftX - 4 - valX;
        return {
          ...r,
          lines: wrapTextToWidth(r.value, Math.max(48, allowedW), fieldFontSize, true).slice(0, 2),
        };
      });

      const extraWrapLines = wrappedRows.reduce(
        (acc, r) => acc + Math.max(0, r.lines.length - 1),
        0
      );
      const topRowY = bannerBottom - 9.2;
      const bottomRowY = flagTop + 4.8;
      const availableSpan = Math.max(56, topRowY - bottomRowY - extraWrapLines * wrapLineStep);
      const baseRowStep = availableSpan / 7;

      let rowY = topRowY;
      for (const r of wrappedRows) {
        ops.push(pdfTextOp(r.label, labelX, rowY, fieldFontSize, true, '0.000 0.000 0.000', 'serif'));
        r.lines.forEach((line, lIdx) => {
          ops.push(
            pdfTextOp(
              line,
              valX,
              rowY - lIdx * wrapLineStep,
              fieldFontSize,
              true,
              r.rgb ?? '0.000 0.000 0.000',
              'serif'
            )
          );
        });
        rowY -= baseRowStep + Math.max(0, r.lines.length - 1) * wrapLineStep;
      }

      // 7. Right Signature Block (Le Directeur + Name + Telephone, fully legible without truncation)
      const sigCenterX = cardX + STUDENT_CARD_WIDTH_PT - 39;
      const dirMaxW = 72;
      const dirLabel = 'Le Directeur';
      ops.push(
        pdfTextOp(
          dirLabel,
          sigCenterX - measurePdfTextWidth(dirLabel, 6.4, true) / 2,
          bannerBottom - 39,
          6.4,
          true,
          '0.106 0.259 0.451',
          'serif'
        )
      );

      const phoneLines = schoolPhone
        ? wrapTextToWidth(schoolPhone, dirMaxW, 5.6, true).slice(0, 2)
        : [];
      const dirNameLines = directorName
        ? wrapTextToWidth(directorName, dirMaxW, 5.8, true).slice(0, 2)
        : [];

      let bottomCursorY = flagTop + 4.0;
      for (let i = phoneLines.length - 1; i >= 0; i -= 1) {
        const line = phoneLines[i];
        ops.push(
          pdfTextOp(
            line,
            sigCenterX - measurePdfTextWidth(line, 5.6, true) / 2,
            bottomCursorY,
            5.6,
            true,
            '0.000 0.000 0.000',
            'serif'
          )
        );
        bottomCursorY += 6.6;
      }

      if (phoneLines.length > 0 && dirNameLines.length > 0) {
        bottomCursorY += 1.0;
      }

      for (let i = dirNameLines.length - 1; i >= 0; i -= 1) {
        const line = dirNameLines[i];
        ops.push(
          pdfTextOp(
            line,
            sigCenterX - measurePdfTextWidth(line, 5.8, true) / 2,
            bottomCursorY,
            5.8,
            true,
            '0.106 0.294 0.478',
            'serif'
          )
        );
        bottomCursorY += 6.8;
      }

      // 8. Crisp 2.0 pt Solid Black Outer Border (exact 9.5 cm x 5.5 cm) + subtle crop marks
      ops.push(
        pdfStrokeRectOp(
          cardX,
          cardYBottom,
          STUDENT_CARD_WIDTH_PT,
          STUDENT_CARD_HEIGHT_PT,
          2.0,
          '0.000 0.000 0.000'
        )
      );

      const tick = 4;
      const tickRgb = '0.580 0.640 0.720';
      ops.push(pdfStrokeLineOp(cardX - tick - 2, cardYTop, cardX - 2, cardYTop, 0.45, tickRgb));
      ops.push(pdfStrokeLineOp(cardX, cardYTop + 2, cardX, cardYTop + tick + 2, 0.45, tickRgb));
      ops.push(
        pdfStrokeLineOp(
          cardX + STUDENT_CARD_WIDTH_PT + 2,
          cardYTop,
          cardX + STUDENT_CARD_WIDTH_PT + tick + 2,
          cardYTop,
          0.45,
          tickRgb
        )
      );
      ops.push(
        pdfStrokeLineOp(
          cardX + STUDENT_CARD_WIDTH_PT,
          cardYTop + 2,
          cardX + STUDENT_CARD_WIDTH_PT,
          cardYTop + tick + 2,
          0.45,
          tickRgb
        )
      );
      ops.push(pdfStrokeLineOp(cardX - tick - 2, cardYBottom, cardX - 2, cardYBottom, 0.45, tickRgb));
      ops.push(pdfStrokeLineOp(cardX, cardYBottom - 2, cardX, cardYBottom - tick - 2, 0.45, tickRgb));
      ops.push(
        pdfStrokeLineOp(
          cardX + STUDENT_CARD_WIDTH_PT + 2,
          cardYBottom,
          cardX + STUDENT_CARD_WIDTH_PT + tick + 2,
          cardYBottom,
          0.45,
          tickRgb
        )
      );
      ops.push(
        pdfStrokeLineOp(
          cardX + STUDENT_CARD_WIDTH_PT,
          cardYBottom - 2,
          cardX + STUDENT_CARD_WIDTH_PT,
          cardYBottom - tick - 2,
          0.45,
          tickRgb
        )
      );
    });

    pageStreams.push(ops.join('\n'));
  }

  return finalizePdfFromPages(pageStreams, editTimestamp, imageAssets, { includeFooter: false });
}

export function downloadStudentCardsPdf(
  school: SchoolInfo,
  identity: EducatorIdentity,
  students: Student[],
  cepCandidates: CepCandidate[] = []
): string {
  const bytes = generateStudentCardsPdfBytes(school, identity, students, new Date(), cepCandidates);
  return triggerPdfDownload(bytes, 'cartes-identite-scolaire.pdf');
}

export function downloadExamPaperPdf(paper: ExamPaper | null, includeCorrige: boolean): string {
  if (!paper) {
    return downloadDocumentPdf('epreuve-evaluation.pdf', {
      title: "MahoubloEduc — Épreuve d'évaluation",
      sections: [{ paragraphs: ['Aucune épreuve sélectionnée.'] }],
    });
  }
  const sections: PdfDocumentSection[] = [
    {
      heading: 'Sujet et consignes',
      paragraphs: [paper.consignes],
    },
  ];
  if (includeCorrige) {
    sections.push({
      heading: 'Éléments de corrigé & barème',
      paragraphs: [paper.corrige],
    });
  }
  return downloadDocumentPdf(`epreuve-${paper.classe}-T${paper.trimestre}-${paper.id}.pdf`, {
    title: paper.titre,
    subtitle: `${paper.discipline} · Classe ${paper.classe} · Trimestre ${paper.trimestre}`,
    metadata: [`Durée : ${paper.duree} · Barème total : /${paper.bareme} · Date : ${formatDateFr(paper.dateCreation)}`],
    sections,
  });
}

export function downloadLessonPlanPdf(plan: LessonPlan | null): string {
  if (!plan) {
    return downloadDocumentPdf('fiche-pedagogique-apc.pdf', {
      title: 'MahoubloEduc — Fiche pédagogique (APC)',
      sections: [{ paragraphs: ['Aucune fiche pédagogique sélectionnée.'] }],
    });
  }
  return downloadDocumentPdf(`fiche-${plan.numeroFiche}-${plan.classe}.pdf`, {
    title: `Fiche pédagogique ${plan.numeroFiche} — ${plan.titre}`,
    subtitle: `${plan.discipline} · Classe ${plan.classe} · ${plan.sa}`,
    metadata: [
      `Durée : ${plan.duree} · Séance du ${formatDateFr(plan.dateSeance)} · Statut : ${plan.statut}`,
      `Compétence visée : ${plan.competence}`,
      `Matériel didactique : ${plan.materiel}`,
    ],
    sections: [
      {
        heading: 'Déroulement pédagogique de la séance (APC)',
        tableHeaders: [
          { text: 'Phase', x: 36 },
          { text: 'Activités & Consignes pédagogiques', x: 165 },
        ],
        tableRows: [
          [
            { text: '1. Introduction', x: 36, bold: true },
            { text: plan.deroulement.introduction, x: 165 },
          ],
          [
            { text: '2. Réalisation', x: 36, bold: true },
            { text: plan.deroulement.realisation, x: 165 },
          ],
          [
            { text: '3. Retour et projection', x: 36, bold: true },
            { text: plan.deroulement.retourProjection, x: 165 },
          ],
        ],
      },
    ],
  });
}

export function downloadParentsPdf(parents: ParentAccount[]): string {
  return downloadDocumentPdf('repertoire-comptes-parents.pdf', {
    title: 'MahoubloEduc — Répertoire des Comptes Parents',
    subtitle: 'Coordonnées et suivi des responsables légaux',
    metadata: [`Effectif : ${parents.length} compte(s) enregistré(s)`],
    sections: [
      {
        heading: 'Liste des comptes parents',
        tableHeaders: [
          { text: 'Parent / Tuteur', x: 36 },
          { text: 'Élève concerné', x: 186 },
          { text: 'Classe', x: 330, align: 'center' },
          { text: 'Téléphone', x: 394 },
          { text: 'E-mail', x: 476 },
        ],
        tableRows: parents.map((p) => [
          { text: `${p.nomParent} ${p.prenomsParent}`, x: 36 },
          { text: p.enfantNom, x: 186 },
          { text: p.classeEnfant, x: 330, align: 'center' },
          { text: p.telephone, x: 394 },
          { text: p.email || '—', x: 476 },
        ]),
      },
    ],
  });
}

export function downloadCareerEntriesPdf(title: string, entries: CareerEntry[]): string {
  return downloadDocumentPdf('cursus-parcours.pdf', {
    title,
    subtitle: 'Historique du cheminement et des affectations',
    metadata: [`Nombre d'étapes enregistrées : ${entries.length}`],
    sections: [
      {
        heading: 'Tableau chronologique du cursus',
        tableHeaders: [
          { text: 'Année', x: 36 },
          { text: 'Établissement', x: 116 },
          { text: 'Classe', x: 264, align: 'center' },
          { text: 'Fonction / Statut', x: 330 },
          { text: 'Diplôme / Formation', x: 448 },
        ],
        tableRows: entries.map((ce) => [
          { text: ce.anneeScolaire, x: 36 },
          { text: `${ce.ecole} (${ce.commune})`, x: 116 },
          { text: ce.classeTenue, x: 264, align: 'center' },
          { text: ce.fonctionExercee, x: 330 },
          { text: ce.diplomeOuFormation || '—', x: 448 },
        ]),
      },
    ],
  });
}

export function downloadPersonnelDirectoryPdf(
  school: SchoolInfo,
  identity: EducatorIdentity,
  teachers: SchoolTeacher[]
): string {
  return downloadDocumentPdf('annuaire-personnel.pdf', {
    title: 'MahoubloEduc — Annuaire du Personnel',
    subtitle: `${school.nom || 'Établissement scolaire'} · ${school.commune || ''}`,
    metadata: [
      `Chef d'établissement : ${identity.nom} ${identity.prenoms} (${identity.grade} · Matricule ${identity.matricule})`,
      `Personnel enseignant enregistré : ${teachers.length}`,
    ],
    sections: [
      {
        heading: "Liste nominative de l'équipe enseignante",
        tableHeaders: [
          { text: 'Matricule', x: 36 },
          { text: 'Nom & Prénoms', x: 122 },
          { text: 'Classe', x: 276, align: 'center' },
          { text: 'Grade', x: 336 },
          { text: 'Téléphone', x: 436 },
          { text: 'Statut', x: 512, align: 'center' },
        ],
        tableRows: teachers.map((t) => [
          { text: t.matricule, x: 36 },
          { text: `${t.nom} ${t.prenoms}`, x: 122 },
          { text: t.classeTenue, x: 276, align: 'center' },
          { text: t.grade, x: 336 },
          { text: t.telephone, x: 436 },
          { text: t.statut, x: 512, align: 'center' },
        ]),
      },
    ],
  });
}

export function downloadTrainingsPdf(title: string, trainings: OnlineTrainingCourse[]): string {
  return downloadDocumentPdf('formations-personnel.pdf', {
    title,
    subtitle: 'Suivi des modules de perfectionnement professionnel',
    metadata: [`Nombre de modules : ${trainings.length}`],
    sections: [
      {
        heading: 'Tableau des formations enregistrées',
        tableHeaders: [
          { text: 'Intitulé', x: 36 },
          { text: 'Formateur', x: 244 },
          { text: 'Durée', x: 370, align: 'center' },
          { text: 'Statut', x: 432, align: 'center' },
          { text: 'Date', x: 498, align: 'center' },
        ],
        tableRows: trainings.map((tr) => [
          { text: tr.titre, x: 36 },
          { text: tr.formateur, x: 244 },
          { text: tr.duree, x: 370, align: 'center' },
          { text: tr.statut, x: 432, align: 'center' },
          { text: formatDateFr(tr.dateInscription), x: 498, align: 'center' },
        ]),
      },
    ],
  });
}
