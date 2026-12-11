import {
  AlertCircle,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  Database,
  FileStack,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  MessageSquareText,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CorpusStats, DocumentSummary, WorkspaceActivity } from '../types';
import type { NavView } from './SidebarNav';

interface DashboardViewProps {
  documents: DocumentSummary[];
  stats: CorpusStats;
  activities: WorkspaceActivity[];
  isUploading: boolean;
  isLoadingSamples: boolean;
  onNavigate: (view: NavView) => void;
  onLoadSamples: () => void;
  onTriggerUpload: () => void;
  onDeleteDoc: (docId: string) => void;
}

function classifyDocumentCategory(filename: string): 'Contracts & Agreements' | 'Policies & Compliance' | 'Other PDFs' {
  const lower = filename.toLowerCase();
  if (
    lower.includes('msa') ||
    lower.includes('contract') ||
    lower.includes('agreement') ||
    lower.includes('nda') ||
    lower.includes('sow') ||
    lower.includes('addendum')
  ) {
    return 'Contracts & Agreements';
  }
  if (
    lower.includes('policy') ||
    lower.includes('sec') ||
    lower.includes('compliance') ||
    lower.includes('handbook') ||
    lower.includes('governance')
  ) {
    return 'Policies & Compliance';
  }
  return 'Other PDFs';
}

export function DashboardView({
  documents,
  stats,
  activities,
  isUploading,
  isLoadingSamples,
  onNavigate,
  onLoadSamples,
  onTriggerUpload,
  onDeleteDoc,
}: DashboardViewProps) {
  const avgPagesPerDoc =
    stats.readyDocumentCount > 0
      ? (stats.totalPages / stats.readyDocumentCount).toFixed(1)
      : '0';

  const categories = [
    {
      name: 'Contracts & Agreements' as const,
      color: '#4F46E5',
      bgClass: 'bg-indigo-600',
    },
    {
      name: 'Policies & Compliance' as const,
      color: '#7C3AED',
      bgClass: 'bg-violet-600',
    },
    {
      name: 'Other PDFs' as const,
      color: '#0EA5E9',
      bgClass: 'bg-sky-500',
    },
  ];

  const categoryCounts = categories.map((cat) => {
    const matched = documents.filter((d) => classifyDocumentCategory(d.filename) === cat.name);
    return {
      ...cat,
      docCount: matched.length,
      chunkCount: matched.reduce((sum, d) => sum + d.chunkCount, 0),
    };
  });

  const totalDocsForChart = documents.length;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Welcome Banner with Subtle Navy-Indigo Gradient Accent */}
        <div className="rounded-xl bg-gradient-to-r from-[#101828] via-[#1E1B4B] to-[#312E81] text-white p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-medium text-indigo-200">
              ClauseVault Workspace
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Policy &amp; Contract Intelligence
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Page-wise PDF indexing, 500-token overlapping semantic vectors, and strict citation-grounded legal Q&amp;A.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onLoadSamples}
              disabled={isLoadingSamples || isUploading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-100 bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isLoadingSamples ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5" />
              )}
              <span>{isLoadingSamples ? 'Indexing Sample Pack...' : 'Load Sample Pack'}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerUpload}
              disabled={isUploading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{isUploading ? 'Uploading...' : 'Upload PDFs'}</span>
            </button>
          </div>
        </div>

        {/* 4 Compact KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Indexed Documents</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {stats.readyDocumentCount}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                {stats.documentCount} uploaded · {stats.readyDocumentCount} ready
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <FileStack className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Extracted Pages</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {stats.totalPages}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                Avg {avgPagesPerDoc} pages / doc
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Vector Chunks</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {stats.totalChunks}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                500 tokens · 80 overlap
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Indexed Tokens</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {stats.totalTokens.toLocaleString()}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                {stats.embeddingDimensions
                  ? `${stats.embeddingDimensions}-dim embeddings`
                  : 'In-memory cosine store'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Middle Row: Document Activity Table + Right Analytics Stack */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
          {/* Document Activity Table */}
          <div className="xl:col-span-2 bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Document Activity
                </h2>
                <p className="text-[11px] text-slate-500">
                  Indexed PDFs, page counts, chunk segmentation, and readiness status
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('documents')}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open library</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {documents.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <div className="text-sm font-semibold text-slate-900">
                    No PDFs uploaded yet
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Upload contracts or security policies to extract text page-wise and build your searchable semantic index.
                  </p>
                </div>
                <div className="pt-1 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onTriggerUpload}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload PDFs</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLoadSamples}
                    disabled={isLoadingSamples}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Load Sample Pack</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-4">Filename</th>
                      <th className="py-2.5 px-3 text-right">Pages</th>
                      <th className="py-2.5 px-3 text-right">Chunks</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-4 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/90 transition-colors">
                        <td className="py-2.5 px-4 max-w-[240px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span className="font-medium text-slate-900 truncate" title={doc.filename}>
                              {doc.filename}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 tabular-nums">
                          {doc.pageCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 tabular-nums">
                          {doc.chunkCount}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {doc.status === 'ready' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Ready</span>
                            </span>
                          ) : doc.status === 'indexing' ? (
                            <span className="inline-flex items-center gap-1 text-indigo-700 font-medium">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Indexing</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Error</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                          {new Date(doc.uploadedAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          {new Date(doc.uploadedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteDoc(doc.id)}
                            title="Remove document"
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right Column: Document-Type Distribution + Recent Activity */}
          <div className="space-y-5">
            {/* Document-Type Distribution Chart */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Document Distribution
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Corpus breakdown by document type
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {totalDocsForChart} files
                </span>
              </div>

              {totalDocsForChart === 0 ? (
                <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                  Upload PDFs to visualize document distribution
                </div>
              ) : (
                <div className="flex items-center gap-5">
                  <div className="relative w-24 h-24 shrink-0">
                    <svg viewBox="0 0 90 90" className="w-full h-full -rotate-90">
                      <circle
                        cx="45"
                        cy="45"
                        r={radius}
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="10"
                      />
                      {(() => {
                        let offset = 0;
                        return categoryCounts.map((cat) => {
                          if (cat.docCount === 0) return null;
                          const len = (cat.docCount / totalDocsForChart) * circumference;
                          const seg = (
                            <circle
                              key={cat.name}
                              cx="45"
                              cy="45"
                              r={radius}
                              fill="none"
                              stroke={cat.color}
                              strokeWidth="10"
                              strokeDasharray={`${len} ${circumference}`}
                              strokeDashoffset={-offset}
                            />
                          );
                          offset += len;
                          return seg;
                        });
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                        {totalDocsForChart}
                      </span>
                      <span className="text-[10px] text-slate-500">PDFs</span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 text-xs min-w-0">
                    {categoryCounts.map((cat) => (
                      <div key={cat.name} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 min-w-0 text-slate-700">
                          <span
                            className={`w-2 h-2 rounded-xs shrink-0 ${cat.bgClass}`}
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                          {cat.docCount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Recent Activity Feed */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Activity
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('chat')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>Ask AI</span>
                </button>
              </div>

              {activities.length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                  No workspace events recorded yet
                </div>
              ) : (
                <div className="space-y-3">
                  {activities.slice(0, 5).map((act) => (
                    <div key={act.id} className="flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-medium text-slate-900 truncate">
                          {act.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {act.detail}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0 mt-0.5">
                        {new Date(act.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
