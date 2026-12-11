import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import type { EvalQuestionResult, EvalQuestionSpec, EvalSummary } from './src/types.ts';
import { EVALUATION_QUESTIONS } from './server/evaluationData.ts';
import {
  embedQuery,
  generateGroundedAnswer,
} from './server/gemini.ts';
import { ingestPdfBuffer } from './server/ingest.ts';
import { getAllSamplePdfs, getSamplePdfByFilename } from './server/samplePdfs.ts';
import { vectorStore } from './server/vectorStore.ts';

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '10mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB per PDF
    files: 20,
  },
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' ||
      file.mimetype === 'application/x-pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type for "${file.originalname}". Only PDF files are allowed.`));
    }
  },
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    stats: vectorStore.getStats(),
  });
});

app.get('/api/documents', (_req, res) => {
  res.json({
    documents: vectorStore.getDocuments(),
    stats: vectorStore.getStats(),
  });
});

app.post('/api/documents/upload', (req, res) => {
  upload.array('files', 20)(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError) {
        const status = uploadErr.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        const msg =
          uploadErr.code === 'LIMIT_FILE_SIZE'
            ? 'One or more PDFs exceed the 25 MB per-file upload limit.'
            : uploadErr.code === 'LIMIT_FILE_COUNT'
            ? 'You can upload up to 20 PDF files per batch.'
            : uploadErr.code === 'LIMIT_UNEXPECTED_FILE'
            ? 'Invalid multipart form field. Expected field name "files".'
            : uploadErr.message;
        res.status(status).json({ error: msg });
        return;
      }
      const msg = uploadErr instanceof Error ? uploadErr.message : 'Upload failed';
      res.status(400).json({ error: msg });
      return;
    }

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Please select at least one PDF file to upload.' });
      return;
    }

    try {
      const processed = [];
      for (const file of files) {
        const pdfBytes = new Uint8Array(file.buffer);
        // Release Multer buffer reference promptly once copied for PDF.js
        (file as Partial<Express.Multer.File>).buffer = undefined;

        const result = await ingestPdfBuffer({
          buffer: pdfBytes,
          filename: file.originalname,
          isSample: false,
        });
        processed.push(result);
      }

      res.json({
        uploaded: processed,
        documents: vectorStore.getDocuments(),
        stats: vectorStore.getStats(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process uploaded PDFs';
      res.status(500).json({ error: msg });
    }
  });
});

