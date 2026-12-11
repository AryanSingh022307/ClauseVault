import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Database,
  FolderOpen,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { CorpusStats } from '../types';
import { parseApiJson } from '../utils/api';

interface SettingsViewProps {
  stats: CorpusStats;
  messageCount: number;
  isLoadingSamples: boolean;
  onLoadSamples: () => void;
  onClearAllDocs: () => void;
  onClearChat: () => void;
}

interface HealthState {
  ok: boolean;
  hasApiKey: boolean;
}

export function SettingsView({
  stats,
  messageCount,
  isLoadingSamples,
  onLoadSamples,
  onClearAllDocs,
  onClearChat,
}: SettingsViewProps) {
  const [health, setHealth] = useState<HealthState | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) =>
        parseApiJson<{ ok?: boolean; hasApiKey?: boolean }>(res, 'Health check failed')
      )
      .then((data) => setHealth({ ok: Boolean(data.ok), hasApiKey: Boolean(data.hasApiKey) }))
      .catch(() => setHealth({ ok: false, hasApiKey: false }));
  }, []);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Workspace &amp; RAG Pipeline Settings
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Active retrieval configuration, grounding policies, and in-memory vector store management.
          </p>
        </div>

        {/* Pipeline Configuration */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] divide-y divide-slate-100">
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Gemini Models &amp; Server Runtime
                </div>
                <div className="text-xs text-slate-500">
                  All API calls execute server-side via configured environment secrets
                </div>
              </div>
            </div>
            <div className="text-xs font-medium">
              {health?.ok && health.hasApiKey ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Connected</span>
                </span>
              ) : health === null ? (
                <span className="text-slate-400">Checking...</span>
              ) : (
                <span className="text-amber-700">Server check pending</span>
              )}
            </div>
          </div>

          <div className="px-5 py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Embedding Model</span>
              <span className="font-mono font-medium text-slate-900">gemini-embedding-2</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Generation Model</span>
              <span className="font-mono font-medium text-slate-900">gemini-3.5-flash-lite</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Chunk Window / Overlap</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                500 tokens / 80 overlap
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Vector Search Top-K</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                Top 5 Cosine Similarity
              </span>
            </div>
          </div>
        </div>

        {/* Grounding & Citation Guarantees */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Grounding &amp; Citation Rules
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="border border-slate-200/80 rounded-lg p-3.5 bg-slate-50/70 space-y-1">
              <div className="font-semibold text-slate-900">Strict Abstention Policy</div>
              <p className="leading-relaxed">
                Queries lacking explicit evidence in top-5 retrieved chunks return exact <span className="font-mono text-slate-900">Not found in document.</span>
              </p>
            </div>
            <div className="border border-slate-200/80 rounded-lg p-3.5 bg-slate-50/70 space-y-1">
              <div className="font-semibold text-slate-900">Deterministic Metadata Citations</div>
              <p className="leading-relaxed">
                Filenames and original PDF page numbers are resolved strictly from stored vector chunk metadata, verified against verbatim quotes.
              </p>
            </div>
          </div>
        </div>

        {/* Vector Store & Session Maintenance */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-indigo-600" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  In-Memory Vector Store &amp; Session Data
                </h2>
                <p className="text-xs text-slate-500 font-mono tabular-nums">
                  {stats.readyDocumentCount} ready docs · {stats.totalPages} pages · {stats.totalChunks} chunks · {messageCount} chat messages
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLoadSamples}
              disabled={isLoadingSamples}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoadingSamples ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5" />
              )}
              <span>Load Sample Policy &amp; Contract Pack</span>
            </button>

            <button
              type="button"
              onClick={onClearChat}
              disabled={messageCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-45"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Chat History</span>
            </button>

            <button
              type="button"
              onClick={onClearAllDocs}
              disabled={stats.documentCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white hover:bg-red-50 border border-red-200 rounded-lg transition-colors cursor-pointer disabled:opacity-45"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Vector Store</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
