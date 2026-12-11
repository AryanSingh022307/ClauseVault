import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  FileSearch,
  FolderOpen,
  Layers,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { ChatMessage, CorpusStats, DocumentSummary } from '../types';
import { CitationCard } from './CitationCard';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  documents: DocumentSummary[];
  stats: CorpusStats;
  selectedDocIds: string[];
  isQuerying: boolean;
  isLoadingSamples: boolean;
  onSendQuestion: (question: string) => void;
  onClearChat: () => void;
  onLoadSamples: () => void;
  onGoToDocuments: () => void;
  onSelectAllDocs: () => void;
}

const STARTER_PROMPTS = [
  {
    label: 'SLA Uptime & Credit Deadline',
    question:
      'What is the monthly uptime guarantee under the SLA and how many business days do we have to submit a credit claim?',
  },
  {
    label: 'Liability Cap & Super-Cap',
    question:
      'What are the general limitation of liability cap and the data breach super-cap in the MSA?',
  },
  {
    label: 'International Remote Work Rules',
    question:
      'How many days in advance must international remote work be approved and what is the annual day cap?',
  },
  {
    label: 'Unanswerable Test (Cyber Insurance)',
    question:
      'What is the exact dollar amount of cyber liability insurance Nexus Cloud must carry?',
  },
];

type SourcesTab = 'citations' | 'chunks';

