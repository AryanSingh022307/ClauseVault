import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  Loader2,
  MessageSquareText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CorpusStats, DocumentStatus, DocumentSummary } from '../types';

interface DocumentsViewProps {
  documents: DocumentSummary[];
  stats: CorpusStats;
  selectedDocIds: string[];
  initialSearch?: string;
  isUploading: boolean;
  isLoadingSamples: boolean;
  uploadError: string | null;
  uploadSuccess: string | null;
  onDismissAlerts: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onLoadSamples: () => void;
  onToggleDocSelection: (docId: string) => void;
  onSelectAllDocs: () => void;
  onSelectDocs: (docIds: string[]) => void;
  onDeleteDoc: (docId: string) => void;
  onDeleteManyDocs: (docIds: string[]) => void;
  onClearAllDocs: () => void;
  onAskScopedDocs: () => void;
}

type StatusFilter = 'all' | DocumentStatus;

export function DocumentsView({
  documents,
  stats,
  selectedDocIds,
  initialSearch = '',
  isUploading,
  isLoadingSamples,
  uploadError,
  uploadSuccess,
  onDismissAlerts,
  onUploadFiles,
  onLoadSamples,
  onToggleDocSelection,
  onSelectAllDocs,
  onSelectDocs,
  onDeleteDoc,
  onDeleteManyDocs,
  onClearAllDocs,
  onAskScopedDocs,
}: DocumentsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.filename
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const allFilteredIds = filteredDocs.map((d) => d.id);
  const allFilteredSelected =
    allFilteredIds.length > 0 &&
    allFilteredIds.every((id) => selectedDocIds.includes(id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      onSelectDocs(selectedDocIds.filter((id) => !allFilteredIds.includes(id)));
    } else {
      const merged = Array.from(new Set([...selectedDocIds, ...allFilteredIds]));
      onSelectDocs(merged);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Documents Library
            </h1>
            <p className="text-xs text-slate-600">
              Upload multiple PDFs for page-wise text extraction, 500-token / 80-overlap chunking, and semantic vector indexing.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onLoadSamples}
              disabled={isLoadingSamples || isUploading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isLoadingSamples ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span>
                {isLoadingSamples ? 'Indexing Samples...' : 'Load Sample Pack'}
              </span>
            </button>

            {documents.length > 0 && (
              <button
                type="button"
                onClick={onClearAllDocs}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white hover:bg-red-50 border border-red-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {/* Drag and Drop Upload Dropzone */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`bg-white border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all shadow-[0_1px_2px_rgba(16,24,40,0.04)] focus-visible:outline-2 focus-visible:outline-indigo-600 ${
            isDragging
              ? 'border-indigo-600 bg-indigo-50/50'
              : 'border-slate-300 hover:border-indigo-500 hover:bg-slate-50/60'
          } ${isUploading ? 'opacity-85 pointer-events-none' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-2xl mx-auto">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              {isUploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <div className="text-center sm:text-left space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">
                {isUploading
                  ? 'Extracting pages, chunking, and generating embeddings...'
                  : 'Drop policy or contract PDFs here, or click to upload'}
              </p>
              <p className="text-xs text-slate-500">
                Supports multi-PDF batch uploads (up to 25 MB each · 500 tokens / 80-token overlap)
              </p>
            </div>
          </div>
        </div>

        {/* Indexing Progress Bar */}
        {(isUploading || isLoadingSamples) && (
          <div className="bg-white border border-indigo-200 rounded-xl p-4 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span>
                  {isUploading
                    ? 'Parsing PDF pages via PDF.js and generating Gemini embeddings...'
                    : 'Indexing sample Master Services Agreement and InfoSec Policy PDFs...'}
                </span>
              </span>
              <span className="font-mono text-indigo-700 font-medium">Indexing</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600 w-2/3 animate-pulse rounded-full" />
            </div>
          </div>
        )}

        {/* Success / Error Alerts */}
        {uploadSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{uploadSuccess}</span>
            </span>
            <button
              type="button"
              onClick={onDismissAlerts}
              className="text-emerald-800 hover:underline font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {uploadError && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-900 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
              <span>{uploadError}</span>
            </span>
            <button
              type="button"
              onClick={onDismissAlerts}
              className="text-red-800 hover:underline font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Search, Status Filter, and Multi-Select Actions Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search filenames..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
              {(
                [
                  ['all', `All (${documents.length})`],
                  ['ready', `Ready (${documents.filter((d) => d.status === 'ready').length})`],
                  ['indexing', `Indexing (${documents.filter((d) => d.status === 'indexing').length})`],
                  ['error', `Error (${documents.filter((d) => d.status === 'error').length})`],
                ] as Array<[StatusFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {selectedDocIds.length > 0 ? (
              <>
                <span className="font-mono text-indigo-700 font-medium tabular-nums">
                  {selectedDocIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={onAskScopedDocs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
                >
                  <MessageSquareText className="w-3.5 h-3.5" />
                  <span>Query Selected</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteManyDocs(selectedDocIds)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Selected</span>
                </button>
                <button
                  type="button"
                  onClick={onSelectAllDocs}
                  className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                >
                  Clear selection
                </button>
              </>
            ) : (
              <span className="font-mono text-slate-500 tabular-nums">
                {stats.readyDocumentCount} ready · {stats.totalPages} pages · {stats.totalChunks} chunks
              </span>
            )}
          </div>
        </div>

        {/* High-Density PDF Library Table */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          {documents.length === 0 ? (
            <div className="p-10 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-slate-900">
                No PDFs in your library
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Drag and drop PDF documents above or load the built-in sample Master Services Agreement and Information Security Policy pack.
              </p>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No documents match your current search or filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 px-4 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        aria-label="Select all visible documents"
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-2.5 px-3">Document</th>
                    <th className="py-2.5 px-3 text-right">Pages</th>
                    <th className="py-2.5 px-3 text-right">Chunks</th>
                    <th className="py-2.5 px-3 text-right">Tokens</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Uploaded</th>
                    <th className="py-2.5 px-4 text-right w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredDocs.map((doc) => {
                    const isChecked = selectedDocIds.includes(doc.id);
                    return (
                      <tr
                        key={doc.id}
                        className={`transition-colors ${
                          isChecked ? 'bg-indigo-50/40' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => onToggleDocSelection(doc.id)}
                            aria-label={`Select ${doc.filename}`}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                              <FileText className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate max-w-[260px]" title={doc.filename}>
                                {doc.filename}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {doc.isSample ? 'Sample Pack PDF' : 'Uploaded PDF'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                          {doc.pageCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                          {doc.chunkCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                          {doc.totalTokens.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {doc.status === 'ready' && (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Ready</span>
                            </span>
                          )}
                          {doc.status === 'indexing' && (
                            <span className="inline-flex items-center gap-1.5 text-indigo-700 font-medium">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{doc.statusDetail}</span>
                            </span>
                          )}
                          {doc.status === 'error' && (
                            <span
                              className="inline-flex items-center gap-1.5 text-red-700 font-medium"
                              title={doc.errorMessage}
                            >
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Error</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                          {new Date(doc.uploadedAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          {new Date(doc.uploadedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {doc.isSample && (
                              <a
                                href={`/api/documents/sample/${encodeURIComponent(doc.filename)}`}
                                target="_blank"
                                rel="noreferrer"
                                title="View source PDF"
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteDoc(doc.id)}
                              title="Delete document"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
