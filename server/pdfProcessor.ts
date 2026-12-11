import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { encode, decode } from 'gpt-tokenizer';

const PDFJS_ROOT = path.resolve(process.cwd(), 'node_modules', 'pdfjs-dist');
const STANDARD_FONT_DATA_URL = pathToFileURL(
  path.join(PDFJS_ROOT, 'standard_fonts') + path.sep
).href;
const CMAP_URL = pathToFileURL(path.join(PDFJS_ROOT, 'cmaps') + path.sep).href;
const WASM_URL = pathToFileURL(path.join(PDFJS_ROOT, 'wasm') + path.sep).href;

export interface ExtractedPage {
  filename: string;
  pageNumber: number;
  text: string;
}

export interface TextChunk {
  id: string;
  docId: string;
  filename: string;
  pageNumber: number;
  chunkIndex: number;
  tokenCount: number;
  text: string;
}

const CHUNK_TOKENS = 500;
const OVERLAP_TOKENS = 80;
const STRIDE_TOKENS = CHUNK_TOKENS - OVERLAP_TOKENS;

interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
}

export async function extractPagesFromPdf(
  buffer: Uint8Array,
  filename: string
): Promise<ExtractedPage[]> {
  const loadingTask = pdfjsLib.getDocument({
    data: buffer,
    verbosity: 0,
    useSystemFonts: true,
    disableFontFace: true,
    standardFontDataUrl: STANDARD_FONT_DATA_URL,
    cMapUrl: CMAP_URL,
    cMapPacked: true,
    wasmUrl: WASM_URL,
  });

  try {
    const pdf = await loadingTask.promise;
    const pages: ExtractedPage[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const items = textContent.items as PdfTextItem[];

      const lines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of items) {
        const str = item.str ?? '';
        const y = Array.isArray(item.transform) ? item.transform[5] : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
          if (currentLine.trim().length > 0) {
            lines.push(currentLine.trim());
          }
          currentLine = str;
        } else {
          if (currentLine.length > 0 && str.length > 0 && !currentLine.endsWith(' ') && !str.startsWith(' ')) {
            currentLine += ' ';
          }
          currentLine += str;
        }

        if (item.hasEOL) {
          if (currentLine.trim().length > 0) {
            lines.push(currentLine.trim());
          }
          currentLine = '';
          lastY = null;
        } else if (y !== null) {
          lastY = y;
        }
      }

      if (currentLine.trim().length > 0) {
        lines.push(currentLine.trim());
      }

      const pageText = lines
        .join('\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      pages.push({
        filename,
        pageNumber,
        text: pageText,
      });
    }

    return pages;
  } finally {
    await loadingTask.destroy().catch(() => {});
  }
}

export function chunkPages(
  pages: ExtractedPage[],
  docId: string,
  filename: string
): TextChunk[] {
  const chunks: TextChunk[] = [];
  let globalChunkIndex = 0;

  for (const page of pages) {
    if (!page.text || page.text.trim().length === 0) {
      continue;
    }

    const tokens = encode(page.text);
    if (tokens.length === 0) {
      continue;
    }

    if (tokens.length <= CHUNK_TOKENS) {
      chunks.push({
        id: `${docId}::p${page.pageNumber}::c${globalChunkIndex}`,
        docId,
        filename,
        pageNumber: page.pageNumber,
        chunkIndex: globalChunkIndex,
        tokenCount: tokens.length,
        text: page.text,
      });
      globalChunkIndex++;
      continue;
    }

    for (let start = 0; start < tokens.length; start += STRIDE_TOKENS) {
      const end = Math.min(start + CHUNK_TOKENS, tokens.length);
      const slice = tokens.slice(start, end);
      const decodedText = decode(slice).trim();

      if (decodedText.length > 0) {
        chunks.push({
          id: `${docId}::p${page.pageNumber}::c${globalChunkIndex}`,
          docId,
          filename,
          pageNumber: page.pageNumber,
          chunkIndex: globalChunkIndex,
          tokenCount: slice.length,
          text: decodedText,
        });
        globalChunkIndex++;
      }

      if (end >= tokens.length) {
        break;
      }
    }
  }

  return chunks;
}