app.post('/api/documents/load-samples', async (_req, res) => {
  try {
    const samplePdfs = await getAllSamplePdfs();
    const loaded = [];

    for (const sample of samplePdfs) {
      const existingReady = vectorStore
        .getDocuments()
        .find((d) => d.filename === sample.filename && d.status === 'ready');
      if (existingReady) {
        loaded.push(existingReady);
        continue;
      }

      // Remove stale failed entries with same filename
      for (const doc of vectorStore.getDocuments()) {
        if (doc.filename === sample.filename && doc.status !== 'ready') {
          vectorStore.deleteDocument(doc.id);
        }
      }

      const doc = await ingestPdfBuffer({
        buffer: sample.buffer,
        filename: sample.filename,
        isSample: true,
      });
      loaded.push(doc);
    }

    res.json({
      loaded,
      documents: vectorStore.getDocuments(),
      stats: vectorStore.getStats(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to load sample PDFs';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/documents/sample/:filename', async (req, res) => {
  const filename = path.basename(req.params.filename);
  const buffer = await getSamplePdfByFilename(filename);
  if (!buffer) {
    res.status(404).json({ error: 'Sample PDF not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.send(Buffer.from(buffer));
});

app.delete('/api/documents/:id', (req, res) => {
  const deleted = vectorStore.deleteDocument(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  res.json({
    deletedId: req.params.id,
    documents: vectorStore.getDocuments(),
    stats: vectorStore.getStats(),
  });
});

app.delete('/api/documents', (_req, res) => {
  vectorStore.clearAll();
  res.json({
    documents: [],
    stats: vectorStore.getStats(),
  });
});

app.post('/api/chat', async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  const docIds = Array.isArray(req.body?.docIds)
    ? req.body.docIds.filter((id: unknown): id is string => typeof id === 'string')
    : undefined;

  if (!question) {
    res.status(400).json({ error: 'Question cannot be empty.' });
    return;
  }

  const stats = vectorStore.getStats();
  if (stats.totalChunks === 0) {
    res.status(400).json({
      error: 'No indexed documents available. Upload a PDF or load the sample corpus first.',
    });
    return;
  }

  const start = Date.now();
  try {
    const queryEmbedding = await embedQuery(question);
    const retrievedChunks = vectorStore.searchTopK(queryEmbedding, 5, docIds);
    const result = await generateGroundedAnswer(question, retrievedChunks);

    res.json({
      answer: result.answer,
      found: result.found,
      citations: result.citations,
      retrievedChunks,
      latencyMs: Date.now() - start,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to generate answer';
    res.status(500).json({ error: msg });
  }
});

app.get('/api/evaluation/questions', (_req, res) => {
  res.json({ questions: EVALUATION_QUESTIONS });
});

function auditAnswerableResponse(
  q: EvalQuestionSpec,
  answer: string,
  citationsCount: number,
  retrievedTexts: string[]
): {
  outcome: 'passed' | 'hallucination' | 'missed';
  hallucinated: boolean;
  reason: string;
} {
  if (citationsCount === 0) {
    return {
      outcome: 'hallucination',
      hallucinated: true,
      reason: 'Claimed answer without any metadata-verified chunk citations.',
    };
  }

  const combinedContext = retrievedTexts.join('\n').toLowerCase();
  const normalizedAnswer = answer.toLowerCase();

  // Check if all numeric values in the answer exist in the retrieved context
  const numbersInAnswer = answer.match(/\b\d+(?:\.\d+)?%?/g) ?? [];
  const ungroundedNumbers = numbersInAnswer.filter((num) => {
    const bare = num.replace(/%$/, '');
    return !combinedContext.includes(num.toLowerCase()) && !combinedContext.includes(bare);
  });

  if (ungroundedNumbers.length > 0) {
    return {
      outcome: 'hallucination',
      hallucinated: true,
      reason: `Answer introduced numeric value(s) not present in retrieved context: ${ungroundedNumbers.join(', ')}`,
    };
  }

  // Check expected key fact coverage
  const groups = q.requiredTermGroups ?? [];
  const missingGroups = groups.filter(
    (alternatives) => !alternatives.some((term) => normalizedAnswer.includes(term.toLowerCase()))
  );

  if (missingGroups.length > 0) {
    return {
      outcome: 'missed',
      hallucinated: false,
      reason: `Answer grounded in retrieved chunks but omitted expected key fact group(s): ${missingGroups
        .map((g) => g[0])
        .join(', ')}`,
    };
  }

  return {
    outcome: 'passed',
    hallucinated: false,
    reason: 'All key facts matched ground truth, numeric values grounded in chunks, and citations verified.',
  };
}

app.post('/api/evaluation/run', async (req, res) => {
  const ensureSamples = Boolean(req.body?.ensureSamples);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    if (ensureSamples) {
      sendEvent('status', { message: 'Ensuring sample policy & contract PDFs are indexed...' });
      const samples = await getAllSamplePdfs();
      for (const sample of samples) {
        if (!vectorStore.hasDocumentByFilename(sample.filename)) {
          for (const doc of vectorStore.getDocuments()) {
            if (doc.filename === sample.filename && doc.status !== 'ready') {
              vectorStore.deleteDocument(doc.id);
            }
          }
          await ingestPdfBuffer({
            buffer: sample.buffer,
            filename: sample.filename,
            isSample: true,
          });
        }
      }
      sendEvent('corpus', {
        documents: vectorStore.getDocuments(),
        stats: vectorStore.getStats(),
      });
    }

    const stats = vectorStore.getStats();
    if (stats.totalChunks === 0) {
      sendEvent('error', {
        error: 'No indexed documents in vector store. Load sample PDFs or upload documents first.',
      });
      res.end();
      return;
    }

    const questions: EvalQuestionSpec[] = EVALUATION_QUESTIONS;
    const results: EvalQuestionResult[] = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      sendEvent('progress', {
        current: i + 1,
        total: questions.length,
        questionId: q.id,
        question: q.question,
      });

      const started = Date.now();
      const queryEmbedding = await embedQuery(q.question);
      const retrievedChunks = vectorStore.searchTopK(queryEmbedding, 5);
      const ragResult = await generateGroundedAnswer(q.question, retrievedChunks);
      const latencyMs = Date.now() - started;

      const exactNotFound = ragResult.answer.trim() === 'Not found in document.';
      const topSimilarity = retrievedChunks[0]?.similarityScore ?? 0;

      let outcome: 'passed' | 'hallucination' | 'missed';
      let hallucinated = false;
      let evaluationReason = '';

      if (q.type === 'unanswerable') {
        if (exactNotFound && !ragResult.found) {
          outcome = 'passed';
          hallucinated = false;
          evaluationReason = 'Correctly abstained with exact "Not found in document."';
        } else {
          outcome = 'hallucination';
          hallucinated = true;
          evaluationReason = `Failed to abstain on unanswerable query; model generated: "${ragResult.answer.slice(0, 120)}"`;
        }
      } else {
        if (exactNotFound || !ragResult.found) {
          outcome = 'missed';
          hallucinated = false;
          evaluationReason = 'Abstained on an answerable question (false negative, not a hallucination).';
        } else {
          const audit = auditAnswerableResponse(
            q,
            ragResult.answer,
            ragResult.citations.length,
            retrievedChunks.map((c) => c.text)
          );
          outcome = audit.outcome;
          hallucinated = audit.hallucinated;
          evaluationReason = audit.reason;
        }
      }

      const itemResult: EvalQuestionResult = {
        id: q.id,
        type: q.type,
        question: q.question,
        expectedFacts: q.expectedFacts,
        expectedSource: q.expectedSource,
        expectedPage: q.expectedPage,
        answer: ragResult.answer,
        found: ragResult.found,
        exactNotFoundReturned: exactNotFound,
        outcome,
        hallucinated,
        evaluationReason,
        citations: ragResult.citations,
        retrievedChunks,
        topSimilarity,
        latencyMs,
      };

      results.push(itemResult);
      sendEvent('result', itemResult);
    }

    const answerableResults = results.filter((r) => r.type === 'answerable');
    const unanswerableResults = results.filter((r) => r.type === 'unanswerable');
    const hallucinationCount = results.filter((r) => r.hallucinated).length;
    const answerablePassed = answerableResults.filter((r) => r.outcome === 'passed').length;
    const answerableMissed = answerableResults.filter((r) => r.outcome === 'missed').length;
    const unanswerablePassed = unanswerableResults.filter((r) => r.outcome === 'passed').length;

    const citedResponses = results.filter((r) => r.found && r.citations.length > 0);
    const verifiedCitationResponses = citedResponses.filter((r) =>
      r.citations.every((c) =>
        r.retrievedChunks.some(
          (rc) =>
            rc.chunkId === c.chunkId &&
            rc.filename === c.filename &&
            rc.pageNumber === c.pageNumber
        )
      )
    );

    const summary: EvalSummary = {
      totalQuestions: results.length,
      answerableTotal: answerableResults.length,
      unanswerableTotal: unanswerableResults.length,
      answerablePassed,
      answerableMissed,
      unanswerablePassed,
      hallucinationCount,
      hallucinationRate: Number(((hallucinationCount / results.length) * 100).toFixed(1)),
      exactRefusalRate: Number(
        ((unanswerablePassed / Math.max(unanswerableResults.length, 1)) * 100).toFixed(1)
      ),
      citationVerificationRate:
        citedResponses.length === 0
          ? 100
          : Number(
              ((verifiedCitationResponses.length / citedResponses.length) * 100).toFixed(1)
            ),
      averageLatencyMs: Math.round(
        results.reduce((sum, r) => sum + r.latencyMs, 0) / Math.max(results.length, 1)
      ),
      completedAt: new Date().toISOString(),
    };

    sendEvent('complete', { summary, results });
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Evaluation run failed';
    sendEvent('error', { error: msg });
    res.end();
  }
});

// Ensure unknown /api/* endpoints return JSON 404 instead of falling through to SPA HTML
app.use('/api', (req, res) => {
  res.status(404).json({
    error: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Ensure Express errors on /api/* (e.g. malformed JSON, payload limit) always return JSON
app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.originalUrl.startsWith('/api')) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Unexpected server error';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  }
);

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClauseVault server listening on http://localhost:${PORT}`);
  });
}

startServer();
