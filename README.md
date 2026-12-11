# ClauseVault

Enterprise Policy & Contract Q&A Retrieval-Augmented Generation (RAG) workspace built with React, TypeScript, Node.js, Express, PDF.js, and the Gemini API.

## 1. Project Overview & Purpose

ClauseVault is a full-stack LegalTech document intelligence application for querying corporate contracts, Master Services Agreements (MSAs), and information security policies with strict source grounding.

Users can upload multiple PDF documents (or load the built-in sample contract and policy corpus), inspect page-wise indexing metrics, ask natural-language questions, and verify every answer against deterministic metadata citations (`filename`, original `pageNumber`, cosine similarity score, and verbatim supporting quotation). When retrieved evidence is insufficient to answer a question directly, the system enforces strict abstention by returning `"Not found in document."`.

## 2. Key Features

- **Multi-PDF Batch Upload & Sample Corpus**:
  - Drag-and-drop or file-picker PDF uploads (up to 20 files per batch, 25 MB per file) alongside a one-click sample pack (`Nexus_Cloud_MSA_2026.pdf` and `Meridian_InfoSec_Remote_Policy_2026.pdf` generated via `pdf-lib`).
  - Appends newly uploaded PDFs into the active vector store without overwriting existing documents, with safe client-side batching and structured non-JSON/HTML error handling.
- **Page-Wise PDF Extraction & Token Chunking**:
  - Extracts text page-by-page using `pdfjs-dist` while preserving the source filename and original PDF page number.
  - Segments page text into overlapping chunks of **500 tokens** with an **80-token overlap** using `gpt-tokenizer`.
- **Semantic Embeddings & In-Memory Vector Search**:
  - Embeds document chunks and user queries server-side with `gemini-embedding-2` (3072-dimensional vectors) via `@google/genai`.
  - Ranks candidate chunks in memory using cosine similarity (`searchTopK`, default top 5) with optional document-scope filtering.
- **Strictly Grounded Q&A & Metadata Citations**:
  - Generates structured JSON answers using `gemini-3.5-flash-lite` constrained strictly to the top 5 retrieved chunks.
  - Verifies returned quotes verbatim against actual chunk text and resolves all `filename` and `pageNumber` citations from stored chunk metadata—never model guesses.
  - Returns `"Not found in document."` whenever context evidence is insufficient or no verified chunk citation can be matched.
- **Enterprise SaaS Workspace UI**:
  - Collapsible dark navy (`#101828`) sidebar (`Overview`, `Documents`, `AI Assistant`, `Evaluation`, `Settings`), sticky top bar with `⌘K` document/question search, workspace activity notifications, and corpus KPIs.
  - Split **AI Assistant** workspace featuring numbered inline citation pills and a dedicated **Retrieved Sources & Evidence** inspector (`Citations` and `Top-5 Chunks` views).
- **Live 15-Question Hallucination Evaluation**:
  - Streams Server-Sent Events (SSE) results across **10 answerable** and **5 unanswerable** benchmark questions against the sample corpus.
  - Measures actual **Answer Correctness**, **Citation Accuracy**, **Abstention Accuracy**, **Hallucination Rate**, top-1 cosine similarity, and latency, with JSON export.

## 3. Tech Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`), Motion (`motion`) |
| **Backend** | Node.js (v22+), Express 4 (`express`), `tsx` (TypeScript runtime), `multer` (multipart PDF upload), `dotenv` |
| **PDF & Tokenization** | PDF.js (`pdfjs-dist`), `gpt-tokenizer`, `pdf-lib` (sample PDF generation) |
| **AI & Retrieval** | Google Gen AI SDK (`@google/genai`), `gemini-embedding-2` (embeddings), `gemini-3.5-flash-lite` (grounded generation), in-memory cosine similarity store |

## 4. RAG Architecture & Workflow

```text
  PDF Upload / Sample Pack
            │
            ▼
  server/pdfProcessor.ts (pdfjs-dist)
  • Extracts text page-wise preserving filename & pageNumber
  • Splits into 500-token chunks with 80-token overlap (gpt-tokenizer)
            │
            ▼
  server/gemini.ts (gemini-embedding-2)
  • Generates semantic embedding vector per chunk server-side
            │
            ▼
  server/vectorStore.ts (In-Memory Vector Store)
  • Stores chunk text, embeddings, docId, filename & pageNumber
            │
            ▼
  User Question ──► POST /api/chat ──► embedQuery() ──► Top-5 Cosine Search
                                                              │
                                                              ▼
                                            generateGroundedAnswer()
                                            (gemini-3.5-flash-lite, JSON schema)
                                                              │
                        ┌─────────────────────────────────────┴─────────────────────────────────────┐
                        ▼                                                                           ▼
          Evidence Verified                                                       Insufficient Evidence
   • Verbatim quote check in chunks                                        • Returns exact "Not found in document."
   • Citations built from chunk metadata                                   • Zero citations attached
```

### API Endpoints (`server.ts`)

- `GET /api/health` — Server status, `GEMINI_API_KEY` availability check, and corpus stats.
- `GET /api/documents` — List indexed documents and vector store statistics.
- `POST /api/documents/upload` — Multipart PDF batch upload (`files` field, max 20 files, 25 MB/file).
- `POST /api/documents/load-samples` — Generates and indexes the two built-in sample PDFs.
- `GET /api/documents/sample/:filename` — Serves a sample PDF inline (`application/pdf`).
- `DELETE /api/documents/:id` & `DELETE /api/documents` — Deletes one document or clears the in-memory store.
- `POST /api/chat` — Runs query embedding, top-5 cosine retrieval (optionally scoped by `docIds`), grounded generation, and citation verification.
- `GET /api/evaluation/questions` — Returns the 15 benchmark evaluation questions.
- `POST /api/evaluation/run` — Executes the live 15-question audit over SSE (`text/event-stream`).

