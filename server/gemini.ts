import { GoogleGenAI, Type } from '@google/genai';
import type { RetrievedChunkInfo, VerifiedCitation } from '../src/types.ts';

const EMBEDDING_MODEL = 'gemini-embedding-2';
const GENERATION_MODEL = 'gemini-3.5-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(error: unknown): Error {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    if (raw.includes('PerDay') || raw.includes('GenerateRequestsPerDay')) {
      return new Error(
        `Gemini API daily free-tier request quota reached for ${GENERATION_MODEL}. You can select a billing-enabled API key in the Settings > Secrets panel to continue.`
      );
    }
    return new Error(
      'Gemini API rate limit reached (429). Please wait a moment and try again, or upgrade your API key in Settings > Secrets.'
    );
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return new Error(
      'Gemini API key error (400/403). Please verify your API key in the Settings > Secrets panel.'
    );
  }
  return error instanceof Error ? error : new Error(raw);
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isDailyQuota = msg.includes('PerDay') || msg.includes('GenerateRequestsPerDay');
      const isRetryable =
        !isDailyQuota &&
        (msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('ECONNRESET'));
      if (!isRetryable || attempt === maxAttempts) {
        throw formatGeminiError(error);
      }
      const delayMs = Math.min(1000 * Math.pow(2, attempt - 1), 6000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw formatGeminiError(lastError);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const ai = getAiClient();
  const concurrency = 5;
  const allEmbeddings: number[][] = new Array(texts.length);

  for (let i = 0; i < texts.length; i += concurrency) {
    const slice = texts.slice(i, i + concurrency);
    const batchVectors = await Promise.all(
      slice.map(async (text) => {
        const result = await withRetry(() =>
          ai.models.embedContent({
            model: EMBEDDING_MODEL,
            contents: text,
          })
        );
        const vec = result.embeddings?.[0]?.values;
        if (!vec || vec.length === 0) {
          throw new Error('Received empty embedding vector from Gemini Embedding API.');
        }
        return vec;
      })
    );

    for (let j = 0; j < batchVectors.length; j++) {
      allEmbeddings[i + j] = batchVectors[j];
    }
  }

  return allEmbeddings;
}

export async function embedQuery(query: string): Promise<number[]> {
  const [embedding] = await embedTexts([query]);
  return embedding;
}

interface RawRagModelOutput {
  found: boolean;
  answer: string;
  supportingQuotes: Array<{
    chunkId: string;
    exactQuote: string;
  }>;
}

function findVerbatimQuoteInChunk(candidateQuote: string, chunkText: string): string | null {
  const trimmed = candidateQuote.trim();
  if (!trimmed) return null;

  // 1. Direct exact substring match
  if (chunkText.includes(trimmed)) {
    return trimmed;
  }

  // 2. Whitespace-normalized match that recovers exact substring from chunkText
  const normalizedChunk = chunkText.replace(/\s+/g, ' ');
  const normalizedQuote = trimmed.replace(/\s+/g, ' ');
  const idx = normalizedChunk.toLowerCase().indexOf(normalizedQuote.toLowerCase());
  if (idx !== -1) {
    return normalizedChunk.slice(idx, idx + normalizedQuote.length);
  }

  // 3. Sentence-level overlap fallback from actual chunk text (never fabricated)
  const quoteWords = normalizedQuote
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3);
  if (quoteWords.length === 0) return null;

  const sentences = chunkText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  let bestSentence: string | null = null;
  let bestScore = 0;
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    let hits = 0;
    for (const word of quoteWords) {
      if (lower.includes(word)) hits++;
    }
    const overlap = hits / quoteWords.length;
    if (overlap > bestScore) {
      bestScore = overlap;
      bestSentence = sentence;
    }
  }

  if (bestSentence && bestScore >= 0.55) {
    return bestSentence;
  }

  return null;
}

