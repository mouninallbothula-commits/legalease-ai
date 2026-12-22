import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import { DocumentChunk, DocumentFormat, DocumentPage, ExtractionMethod } from '../src/types';
import { getGeminiClient, isGeminiConfigured, TEXT_MODEL, withRetry } from './gemini';

export interface ProcessedDocumentOutput {
  format: DocumentFormat;
  pages: DocumentPage[];
  chunks: DocumentChunk[];
  wordCount: number;
  extractionMethod: ExtractionMethod;
  usedOcr: boolean;
}

const ALLOWED_EXTENSIONS = new Set(['pdf', 'docx', 'txt', 'md', 'png', 'jpg', 'jpeg', 'webp']);

export function detectFileFormat(fileName: string, mimeType: string): DocumentFormat {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    // Allow fallback by MIME type only for safe known formats
    if (mimeType === 'application/pdf') return 'PDF';
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'DOCX';
    if (mimeType === 'text/plain') return 'TXT';
    if (mimeType.startsWith('image/png') || mimeType.startsWith('image/jpeg') || mimeType.startsWith('image/webp')) {
      return 'IMAGE';
    }
    throw new Error('Unsupported file type. Upload PDF, DOCX, TXT, PNG, JPG, or WEBP files.');
  }
  if (ext === 'pdf') return 'PDF';
  if (ext === 'docx') return 'DOCX';
  if (ext === 'txt' || ext === 'md') return 'TXT';
  return 'IMAGE';
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

/**
 * Splits a continuous string into logical page segments (~420 words per page) preserving paragraph boundaries.
 */
function paginateText(text: string, wordsPerPage = 420, usedOcr = false): DocumentPage[] {
  const explicitPages = text.split(/\f+/);
  if (explicitPages.length > 1) {
    return explicitPages
      .map((p, idx) => {
        const cleaned = normalizeText(p);
        return {
          pageNumber: idx + 1,
          text: cleaned,
          charCount: cleaned.length,
          usedOcr,
        };
      })
      .filter((p) => p.charCount > 0)
      .map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
  }

  const paragraphs = normalizeText(text).split(/\n\n+/);
  const pages: DocumentPage[] = [];
  let current: string[] = [];
  let currentWords = 0;

  for (const para of paragraphs) {
    const pw = countWords(para);
    if (currentWords > 0 && currentWords + pw > wordsPerPage) {
      const joined = current.join('\n\n');
      pages.push({
        pageNumber: pages.length + 1,
        text: joined,
        charCount: joined.length,
        usedOcr,
      });
      current = [para];
      currentWords = pw;
    } else {
      current.push(para);
      currentWords += pw;
    }
  }

  if (current.length > 0) {
    const joined = current.join('\n\n');
    pages.push({
      pageNumber: pages.length + 1,
      text: joined,
      charCount: joined.length,
      usedOcr,
    });
  }

  return pages.length > 0
    ? pages
    : [{ pageNumber: 1, text: normalizeText(text), charCount: normalizeText(text).length, usedOcr }];
}

/**
 * Multimodal OCR via Gemini Interactions API for scanned PDFs and photographed legal notices.
 */
async function extractWithGeminiOcr(
  buffer: Buffer,
  mimeType: string,
  kind: 'document' | 'image'
): Promise<DocumentPage[]> {
  if (!isGeminiConfigured()) {
    throw new Error('Scanned document OCR requires a configured Gemini API key.');
  }
  const ai = getGeminiClient();
  const base64Data = buffer.toString('base64');

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: TEXT_MODEL,
      system_instruction:
        'You are a precise legal OCR transcription engine. Extract all readable text verbatim from the uploaded legal document while preserving page breaks, section numbers, headings, dates, dollar amounts, and party names. Do not summarize or invent missing words. If a word is illegible, write [illegible].',
      input: [
        {
          type: kind,
          mime_type: mimeType,
          data: base64Data,
        } as any,
        {
          type: 'text',
          text: 'Transcribe every page of this legal document verbatim as JSON with an array of pages.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            pages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  pageNumber: { type: 'integer' },
                  text: { type: 'string' },
                },
                required: ['pageNumber', 'text'],
              },
            },
          },
          required: ['pages'],
        },
      },
      store: false,
    })
  );

  const rawJson = interaction.output_text?.trim() || '{"pages":[]}';
  const parsed = JSON.parse(rawJson) as { pages?: Array<{ pageNumber: number; text: string }> };
  const extracted = (parsed.pages ?? [])
    .map((p, idx) => {
      const cleaned = normalizeText(String(p.text ?? ''));
      return {
        pageNumber: Number(p.pageNumber) || idx + 1,
        text: cleaned,
        charCount: cleaned.length,
        usedOcr: true,
      };
    })
    .filter((p) => p.charCount > 0);

  if (extracted.length === 0) {
    throw new Error('OCR could not detect readable text in the uploaded file.');
  }
  return extracted;
}