export function ChatWorkspace({
  messages,
  documents,
  stats,
  selectedDocIds,
  isQuerying,
  isLoadingSamples,
  onSendQuestion,
  onClearChat,
  onLoadSamples,
  onGoToDocuments,
  onSelectAllDocs,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState('');
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [focusedCitationId, setFocusedCitationId] = useState<string | null>(null);
  const [sourcesTab, setSourcesTab] = useState<SourcesTab>('citations');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const readyDocs = documents.filter((d) => d.status === 'ready');
  const activeDocCount =
    selectedDocIds.length > 0 ? selectedDocIds.length : readyDocs.length;

  const assistantMessages = messages.filter(
    (m) => m.role === 'assistant' && !m.error
  );
  const latestAssistant = assistantMessages[assistantMessages.length - 1] ?? null;

  useEffect(() => {
    if (latestAssistant) {
      setActiveMessageId(latestAssistant.id);
      setFocusedCitationId(null);
      if (latestAssistant.citations && latestAssistant.citations.length > 0) {
        setSourcesTab('citations');
      } else {
        setSourcesTab('chunks');
      }
    }
  }, [latestAssistant?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isQuerying]);

  const inspectedMessage =
    assistantMessages.find((m) => m.id === activeMessageId) ?? latestAssistant;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isQuerying || stats.totalChunks === 0) return;
    setInput('');
    onSendQuestion(trimmed);
  };

  const handleCitationClick = (messageId: string, citationId: string) => {
    setActiveMessageId(messageId);
    setFocusedCitationId(citationId);
    setSourcesTab('citations');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-w-0 h-[calc(100vh-56px)] bg-[#F8FAFC]">
      {/* Left/Center Chat Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Workspace Scope Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-white border-b border-slate-200/90 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="font-semibold text-slate-900">Strict Context Grounding</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="truncate font-mono tabular-nums">
              {activeDocCount} active {activeDocCount === 1 ? 'PDF' : 'PDFs'} · Top-5 cosine
            </span>
            {selectedDocIds.length > 0 && (
              <button
                type="button"
                onClick={onSelectAllDocs}
                className="text-indigo-600 hover:underline font-medium shrink-0 cursor-pointer"
              >
                Reset scope
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGoToDocuments}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              Documents
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveMessageId(null);
                  setFocusedCitationId(null);
                  onClearChat();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          <div className="max-w-3xl mx-auto space-y-5">
            {messages.length === 0 ? (
              <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-5">
                <div className="space-y-1.5">
                  <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                    Legal &amp; Policy AI Assistant
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                    Ask natural-language questions across your indexed PDFs. Answers use only the top 5 cosine-matched chunks with numbered citations inspected in the Sources panel. If evidence is insufficient, the assistant returns <span className="font-mono text-slate-900">Not found in document.</span>
                  </p>
                </div>

                {stats.totalChunks === 0 ? (
                  <div className="border border-slate-200 rounded-xl bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-slate-900">
                        No documents indexed yet
                      </div>
                      <p className="text-xs text-slate-500">
                        Upload PDF contracts or load the sample MSA &amp; InfoSec Policy pack.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={onGoToDocuments}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload PDFs</span>
                      </button>
                      <button
                        type="button"
                        onClick={onLoadSamples}
                        disabled={isLoadingSamples}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isLoadingSamples ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FolderOpen className="w-3.5 h-3.5" />
                        )}
                        <span>Load Sample Pack</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="text-xs font-medium text-slate-500">
                      Verification prompts
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {STARTER_PROMPTS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => onSendQuestion(item.question)}
                          className="text-left border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 rounded-xl p-3.5 transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-slate-900">
                            {item.label}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                            {item.question}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-xl bg-[#101828] text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-relaxed shadow-xs">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                if (msg.error) {
                  return (
                    <div
                      key={msg.id}
                      className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-900 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                      <div>{msg.error}</div>
                    </div>
                  );
                }

                const isNotFound =
                  !msg.found || msg.content.trim() === 'Not found in document.';
                const isInspected = inspectedMessage?.id === msg.id;

                return (
                  <div
                    key={msg.id}
                    onClick={() => setActiveMessageId(msg.id)}
                    className={`bg-white border rounded-2xl rounded-bl-sm p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3.5 transition-colors cursor-pointer ${
                      isInspected
                        ? 'border-indigo-300 ring-1 ring-indigo-100'
                        : 'border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        {isNotFound ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                            <span>Insufficient Evidence</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                            <BookOpenCheck className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Grounded Answer</span>
                          </span>
                        )}
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono text-slate-500 tabular-nums">
                          {msg.citations?.length ?? 0}{' '}
                          {msg.citations?.length === 1 ? 'citation' : 'citations'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 text-[11px] font-mono text-slate-400 tabular-nums">
                        {typeof msg.latencyMs === 'number' && <span>{msg.latencyMs} ms</span>}
                        {isInspected && (
                          <span className="text-indigo-600 font-sans font-medium">
                            Active in Sources
                          </span>
                        )}
                      </div>
                    </div>

                    {isNotFound ? (
                      <div className="border border-amber-200 bg-amber-50/70 rounded-lg p-3.5 text-sm text-slate-900 font-mono">
                        Not found in document.
                      </div>
                    ) : (
                      <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    )}

                    {/* Numbered Source Citation Triggers */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        {msg.citations.map((cit, idx) => (
                          <button
                            key={cit.citationId}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCitationClick(msg.id, cit.citationId);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                              focusedCitationId === cit.citationId && isInspected
                                ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-medium'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
                            }`}
                          >
                            <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                              [{idx + 1}]
                            </span>
                            <span className="truncate max-w-[170px] font-medium">
                              {cit.filename}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              p.{cit.pageNumber}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Compact inline citations on screens smaller than xl where side panel stacks below */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="xl:hidden space-y-2 pt-2 border-t border-slate-100">
                        {msg.citations.map((cit, idx) => (
                          <CitationCard
                            key={cit.citationId}
                            citation={cit}
                            index={idx}
                            highlighted={focusedCitationId === cit.citationId && isInspected}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isQuerying && (
              <div className="bg-white border border-indigo-200 rounded-2xl p-4 shadow-xs flex items-center gap-3 text-xs text-slate-700">
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
                <span>
                  Embedding query, retrieving top 5 cosine matches, and verifying verbatim citations...
                </span>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="bg-white border-t border-slate-200/90 px-4 sm:px-6 py-3.5 shrink-0">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isQuerying || stats.totalChunks === 0}
              placeholder={
                stats.totalChunks === 0
                  ? 'Index PDFs first to query your documents...'
                  : 'Ask a legal, contract, or policy question...'
              }
              className="flex-1 min-w-0 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isQuerying || !input.trim() || stats.totalChunks === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {isQuerying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Ask</span>
            </button>
          </form>
        </div>
      </div>

      {/* Right Retrieved Sources & Evidence Panel (Split Layout on xl+) */}
      <aside className="hidden xl:flex w-[410px] shrink-0 bg-white border-l border-slate-200/90 flex-col min-h-0">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-indigo-600" />
            <h2 className="text-xs font-semibold text-slate-900">
              Retrieved Sources &amp; Evidence
            </h2>
          </div>

          {inspectedMessage && (
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSourcesTab('citations')}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                  sourcesTab === 'citations'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Citations ({inspectedMessage.citations?.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setSourcesTab('chunks')}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                  sourcesTab === 'chunks'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Top-5 Chunks
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
          {!inspectedMessage ? (
            <div className="border border-dashed border-slate-200 rounded-xl bg-white p-6 text-center space-y-2 mt-4">
              <Layers className="w-6 h-6 text-slate-400 mx-auto" />
              <div className="text-xs font-semibold text-slate-900">
                Source Evidence Inspector
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Ask a question to inspect metadata-verified citations (filename, original PDF page, verbatim quote) and the top 5 cosine-matched chunks.
              </p>
            </div>
          ) : sourcesTab === 'citations' ? (
            inspectedMessage.citations && inspectedMessage.citations.length > 0 ? (
              inspectedMessage.citations.map((cit, idx) => (
                <CitationCard
                  key={cit.citationId}
                  citation={cit}
                  index={idx}
                  highlighted={focusedCitationId === cit.citationId}
                  defaultExpanded={focusedCitationId === cit.citationId}
                />
              ))
            ) : (
              <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-4 space-y-2 text-xs">
                <div className="font-semibold text-amber-900">
                  No Verified Citations
                </div>
                <p className="text-amber-800 leading-relaxed">
                  Evidence in the retrieved chunks was insufficient to ground an answer, so the assistant returned <span className="font-mono">Not found in document.</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSourcesTab('chunks')}
                  className="text-indigo-700 font-medium hover:underline cursor-pointer"
                >
                  Inspect Top-5 Retrieved Chunks →
                </button>
              </div>
            )
          ) : (
            <div className="space-y-2.5">
              {(inspectedMessage.retrievedChunks ?? []).map((chunk, idx) => (
                <div
                  key={chunk.chunkId}
                  className="border border-slate-200 rounded-xl bg-white p-3.5 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 min-w-0 font-medium text-slate-900">
                      <span className="font-mono text-indigo-700">#{idx + 1}</span>
                      <span className="truncate">{chunk.filename}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-indigo-700 shrink-0">
                        p.{chunk.pageNumber}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                      {chunk.similarityScore.toFixed(4)}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-wrap max-h-44 overflow-y-auto">
                    {chunk.text}
                  </p>
                  <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {chunk.tokenCount} tokens · {chunk.chunkId}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
