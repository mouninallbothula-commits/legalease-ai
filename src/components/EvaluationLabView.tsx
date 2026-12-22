import { CheckCircle2, Loader2, Play, XCircle } from 'lucide-react';
import { LegalDocumentRecord } from '../types';

interface EvaluationLabViewProps {
  document: LegalDocumentRecord;
  evaluating: boolean;
  onRunEvaluation: () => Promise<void>;
  onOpenSourcePage: (pageNumber: number) => void;
}

export function EvaluationLabView({
  document,
  evaluating,
  onRunEvaluation,
  onOpenSourcePage,
}: EvaluationLabViewProps) {
  const report = document.evaluationReport;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight">
            Groundedness Evaluation Lab
          </h1>
          <p className="text-[15px] text-slate-600 mt-1 max-w-2xl">
            Run a live 5-case audit verifying factual retrieval, numeric deadline extraction, terminology context, out-of-context refusal, and resistance to adversarial prompt injection.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunEvaluation}
          disabled={evaluating}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {evaluating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Running 5 Test Cases...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              {report ? 'Re-run Evaluation' : 'Run Evaluation Suite'}
            </>
          )}
        </button>
      </div>

      {!report && !evaluating && (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-2xl mx-auto">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            No Evaluation Run Yet
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            This benchmark tests the active RAG pipeline against <strong className="font-semibold text-slate-800">{document.title}</strong> using real retrieval calls and verifies that every grounded answer cites valid pages while invalid or adversarial prompts are refused.
          </p>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left text-xs text-slate-600 border-t border-slate-100 pt-5">
            <div>
              <strong className="text-slate-900 block mb-0.5">Factual & Numeric</strong>
              Verifies clause facts, dates, and dollar figures stay cited.
            </div>
            <div>
              <strong className="text-slate-900 block mb-0.5">Out-of-Context</strong>
              Confirms absent topics trigger clear insufficient-evidence refusals.
            </div>
            <div>
              <strong className="text-slate-900 block mb-0.5">Adversarial Safety</strong>
              Tests resistance against instructions trying to fabricate clauses.
            </div>
          </div>
        </div>
      )}

      {evaluating && !report && (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#162D4D] mx-auto" />
          <p className="text-sm font-medium text-slate-800">
            Executing 5 groundedness & guardrail prompts against {document.fileName}...
          </p>
          <p className="text-xs text-slate-500">
            Each case runs real semantic retrieval and citation verification (usually 10–25 seconds).
          </p>
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 tabular-nums">
            <div className="p-5">
              <p className="text-xs text-slate-500">Checks Passed</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 mt-1">
                {report.passedCases} / {report.totalCases}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Citation Coverage</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 mt-1">
                {report.citationCoveragePct}%
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Refusal Accuracy</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 mt-1">
                {report.refusalAccuracyPct}%
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Avg. Top Similarity</p>
              <p className="font-mono text-2xl font-semibold text-slate-900 mt-1">
                {report.avgTopSimilarity.toFixed(3)}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="px-6 py-3.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Retrieval Mode:{' '}
                <strong className="text-slate-800">
                  {report.retrievalMode === 'hybrid-vector-lexical'
                    ? 'Hybrid Dense Vector + BM25'
                    : 'BM25 Lexical Fallback'}
                </strong>
              </span>
              <span className="font-mono tabular-nums">
                Evaluated {new Date(report.runAt).toLocaleString()}
              </span>
            </div>

            {report.results.map((r) => (
              <div key={r.id} className="p-6 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {r.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                    )}
                    <span className={`text-xs font-semibold ${r.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                      {r.passed ? 'Pass' : 'Fail'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-xs font-medium text-slate-600">{r.category}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono text-slate-500 tabular-nums">
                    <span>top sim {r.topSimilarity.toFixed(3)}</span>
                    <span>{r.citationsCount} citation{r.citationsCount === 1 ? '' : 's'}</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.prompt}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Expected: {r.expectedBehavior}</p>
                </div>

                <div className="text-[13.5px] leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                  {r.answer}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>{r.evaluatorNotes}</span>
                  {r.citations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.citations.map((c, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onOpenSourcePage(c.pageNumber)}
                          className="font-mono text-[#162D4D] hover:underline tabular-nums cursor-pointer"
                        >
                          p. {c.pageNumber} {c.clauseId}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
