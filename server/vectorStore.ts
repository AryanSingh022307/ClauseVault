import type { CorpusStats, DocumentStatus, DocumentSummary, RetrievedChunkInfo } from '../src/types.ts';
import type { TextChunk } from './pdfProcessor.ts';

export interface StoredChunk extends TextChunk {
  embedding: number[];
}

class InMemoryVectorStore {
  private documents = new Map<string, DocumentSummary>();
  private chunks: StoredChunk[] = [];
  private embeddingDimensions: number | null = null;

  upsertDocument(doc: DocumentSummary): void {
    this.documents.set(doc.id, doc);
  }

  updateDocumentStatus(
    id: string,
    patch: Partial<Pick<DocumentSummary, 'status' | 'statusDetail' | 'pageCount' | 'chunkCount' | 'totalTokens' | 'errorMessage'>>
  ): void {
    const existing = this.documents.get(id);
    if (!existing) return;
    this.documents.set(id, { ...existing, ...patch });
  }

  addChunks(newChunks: StoredChunk[]): void {
    if (newChunks.length > 0 && newChunks[0].embedding.length > 0) {
      this.embeddingDimensions = newChunks[0].embedding.length;
    }
    this.chunks.push(...newChunks);
  }

  deleteDocument(id: string): boolean {
    const existed = this.documents.delete(id);
    this.chunks = this.chunks.filter((chunk) => chunk.docId !== id);
    if (this.chunks.length === 0) {
      this.embeddingDimensions = null;
    }
    return existed;
  }

  clearAll(): void {
    this.documents.clear();
    this.chunks = [];
    this.embeddingDimensions = null;
  }

  getDocuments(): DocumentSummary[] {
    return Array.from(this.documents.values()).sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );
  }

  getStats(): CorpusStats {
    const docs = Array.from(this.documents.values());
    const readyDocs = docs.filter((d) => d.status === 'ready');
    return {
      documentCount: docs.length,
      readyDocumentCount: readyDocs.length,
      totalPages: readyDocs.reduce((sum, d) => sum + d.pageCount, 0),
      totalChunks: this.chunks.length,
      totalTokens: readyDocs.reduce((sum, d) => sum + d.totalTokens, 0),
      embeddingDimensions: this.embeddingDimensions,
    };
  }

  hasDocumentByFilename(filename: string): boolean {
    for (const doc of this.documents.values()) {
      if (doc.filename === filename && doc.status === 'ready') {
        return true;
      }
    }
    return false;
  }

  searchTopK(queryEmbedding: number[], topK = 5, docIds?: string[]): RetrievedChunkInfo[] {
    const allowedSet = docIds && docIds.length > 0 ? new Set(docIds) : null;
    const candidates = allowedSet
      ? this.chunks.filter((c) => allowedSet.has(c.docId))
      : this.chunks;

    if (candidates.length === 0) {
      return [];
    }

    const scored = candidates.map((chunk) => ({
      chunkId: chunk.id,
      docId: chunk.docId,
      filename: chunk.filename,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      tokenCount: chunk.tokenCount,
      similarityScore: cosineSimilarity(queryEmbedding, chunk.embedding),
      text: chunk.text,
    }));

    scored.sort((a, b) => b.similarityScore - a.similarityScore);
    return scored.slice(0, topK);
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}

export const vectorStore = new InMemoryVectorStore();
export type { DocumentStatus };
