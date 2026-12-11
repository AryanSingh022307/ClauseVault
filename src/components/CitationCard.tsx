import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, FileText, Quote } from 'lucide-react';
import type { VerifiedCitation } from '../types';

interface CitationCardProps {
  citation: VerifiedCitation;
  index: number;
  highlighted?: boolean;
  defaultExpanded?: boolean;
}

function renderHighlightedChunk(chunkText: string, quote: string) {
  const idx = chunkText.indexOf(quote);
  if (idx === -1) {
    return <span>{chunkText}</span>;
  }
  const before = chunkText.slice(0, idx);
  const after = chunkText.slice(idx + quote.length);
  return (
    <>
      <span>{before}</span>
      <mark className="bg-indigo-100 text-slate-900 px-0.5 rounded-xs font-medium">
        {quote}
      </mark>
      <span>{after}</span>
    </>
  );
}

export function CitationCard({
  citation,
  index,
  highlighted = false,
  defaultExpanded = false,
}: CitationCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    if (defaultExpanded) {
      setExpanded(true);
    }
  }, [defaultExpanded]);

  return (
    <div
      className={`border rounded-xl bg-white transition-all ${
        highlighted
          ? 'border-indigo-500 ring-2 ring-indigo-100'
          : 'border-slate-200/90 hover:border-indigo-300'
      }`}
    >
      <div className="p-3.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 min-w-0 text-xs text-slate-600">
            <span className="font-mono font-semibold text-indigo-700 tabular-nums shrink-0">
              [{index + 1}]
            </span>
            <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="font-semibold text-slate-900 truncate" title={citation.filename}>
              {citation.filename}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono font-medium text-indigo-700 tabular-nums shrink-0">
              p.{citation.pageNumber}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono text-slate-500 tabular-nums shrink-0">
              {citation.similarityScore.toFixed(3)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-600 rounded px-1.5 py-0.5 hover:bg-indigo-50 transition-colors"
          >
            <span>{expanded ? 'Hide chunk' : 'Expand'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="mt-2.5 flex items-start gap-2 text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
          <Quote className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
          <blockquote className="leading-relaxed text-xs text-slate-800">
            “{citation.exactQuote}”
          </blockquote>
        </div>

        {expanded && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-100">
            <div className="text-[10px] font-medium text-slate-500 mb-1.5 font-mono">
              Original PDF Chunk · {citation.chunkId}
            </div>
            <div className="text-xs leading-relaxed text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg p-3 max-h-48 overflow-y-auto whitespace-pre-wrap">
              {renderHighlightedChunk(citation.chunkText, citation.exactQuote)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
