import { Fragment, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  Loader2,
  Play,
  ShieldAlert,
} from 'lucide-react';
import type {
  CorpusStats,
  DocumentSummary,
  EvalQuestionResult,
  EvalQuestionSpec,
  EvalSummary,
} from '../types';
import { CitationCard } from './CitationCard';
import { parseApiJson } from '../utils/api';

interface EvaluationPanelProps {
  stats: CorpusStats;
  onCorpusUpdated: (documents: DocumentSummary[], stats: CorpusStats) => void;
  onRecordActivity?: (
    type: 'evaluation' | 'error',
    title: string,
    detail: string
  ) => void;
}

type EvalFilter = 'all' | 'answerable' | 'unanswerable' | 'passed' | 'hallucination';

function isCitationAccurate(res: EvalQuestionResult): boolean {
  if (!res.found || res.citations.length === 0) return false;
  const metadataVerified = res.citations.every((c) =>
    res.retrievedChunks.some(
      (rc) =>
        rc.chunkId === c.chunkId &&
        rc.filename === c.filename &&
        rc.pageNumber === c.pageNumber
    )
  );
  if (!metadataVerified) return false;
  if (res.expectedSource && res.expectedPage) {
    return res.citations.some(
      (c) => c.filename === res.expectedSource && c.pageNumber === res.expectedPage
    );
  }
  return true;
}

function OutcomeDonutChart({
  passed,
  missed,
  hallucinated,
  total,
}: {
  passed: number;
  missed: number;
  hallucinated: number;
  total: number;
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Math.max(total, 1);

  const passedLen = (passed / safeTotal) * circumference;
  const missedLen = (missed / safeTotal) * circumference;
  const hallucinatedLen = (hallucinated / safeTotal) * circumference;

  const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-28 h-28 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="12"
          />
          {passed > 0 && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#15803d"
              strokeWidth="12"
              strokeDasharray={`${passedLen} ${circumference}`}
              strokeDashoffset={0}
            />
          )}
          {missed > 0 && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#d97706"
              strokeWidth="12"
              strokeDasharray={`${missedLen} ${circumference}`}
              strokeDashoffset={-passedLen}
            />
          )}
          {hallucinated > 0 && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#dc2626"
              strokeWidth="12"
              strokeDasharray={`${hallucinatedLen} ${circumference}`}
              strokeDashoffset={-(passedLen + missedLen)}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-mono font-bold text-slate-900 tabular-nums">
            {total > 0 ? `${passRate}%` : '—'}
          </span>
          <span className="text-[10px] text-slate-500">Pass rate</span>
        </div>
      </div>

      <div className="space-y-2 text-xs flex-1">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700" />
            <span>Passed</span>
          </span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {passed}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-600" />
            <span>Missed (Abstained)</span>
          </span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {missed}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-600" />
            <span>Hallucinated</span>
          </span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {hallucinated}
          </span>
        </div>
      </div>
    </div>
  );
}