const CLAUSE_HEADING_REGEX =
  /^(?:(ARTICLE|SECTION|CLAUSE)\s+[IVXLC0-9]+(?:\.[0-9]+)*[.:—\-\s]+.+|\d+(?:\.\d+){0,2}[.)]\s+[A-Z][A-Za-z0-9\s,&'()/-]{2,72}|[A-Z][A-Z\s,&'-]{4,50}:?$)/;

/**
 * Clause-aware legal text segmentation that keeps section identifiers, headings,
 * and exact page provenance attached to every chunk for verifiable citations.
 */
export function chunkPagesClauseAware(documentId: string, pages: DocumentPage[]): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let seq = 1;
  let lastClauseId = 'Preamble';
  let lastHeading = 'Preamble & Parties';

  for (const page of pages) {
    const paragraphs = page.text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    let buffer: string[] = [];
    let bufferClauseId = lastClauseId;
    let bufferHeading = lastHeading;
    let bufferWords = 0;

    const flush = () => {
      if (buffer.length === 0) return;
      const text = buffer.join('\n\n').trim();
      if (text.length < 20 && chunks.length > 0) {
        chunks[chunks.length - 1].text += `\n\n${text}`;
        chunks[chunks.length - 1].tokenEstimate = Math.ceil(chunks[chunks.length - 1].text.length / 4);
      } else {
        chunks.push({
          id: `${documentId}-chunk-${seq++}`,
          documentId,
          pageNumber: page.pageNumber,
          clauseId: bufferClauseId,
          heading: bufferHeading,
          text,
          tokenEstimate: Math.ceil(text.length / 4),
        });
      }
      buffer = [];
      bufferWords = 0;
    };

    for (const para of paragraphs) {
      const firstLine = para.split('\n')[0].trim();
      const isHeadingMatch = CLAUSE_HEADING_REGEX.test(firstLine) && firstLine.length <= 110;
      const numMatch = firstLine.match(/^((?:ARTICLE|SECTION|CLAUSE)\s+[IVXLC0-9]+(?:\.[0-9]+)*|\d+(?:\.\d+){0,2})/i);
      const pw = countWords(para);

      if (isHeadingMatch && bufferWords > 35) {
        flush();
      }

      if (isHeadingMatch) {
        const extractedId = numMatch ? numMatch[1].replace(/\s+/g, ' ').trim() : `§${seq}`;
        const cleanedHeading = firstLine
          .replace(/^((?:ARTICLE|SECTION|CLAUSE)\s+[IVXLC0-9]+(?:\.[0-9]+)*|\d+(?:\.\d+){0,2})[.):—\-\s]*/i, '')
          .replace(/:$/, '')
          .trim();
        bufferClauseId = extractedId.startsWith('§') || /^[A-Za-z]/.test(extractedId) ? extractedId : `§${extractedId}`;
        bufferHeading = cleanedHeading || firstLine.slice(0, 64);
        lastClauseId = bufferClauseId;
        lastHeading = bufferHeading;
      }

      if (bufferWords > 0 && bufferWords + pw > 260) {
        // Carry one short trailing line as context overlap when splitting long sections
        const overlap = buffer[buffer.length - 1];
        flush();
        if (overlap && countWords(overlap) <= 55) {
          buffer.push(overlap);
          bufferWords = countWords(overlap);
        }
      }

      buffer.push(para);
      bufferWords += pw;
    }

    flush();
  }

  // Handle ultra-short single-chunk documents cleanly
  if (chunks.length === 0 && pages.length > 0 && pages[0].text.trim().length > 0) {
    chunks.push({
      id: `${documentId}-chunk-1`,
      documentId,
      pageNumber: 1,
      clauseId: '§1',
      heading: 'Document Content',
      text: pages[0].text.trim(),
      tokenEstimate: Math.ceil(pages[0].text.length / 4),
    });
  }

  return chunks;
}

