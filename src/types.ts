export type DocumentStatus = 'indexing' | 'ready' | 'error';

export interface DocumentSummary {
  id: string;
  filename: string;
  pageCount: number;
  chunkCount: number;
  totalTokens: number;
  status: DocumentStatus;
  statusDetail: string;
  errorMessage?: string;
  uploadedAt: string;
  isSample?: boolean;
}

export interface CorpusStats {
  documentCount: number;
  readyDocumentCount: number;
  totalPages: number;
  totalChunks: number;
  totalTokens: number;
  embeddingDimensions: number | null;
}

export interface RetrievedChunkInfo {
  chunkId: string;
  docId: string;
  filename: string;
  pageNumber: number;
  chunkIndex: number;
  tokenCount: number;
  similarityScore: number;
  text: string;
}

export interface VerifiedCitation {
  citationId: string;
  chunkId: string;
  filename: string;
  pageNumber: number;
  similarityScore: number;
  exactQuote: string;
  chunkText: string;
}

export interface ChatResponse {
  answer: string;
  found: boolean;
  citations: VerifiedCitation[];
  retrievedChunks: RetrievedChunkInfo[];
  latencyMs: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  found?: boolean;
  citations?: VerifiedCitation[];
  retrievedChunks?: RetrievedChunkInfo[];
  latencyMs?: number;
  error?: string;
  timestamp: string;
}

export interface EvalQuestionSpec {
  id: number;
  type: 'answerable' | 'unanswerable';
  question: string;
  expectedFacts: string;
  expectedSource?: string;
  expectedPage?: number;
  requiredTermGroups?: string[][];
}

export type EvalOutcome = 'passed' | 'hallucination' | 'missed';

export interface EvalQuestionResult {
  id: number;
  type: 'answerable' | 'unanswerable';
  question: string;
  expectedFacts: string;
  expectedSource?: string;
  expectedPage?: number;
  answer: string;
  found: boolean;
  exactNotFoundReturned: boolean;
  outcome: EvalOutcome;
  hallucinated: boolean;
  evaluationReason: string;
  citations: VerifiedCitation[];
  retrievedChunks: RetrievedChunkInfo[];
  topSimilarity: number;
  latencyMs: number;
}

export interface EvalSummary {
  totalQuestions: number;
  answerableTotal: number;
  unanswerableTotal: number;
  answerablePassed: number;
  answerableMissed: number;
  unanswerablePassed: number;
  hallucinationCount: number;
  hallucinationRate: number;
  exactRefusalRate: number;
  citationVerificationRate: number;
  averageLatencyMs: number;
  completedAt: string;
}

export interface WorkspaceActivity {
  id: string;
  type: 'upload' | 'sample' | 'delete' | 'chat' | 'evaluation' | 'error';
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
}