function SimilarityBarChart({
  questions,
  resultById,
}: {
  questions: EvalQuestionSpec[];
  resultById: Map<number, EvalQuestionResult>;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1.5 h-28 pt-2">
        {questions.map((q) => {
          const res = resultById.get(q.id);
          const sim = res ? Math.max(0, Math.min(1, res.topSimilarity)) : 0;
          const heightPct = res ? Math.max(10, Math.round(sim * 100)) : 8;

          const barColor = !res
            ? 'bg-slate-200'
            : res.outcome === 'passed'
            ? q.type === 'answerable'
              ? 'bg-indigo-600'
              : 'bg-emerald-600'
            : res.outcome === 'hallucination'
            ? 'bg-red-600'
            : 'bg-amber-500';

          return (
            <div
              key={q.id}
              className="flex-1 flex flex-col items-center justify-end h-full gap-1"
              title={
                res
                  ? `Q${q.id} (${q.type}): ${res.outcome} · cosine ${res.topSimilarity.toFixed(3)}`
                  : `Q${q.id} (${q.type}): Pending`
              }
            >
              <div className="w-full flex items-end justify-center h-full">
                <div
                  className={`w-full max-w-[20px] rounded-t-xs transition-all duration-300 ${barColor}`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                {q.id}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
        <span>Top-1 cosine similarity per question (Q1–Q10 answerable · Q11–Q15 unanswerable)</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-indigo-600" />
            <span>Answerable Pass</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-emerald-600" />
            <span>Refusal Pass</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-red-600" />
            <span>Hallucination</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function EvaluationPanel({
  stats,
  onCorpusUpdated,
  onRecordActivity,
}: EvaluationPanelProps) {
  const [questions, setQuestions] = useState<EvalQuestionSpec[]>([]);
  const [results, setResults] = useState<EvalQuestionResult[]>([]);
  const [summary, setSummary] = useState<EvalSummary | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<EvalFilter>('all');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [expandedChunkRows, setExpandedChunkRows] = useState<Record<number, boolean>>({});

  useEffect(() => {
    fetch('/api/evaluation/questions')
      .then((res) =>
        parseApiJson<{ questions?: EvalQuestionSpec[] }>(
          res,
          'Failed to load evaluation questions'
        )
      )
      .then((data) => {
        if (Array.isArray(data.questions)) {
          setQuestions(data.questions);
        }
      })
      .catch(() => {
        // Surfaced on run if server unavailable
      });
  }, []);

  const toggleRow = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleChunks = (id: number) => {
    setExpandedChunkRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleRunEvaluation = async () => {
    setIsRunning(true);
    setError(null);
    setResults([]);
    setSummary(null);
    setExpandedIds({});
    setExpandedChunkRows({});
    setProgress({ current: 0, total: 15, label: 'Preparing sample policy & contract corpus...' });

    try {
      const response = await fetch('/api/evaluation/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ensureSamples: true }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !response.body || !contentType.includes('text/event-stream')) {
        await parseApiJson<unknown>(
          response,
          `Evaluation request failed with status ${response.status}`
        );
        throw new Error(`Evaluation request failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const lines = rawEvent.split('\n');
          let eventType = 'message';
          let dataLine = '';

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.slice(7).trim();
            } else if (line.startsWith('data: ')) {
              dataLine += line.slice(6);
            }
          }

          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);

          if (eventType === 'status') {
            setProgress((prev) => ({
              current: prev?.current ?? 0,
              total: prev?.total ?? 15,
              label: payload.message,
            }));
          } else if (eventType === 'corpus') {
            onCorpusUpdated(payload.documents, payload.stats);
          } else if (eventType === 'progress') {
            setProgress({
              current: payload.current,
              total: payload.total,
              label: `Evaluating Q${payload.current}: ${payload.question}`,
            });
          } else if (eventType === 'result') {
            setResults((prev) => [...prev, payload as EvalQuestionResult]);
          } else if (eventType === 'complete') {
            const finalSummary = payload.summary as EvalSummary;
            setSummary(finalSummary);
            setResults(payload.results as EvalQuestionResult[]);
            onRecordActivity?.(
              'evaluation',
              '15-Question Evaluation Completed',
              `Hallucination rate: ${finalSummary.hallucinationRate}% · Answerable: ${finalSummary.answerablePassed}/10 · Refusal: ${finalSummary.unanswerablePassed}/5`
            );
          } else if (eventType === 'error') {
            const errMsg = payload.error || 'Evaluation failed.';
            setError(errMsg);
            onRecordActivity?.('error', 'Evaluation Interrupted', errMsg);
          }
        }
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Failed to run evaluation';
      setError(errMsg);
      onRecordActivity?.('error', 'Evaluation Failed', errMsg);
    } finally {
      setIsRunning(false);
      setProgress(null);
    }
  };

  const handleExportJson = () => {
    if (results.length === 0) return;
    const blob = new Blob(
      [JSON.stringify({ summary, results }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clausevault-evaluation-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resultById = new Map<number, EvalQuestionResult>();
  for (const r of results) {
    resultById.set(r.id, r);
  }

  const displayRows = questions.filter((q) => {
    const res = resultById.get(q.id);
    if (filter === 'answerable') return q.type === 'answerable';
    if (filter === 'unanswerable') return q.type === 'unanswerable';
    if (filter === 'passed') return res?.outcome === 'passed';
    if (filter === 'hallucination') return res?.hallucinated === true;
    return true;
  });

  // Actual computed metrics from live results (never fabricated)
  const completedCount = results.length;
  const answerableResults = results.filter((r) => r.type === 'answerable');
  const unanswerableResults = results.filter((r) => r.type === 'unanswerable');

  const answerablePassed =
    summary?.answerablePassed ??
    answerableResults.filter((r) => r.outcome === 'passed').length;
  const answerableTotalRun = answerableResults.length;
  const answerCorrectnessPct =
    answerableTotalRun > 0
      ? Number(((answerablePassed / answerableTotalRun) * 100).toFixed(1))
      : null;

  const citationAccurateCount = answerableResults.filter(isCitationAccurate).length;
  const citationAccuracyPct =
    answerableTotalRun > 0
      ? Number(((citationAccurateCount / answerableTotalRun) * 100).toFixed(1))
      : null;

  const unanswerablePassed =
    summary?.unanswerablePassed ??
    unanswerableResults.filter((r) => r.outcome === 'passed').length;
  const unanswerableTotalRun = unanswerableResults.length;
  const abstentionAccuracyPct =
    unanswerableTotalRun > 0
      ? Number(((unanswerablePassed / unanswerableTotalRun) * 100).toFixed(1))
      : null;

  const hallucinationCount =
    summary?.hallucinationCount ?? results.filter((r) => r.hallucinated).length;
  const hallucinationRate =
    summary?.hallucinationRate ??
    (completedCount > 0
      ? Number(((hallucinationCount / completedCount) * 100).toFixed(1))
      : null);

  const passedTotal = results.filter((r) => r.outcome === 'passed').length;
  const missedTotal = results.filter((r) => r.outcome === 'missed').length;

  const avgSimilarity =
    completedCount > 0
      ? (results.reduce((s, r) => s + r.topSimilarity, 0) / completedCount).toFixed(3)
      : '—';
  const avgLatency =
    summary?.averageLatencyMs ??
    (completedCount > 0
      ? Math.round(results.reduce((s, r) => s + r.latencyMs, 0) / completedCount)
      : null);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Header & Action Bar */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              Evaluation Analytics · 15-Question Audit
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Executes 10 answerable contract/policy queries and 5 unanswerable out-of-scope queries live through Gemini Embeddings, top-5 cosine search, and strict context generation. Metrics reflect actual observed results only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {results.length > 0 && (
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRunEvaluation}
              disabled={isRunning}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-55 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>
                {isRunning
                  ? 'Running Benchmark...'
                  : stats.readyDocumentCount === 0
                  ? 'Load Sample Corpus & Run'
                  : 'Run 15-Question Evaluation'}
              </span>
            </button>
          </div>
        </div>

        {/* Live Progress */}
        {isRunning && progress && (
          <div className="bg-white border border-indigo-200 rounded-xl p-4 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800 truncate pr-4">
                {progress.label}
              </span>
              <span className="font-mono font-semibold text-indigo-700 tabular-nums shrink-0">
                {progress.current} / {progress.total}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-200"
                style={{
                  width: `${Math.round((progress.current / Math.max(progress.total, 1)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">Evaluation interrupted</div>
              <div>{error}</div>
              {completedCount > 0 && (
                <div className="text-red-800">
                  Showing {completedCount} completed result{completedCount === 1 ? '' : 's'} collected before the error.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4-Column KPI Summary Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-1">
            <div className="text-xs font-medium text-slate-500">Answer Correctness</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {answerCorrectnessPct !== null ? `${answerCorrectnessPct}%` : '—'}
              </span>
              {answerableTotalRun > 0 && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {answerablePassed}/{answerableTotalRun}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">
              {answerableTotalRun > 0
                ? 'Grounded answers matching expected facts'
                : 'Awaiting live run (10 answerable)'}
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-1">
            <div className="text-xs font-medium text-slate-500">Citation Accuracy</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {citationAccuracyPct !== null ? `${citationAccuracyPct}%` : '—'}
              </span>
              {answerableTotalRun > 0 && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {citationAccurateCount}/{answerableTotalRun}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">
              {answerableTotalRun > 0
                ? 'Exact expected PDF, page & verbatim quote'
                : 'Metadata-verified source & page'}
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-1">
            <div className="text-xs font-medium text-slate-500">Abstention Accuracy</div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                {abstentionAccuracyPct !== null ? `${abstentionAccuracyPct}%` : '—'}
              </span>
              {unanswerableTotalRun > 0 && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {unanswerablePassed}/{unanswerableTotalRun}
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-500">
              {unanswerableTotalRun > 0
                ? 'Exact "Not found in document." refusals'
                : 'Awaiting live run (5 unanswerable)'}
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-1">
            <div className="text-xs font-medium text-slate-500">Hallucination Rate</div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-2xl font-mono font-semibold tabular-nums ${
                  hallucinationRate === null
                    ? 'text-slate-400'
                    : hallucinationRate === 0
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                {hallucinationRate !== null ? `${hallucinationRate}%` : '—'}
              </span>
              {completedCount > 0 && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {hallucinationCount}/{completedCount}
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-slate-500 tabular-nums">
              {completedCount > 0
                ? `Avg sim ${avgSimilarity} · ${avgLatency ?? '—'} ms`
                : 'Unsupported claims or failed refusals'}
            </div>
          </div>
        </div>

        {/* Visual Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3">
            <div className="text-xs font-semibold text-slate-900">
              Outcome Breakdown
            </div>
            <OutcomeDonutChart
              passed={passedTotal}
              missed={missedTotal}
              hallucinated={hallucinationCount}
              total={completedCount}
            />
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">
                Retrieval Cosine Similarity &amp; Verdict by Question
              </span>
              <span className="font-mono text-slate-500 tabular-nums">
                {completedCount}/{questions.length || 15} evaluated
              </span>
            </div>
            <SimilarityBarChart questions={questions} resultById={resultById} />
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                ['all', `All (${questions.length})`],
                ['answerable', 'Answerable (10)'],
                ['unanswerable', 'Unanswerable (5)'],
                ['passed', `Passed (${passedTotal})`],
                ['hallucination', `Hallucinations (${hallucinationCount})`],
              ] as Array<[EvalFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500">
            Click any row to inspect retrieved top-5 chunks, citations, and audit verdict
          </span>
        </div>

        {/* High-Density Evaluation Table */}
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-3.5 w-12">#</th>
                  <th className="py-2.5 px-3.5 w-28">Type</th>
                  <th className="py-2.5 px-3.5">Question</th>
                  <th className="py-2.5 px-3.5 w-32">Verdict</th>
                  <th className="py-2.5 px-3.5 w-24 text-right">Top Sim</th>
                  <th className="py-2.5 px-3.5 w-28 text-right">Citation Match</th>
                  <th className="py-2.5 px-3.5 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {displayRows.map((q) => {
                  const res = resultById.get(q.id);
                  const isExpanded = Boolean(expandedIds[q.id]);
                  const showChunks = Boolean(expandedChunkRows[q.id]);
                  const citAccurate = res && q.type === 'answerable' ? isCitationAccurate(res) : null;

                  return (
                    <Fragment key={q.id}>
                      <tr
                        onClick={() => toggleRow(q.id)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-3.5 font-mono text-slate-500 tabular-nums">
                          {String(q.id).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              q.type === 'answerable' ? 'text-indigo-700' : 'text-slate-600'
                            }`}
                          >
                            {q.type === 'answerable' ? 'Answerable' : 'Unanswerable'}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-slate-800 font-medium leading-snug">
                          {q.question}
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          {!res ? (
                            <span className="text-slate-400">Pending</span>
                          ) : res.outcome === 'passed' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Passed</span>
                            </span>
                          ) : res.outcome === 'hallucination' ? (
                            <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>Hallucination</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Missed</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-slate-600 tabular-nums">
                          {res ? res.topSimilarity.toFixed(3) : '—'}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                          {!res ? (
                            <span className="text-slate-400">—</span>
                          ) : q.type === 'unanswerable' ? (
                            <span className="text-slate-500">
                              {res.citations.length === 0 ? '0 (Expected)' : `${res.citations.length} cited`}
                            </span>
                          ) : citAccurate ? (
                            <span className="text-emerald-700 font-medium">
                              {res.citations.length} · p.{q.expectedPage}
                            </span>
                          ) : (
                            <span className="text-amber-700 font-medium">
                              {res.citations.length} · Mismatch
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-slate-400">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="p-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="border border-slate-200 rounded-lg bg-white p-3.5 space-y-1.5">
                                <div className="text-[11px] font-semibold text-slate-500">
                                  Expected Ground Truth
                                  {q.expectedSource && q.expectedPage
                                    ? ` · ${q.expectedSource} (Page ${q.expectedPage})`
                                    : ''}
                                </div>
                                <p className="text-xs text-slate-800 leading-relaxed">
                                  {q.expectedFacts}
                                </p>
                              </div>

                              <div className="border border-slate-200 rounded-lg bg-white p-3.5 space-y-1.5">
                                <div className="text-[11px] font-semibold text-slate-500">
                                  RAG Model Output{' '}
                                  {res ? `· ${res.latencyMs} ms` : ''}
                                </div>
                                <p
                                  className={`text-xs leading-relaxed ${
                                    res?.exactNotFoundReturned
                                      ? 'font-mono text-slate-900'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  {res ? res.answer : 'Not yet executed.'}
                                </p>
                                {res && (
                                  <div className="pt-1 text-[11px] text-slate-500">
                                    Audit: {res.evaluationReason}
                                  </div>
                                )}
                              </div>
                            </div>

                            {res && res.citations.length > 0 && (
                              <div className="space-y-2">
                                <div className="text-[11px] font-semibold text-slate-600">
                                  Metadata-Verified Citations
                                </div>
                                <div className="grid grid-cols-1 gap-2">
                                  {res.citations.map((cit, idx) => (
                                    <CitationCard
                                      key={cit.citationId}
                                      citation={cit}
                                      index={idx}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {res && res.retrievedChunks.length > 0 && (
                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() => toggleChunks(q.id)}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                                  <span>
                                    {showChunks
                                      ? `Hide top-${res.retrievedChunks.length} retrieved chunks`
                                      : `Inspect top-${res.retrievedChunks.length} retrieved chunks (cosine similarity)`}
                                  </span>
                                  {showChunks ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>

                                {showChunks && (
                                  <div className="mt-2.5 space-y-2">
                                    {res.retrievedChunks.map((chunk, idx) => (
                                      <div
                                        key={chunk.chunkId}
                                        className="border border-slate-200 rounded-md bg-white p-3 text-xs"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 mb-1.5">
                                          <div className="flex items-center gap-1.5 font-medium text-slate-800">
                                            <span className="font-mono text-slate-500">
                                              #{idx + 1}
                                            </span>
                                            <span>{chunk.filename}</span>
                                            <span aria-hidden="true" className="text-slate-300">
                                              ·
                                            </span>
                                            <span className="font-mono text-indigo-700 tabular-nums">
                                              Page {chunk.pageNumber}
                                            </span>
                                            <span aria-hidden="true" className="text-slate-300">
                                              ·
                                            </span>
                                            <span className="font-mono text-slate-500 tabular-nums">
                                              {chunk.tokenCount} tokens
                                            </span>
                                          </div>
                                          <span className="font-mono font-medium text-slate-800 tabular-nums">
                                            cosine: {chunk.similarityScore.toFixed(4)}
                                          </span>
                                        </div>
                                        <p className="text-slate-600 leading-relaxed whitespace-pre-wrap max-h-32 overflow-y-auto">
                                          {chunk.text}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