export async function generateGroundedAnswer(
  question: string,
  retrievedChunks: RetrievedChunkInfo[]
): Promise<{
  answer: string;
  found: boolean;
  citations: VerifiedCitation[];
}> {
  if (retrievedChunks.length === 0) {
    return {
      answer: 'Not found in document.',
      found: false,
      citations: [],
    };
  }

  const ai = getAiClient();
  const chunkMap = new Map<string, RetrievedChunkInfo>();
  const contextBlocks = retrievedChunks.map((chunk, idx) => {
    chunkMap.set(chunk.chunkId, chunk);
    return [
      `--- CHUNK ${idx + 1} ---`,
      `CHUNK_ID: ${chunk.chunkId}`,
      `FILENAME: ${chunk.filename}`,
      `PAGE_NUMBER: ${chunk.pageNumber}`,
      `CONTENT:`,
      chunk.text,
    ].join('\n');
  });

  const systemInstruction = [
    'You are a strict legal and policy document Q&A assistant.',
    'You MUST answer ONLY using explicit facts stated in the provided CONTEXT CHUNKS.',
    'Do NOT use outside knowledge, assumptions, inferences, or extrapolate beyond what is written.',
    'If the retrieved context chunks do not contain clear, sufficient evidence to answer the question directly, you MUST set found=false, answer="Not found in document.", and supportingQuotes=[].',
    'Never guess numbers, dates, names, dollar amounts, or policy rules that are not explicitly written in the context.',
    'When found=true, every factual claim in your answer must be backed by an entry in supportingQuotes.',
    'Each supportingQuotes entry must specify the exact CHUNK_ID from the context and copy a verbatim substring (exactQuote) character-for-character from that chunk.',
    'Keep answers concise, precise, and strictly factual.',
  ].join(' ');

  const prompt = [
    'CONTEXT CHUNKS:',
    contextBlocks.join('\n\n'),
    '',
    `QUESTION: ${question}`,
  ].join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: GENERATION_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            found: {
              type: Type.BOOLEAN,
              description:
                'True only if the provided context chunks explicitly contain sufficient evidence to answer the question. False otherwise.',
            },
            answer: {
              type: Type.STRING,
              description:
                'Concise factual answer derived strictly from the context chunks, or exact string "Not found in document." if found is false.',
            },
            supportingQuotes: {
              type: Type.ARRAY,
              description: 'Verbatim quotations copied from the cited CHUNK_IDs supporting the answer.',
              items: {
                type: Type.OBJECT,
                properties: {
                  chunkId: {
                    type: Type.STRING,
                    description: 'Exact CHUNK_ID from the provided context.',
                  },
                  exactQuote: {
                    type: Type.STRING,
                    description: 'Exact verbatim substring copied from that chunk.',
                  },
                },
                required: ['chunkId', 'exactQuote'],
              },
            },
          },
          required: ['found', 'answer', 'supportingQuotes'],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  let parsed: RawRagModelOutput;
  try {
    parsed = JSON.parse(rawText) as RawRagModelOutput;
  } catch {
    return {
      answer: 'Not found in document.',
      found: false,
      citations: [],
    };
  }

  const normalizedAnswer = (parsed.answer ?? '').trim();
  const saysNotFound =
    !parsed.found ||
    normalizedAnswer.length === 0 ||
    normalizedAnswer.toLowerCase() === 'not found in document.' ||
    normalizedAnswer.toLowerCase() === 'not found in document';

  if (saysNotFound) {
    return {
      answer: 'Not found in document.',
      found: false,
      citations: [],
    };
  }

  // Build citations strictly from retrieved chunk metadata (NEVER LLM guesses)
  const citations: VerifiedCitation[] = [];
  const seenKeys = new Set<string>();

  for (const item of parsed.supportingQuotes ?? []) {
    const retrieved = chunkMap.get(item.chunkId);
    if (!retrieved) continue;

    const verifiedQuote = findVerbatimQuoteInChunk(item.exactQuote, retrieved.text);
    if (!verifiedQuote) continue;

    const dedupeKey = `${retrieved.chunkId}::${verifiedQuote}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    citations.push({
      citationId: `cit-${citations.length + 1}`,
      chunkId: retrieved.chunkId,
      filename: retrieved.filename,
      pageNumber: retrieved.pageNumber,
      similarityScore: retrieved.similarityScore,
      exactQuote: verifiedQuote,
      chunkText: retrieved.text,
    });
  }

  // Enforce strict citation grounding: if model claimed found=true without any valid retrieved chunk citation, reject as ungrounded
  if (citations.length === 0) {
    return {
      answer: 'Not found in document.',
      found: false,
      citations: [],
    };
  }

  return {
    answer: normalizedAnswer,
    found: true,
    citations,
  };
}