## 5. Project Folder Structure

```text
.
├── .env.example                 # Environment variable template
├── .gitignore
├── index.html                   # Vite HTML entry point
├── metadata.json                # Application metadata & server-side Gemini capability
├── package.json                 # Dependencies and npm scripts
├── server.ts                    # Express API server + Vite dev / dist static middleware
├── tsconfig.json                # TypeScript configuration
├── vite.config.ts               # Vite + React + Tailwind CSS configuration
├── server/
│   ├── evaluationData.ts        # 10 answerable & 5 unanswerable benchmark questions
│   ├── gemini.ts                # @google/genai client, embeddings, grounded JSON generation & quote matching
│   ├── ingest.ts                # PDF ingestion pipeline (extract -> chunk -> embed -> store)
│   ├── pdfProcessor.ts          # PDF.js page-wise extraction & 500-token/80-overlap chunking
│   ├── samplePdfs.ts            # Sample MSA & InfoSec Policy PDF generator (pdf-lib)
│   └── vectorStore.ts           # In-memory vector storage and cosine similarity search
└── src/
    ├── App.tsx                  # Root state, navigation views, upload batching & API calls
    ├── index.css                # Tailwind CSS v4 import and theme styling
    ├── main.tsx                 # React entry point
    ├── types.ts                 # Shared TypeScript interfaces for docs, chat, citations & evals
    ├── utils/
    │   └── api.ts               # Safe JSON/HTML response parser for fetch calls
    └── components/
        ├── ChatWorkspace.tsx    # Split Q&A chat workspace & Retrieved Sources panel
        ├── CitationCard.tsx     # Expandable source citation card with verbatim quote & chunk view
        ├── DashboardView.tsx    # Overview KPIs, document activity table, distribution chart & activity feed
        ├── DocumentsView.tsx    # Drag-and-drop upload dropzone, search/filters & multi-select table
        ├── EvaluationPanel.tsx  # 15-question live evaluation runner, donut/bar charts & audit table
        ├── SettingsView.tsx     # Pipeline configuration summary & vector store maintenance
        ├── SidebarNav.tsx       # Collapsible dark-navy navigation sidebar
        └── TopBar.tsx           # Breadcrumbs, ⌘K search, activity notifications & upload trigger
```

## 6. Installation & Local Setup

### Prerequisites

- **Node.js** `v20+` (tested on `v22.23.5`)
- **npm**
- A valid **Gemini API Key**

### Install Dependencies

```bash
npm install
```

## 7. Environment Variable Setup

Copy `.env.example` to `.env` in the project root and populate your credentials:

```bash
cp .env.example .env
```

Reference variables defined in `.env.example`:

```dotenv
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

> **Note:** All Gemini API calls run exclusively server-side in `server/gemini.ts` using `process.env.GEMINI_API_KEY`. Never expose your API key in client-side `VITE_*` variables.

## 8. Running Frontend & Backend

ClauseVault runs a unified Express server (`server.ts`) on **port `3000`** that serves all `/api/*` backend routes and mounts the React frontend via Vite middleware in development (or `dist/` static assets in production).

### Development Mode

Starts both the backend Express API and the Vite-powered React frontend in a single process:

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### Production Build & Start

1. Build the frontend bundle into `dist/`:

   ```bash
   npm run build
   ```

2. Run TypeScript type-checking (`tsc --noEmit`):

   ```bash
   npm run lint
   ```

3. Start the production server (`NODE_ENV=production` serves `dist/` alongside `/api/*`):

   ```bash
   NODE_ENV=production npm start
   ```

## 9. Screenshots

> Add captured screenshots from the running workspace under `docs/screenshots/` and update the paths below.

| View | Description | Preview |
| --- | --- | --- |
| **Overview Dashboard** | Corpus KPIs, document activity table, document-type distribution chart, and recent activity feed | `![ClauseVault Overview Dashboard](docs/screenshots/overview.png)` |
| **Documents Library** | Drag-and-drop multi-PDF uploader, indexing status, search/status filters, and multi-select actions | `![ClauseVault Documents Library](docs/screenshots/documents.png)` |
| **AI Assistant & Citations** | Split chat workspace with numbered citations, verbatim quotes, and Top-5 cosine chunk inspector | `![ClauseVault AI Assistant](docs/screenshots/assistant.png)` |
| **15-Question Evaluation** | Live SSE benchmark measuring answer correctness, citation accuracy, abstention, and hallucination rate | `![ClauseVault Evaluation Analytics](docs/screenshots/evaluation.png)` |

## 10. Future Improvements

- **Persistent Vector & Document Storage**: Replace the volatile in-memory `InMemoryVectorStore` with a persistent database or vector index so uploaded PDFs and embeddings survive server restarts.
- **OCR Support for Scanned PDFs**: Add optical character recognition fallback for image-only PDFs that currently contain no extractable text layer.
- **Original PDF Viewer & Clause Highlighting**: Enable inline PDF page preview and bounding-box highlighting for user-uploaded PDFs (currently only sample PDFs have an inline `/api/documents/sample/:filename` preview link).
- **Streaming Answers & Multi-Turn Memory**: Stream grounded answer tokens in `/api/chat` and support conversation-aware query rewriting across follow-up questions.
- **Custom Evaluation Benchmarks**: Allow teams to upload or define custom domain-specific Q&A evaluation sets beyond the built-in 15-question MSA/InfoSec suite.
