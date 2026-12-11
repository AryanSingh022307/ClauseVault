import { randomUUID } from 'node:crypto';
import type { DocumentSummary } from '../src/types.ts';
import { embedTexts } from './gemini.ts';
import { chunkPages, extractPagesFromPdf } from './pdfProcessor.ts';
import { vectorStore, type StoredChunk } from './vectorStore.ts';

export async function ingestPdfBuffer(params: {
  buffer: Uint8Array;
  filename: string;
  isSample?: boolean;
}): Promise<DocumentSummary> {
  const docId = randomUUID();
  const initialDoc: DocumentSummary = {
    id: docId,
    filename: params.filename,
    pageCount: 0,
    chunkCount: 0,
    totalTokens: 0,
    status: 'indexing',
    statusDetail: 'Extracting text page-wise via PDF.js...',
    uploadedAt: new Date().toISOString(),
    isSample: params.isSample ?? false,
  };

  vectorStore.upsertDocument(initialDoc);

  try {
    const pages = await extractPagesFromPdf(params.buffer, params.filename);
    if (pages.length === 0) {
      throw new Error('PDF contains no readable pages.');
    }

    vectorStore.updateDocumentStatus(docId, {
      pageCount: pages.length,
      statusDetail: `Chunking ${pages.length} pages (500 tokens, 80-token overlap)...`,
    });

    const textChunks = chunkPages(pages, docId, params.filename);
    if (textChunks.length === 0) {
      throw new Error(
        'No extractable text found in PDF. Scanned image-only PDFs without embedded text are not supported.'
      );
    }

    const totalTokens = textChunks.reduce((sum, c) => sum + c.tokenCount, 0);

    vectorStore.updateDocumentStatus(docId, {
      chunkCount: textChunks.length,
      totalTokens,
      statusDetail: `Generating embeddings for ${textChunks.length} chunks via Gemini Embedding API...`,
    });

    const embeddings = await embedTexts(textChunks.map((c) => c.text));

    const storedChunks: StoredChunk[] = textChunks.map((chunk, idx) => ({
      ...chunk,
      embedding: embeddings[idx],
    }));

    vectorStore.addChunks(storedChunks);
    vectorStore.updateDocumentStatus(docId, {
      status: 'ready',
      pageCount: pages.length,
      chunkCount: storedChunks.length,
      totalTokens,
      statusDetail: `Indexed ${pages.length} pages · ${storedChunks.length} chunks`,
    });

    const finalDoc = vectorStore.getDocuments().find((d) => d.id === docId);
    if (!finalDoc) {
      throw new Error('Document removed during indexing.');
    }
    return finalDoc;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process PDF';
    vectorStore.updateDocumentStatus(docId, {
      status: 'error',
      statusDetail: 'Indexing failed',
      errorMessage: message,
    });
    const failedDoc = vectorStore.getDocuments().find((d) => d.id === docId);
    if (!failedDoc) {
      throw err;
    }
    return failedDoc;
  }
}