export async function processUploadedDocument(
  documentId: string,
  buffer: Buffer,
  fileName: string,
  mimeType: string,
  forceOcr = false
): Promise<ProcessedDocumentOutput> {
  const format = detectFileFormat(fileName, mimeType);
  let pages: DocumentPage[] = [];
  let extractionMethod: ExtractionMethod = 'plain-text';
  let usedOcr = false;

  if (format === 'TXT') {
    const raw = buffer.toString('utf-8');
    pages = paginateText(raw, 400, false);
    extractionMethod = 'plain-text';
  } else if (format === 'DOCX') {
    const result = await mammoth.extractRawText({ buffer });
    const raw = normalizeText(result.value ?? '');
    if (!raw) {
      throw new Error('Could not extract text from the uploaded DOCX file.');
    }
    pages = paginateText(raw, 400, false);
    extractionMethod = 'docx-xml';
  } else if (format === 'IMAGE') {
    const safeMime =
      mimeType === 'image/png' || mimeType === 'image/webp' || mimeType === 'image/jpeg'
        ? mimeType
        : 'image/jpeg';
    pages = await extractWithGeminiOcr(buffer, safeMime, 'image');
    extractionMethod = 'gemini-ocr-image';
    usedOcr = true;
  } else if (format === 'PDF') {
    if (!forceOcr) {
      try {
        const pdf = await getDocumentProxy(new Uint8Array(buffer));
        const { text: pageTexts } = await extractText(pdf, { mergePages: false });
        const list = Array.isArray(pageTexts) ? pageTexts : [String(pageTexts ?? '')];
        const parsedPages = list.map((t, idx) => {
          const cleaned = normalizeText(String(t ?? ''));
          return {
            pageNumber: idx + 1,
            text: cleaned,
            charCount: cleaned.length,
            usedOcr: false,
          };
        });
        const totalChars = parsedPages.reduce((sum, p) => sum + p.charCount, 0);
        const avgChars = parsedPages.length > 0 ? totalChars / parsedPages.length : 0;

        // If average page has sufficient embedded digital text, use digital extraction.
        // Otherwise treat it as scanned PDF and fall back to Gemini multimodal OCR.
        if (avgChars >= 90 && totalChars > 120) {
          pages = parsedPages.filter((p) => p.charCount > 0);
          extractionMethod = 'digital-pdf';
        } else {
          pages = await extractWithGeminiOcr(buffer, 'application/pdf', 'document');
          extractionMethod = 'gemini-ocr-pdf';
          usedOcr = true;
        }
      } catch {
        pages = await extractWithGeminiOcr(buffer, 'application/pdf', 'document');
        extractionMethod = 'gemini-ocr-pdf';
        usedOcr = true;
      }
    } else {
      pages = await extractWithGeminiOcr(buffer, 'application/pdf', 'document');
      extractionMethod = 'gemini-ocr-pdf';
      usedOcr = true;
    }
  }

  const wordCount = pages.reduce((sum, p) => sum + countWords(p.text), 0);
  if (wordCount === 0) {
    throw new Error('The uploaded file appears empty or contains no readable legal text.');
  }

  const chunks = chunkPagesClauseAware(documentId, pages);

  return {
    format,
    pages,
    chunks,
    wordCount,
    extractionMethod,
    usedOcr,
  };
}
