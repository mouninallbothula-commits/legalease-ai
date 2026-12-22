import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { LegalDocumentRecord } from '../types';

interface OverviewViewProps {
  document: LegalDocumentRecord;
  analyzing: boolean;
  onRunAnalysis: () => Promise<void>;
  onOpenSourcePage: (pageNumber: number, highlight?: string) => void;
  onNavigate: (tab: string) => void;
}

export function OverviewView({
  document,
  analyzing,
  onRunAnalysis,
  onOpenSourcePage,
  onNavigate,
}: OverviewViewProps) {
  const analysis = document.analysis;

  if (!analysis) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center max-w-2xl mx-auto mt-8">
        <p className="text-xs font-medium text-slate-500">
          {document.fileName} · {document.pageCount} pages · {document.chunks.length} chunks indexed
        </p>
        <h2 className="font-display text-2xl font-semibold text-slate-900 mt-2">
          Ready to Analyze This Document
        </h2>
        <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
          Generate a plain-language executive summary, clause-by-clause risk assessment, terminology glossary, party obligations, and deadline schedule grounded directly in the extracted pages.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors disabled:opacity-60 cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Document...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Run Full Analysis
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('qa')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
          >
            Ask a Question
          </button>
        </div>
      </div>
    );
  }

  const highCount = analysis.clauses.filter((c) => c.riskLevel === 'High').length;
  const medCount = analysis.clauses.filter((c) => c.riskLevel === 'Medium').length;
  const lowCount = analysis.clauses.filter((c) => c.riskLevel === 'Low').length;
  const totalClauses = Math.max(1, analysis.clauses.length);
  const highDeadlines = analysis.deadlines.filter((d) => d.urgency === 'High');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            {analysis.documentType}
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="font-mono tabular-nums">{document.pageCount} pages</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span className="font-mono tabular-nums">{document.wordCount.toLocaleString()} words</span>
            {document.usedOcr && (
              <>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>OCR extracted</span>
              </>
            )}
          </p>
          <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight mt-1">
            {document.title}
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRunAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Refresh Analysis
          </button>
          <button
            type="button"
            onClick={() => onNavigate('qa')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Ask Grounded Q&A
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Metadata Strip — clean single-level horizontal grid separated by hairlines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs text-slate-500">Effective Date</p>
          <p className="text-sm font-semibold text-slate-900 mt-1 tabular-nums">{analysis.effectiveDate}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Governing Law</p>
          <p className="text-sm font-semibold text-slate-900 mt-1 leading-snug">{analysis.governingLaw}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Term & Value</p>
          <p className="text-sm font-semibold text-slate-900 mt-1 leading-snug">{analysis.termSummary}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Key Deadlines</p>
          <p className="text-sm font-semibold text-slate-900 mt-1 tabular-nums">
            {analysis.deadlines.length} tracked ({highDeadlines.length} high urgency)
          </p>
        </div>
      </div>

      {/* Two-Column Executive Overview + Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="font-display text-xl font-semibold text-slate-900">Executive Summary</h2>
            <p className="text-[15px] leading-[1.7] text-slate-700 mt-3 max-w-[70ch]">
              {analysis.executiveSummary}
            </p>
            <div className="mt-5 pt-5 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">Overall Risk Assessment</h3>
              <p className="text-sm leading-relaxed text-slate-600 mt-1.5 max-w-[70ch]">
                {analysis.riskOverview}
              </p>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Top Review Concerns
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('clauses')}
                className="text-xs font-medium text-[#162D4D] hover:underline cursor-pointer whitespace-nowrap"
              >
                Inspect all clauses
              </button>
            </div>
            <ol className="mt-4 divide-y divide-slate-100">
              {analysis.topConcerns.map((concern, idx) => (
                <li key={idx} className="py-3 flex gap-3.5 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs text-slate-400 tabular-nums pt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{concern}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="lg:col-span-4 space-y-6">
          {/* Risk Distribution Visual */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Clause Risk Profile
            </h2>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {analysis.clauses.length} clauses interpreted
            </p>

            {/* Stacked Proportional Bar */}
            <div className="flex h-2.5 w-full rounded overflow-hidden bg-slate-100 mt-4">
              {highCount > 0 && (
                <div
                  className="bg-red-700"
                  style={{ width: `${(highCount / totalClauses) * 100}%` }}
                  title={`${highCount} High Risk`}
                />
              )}
              {medCount > 0 && (
                <div
                  className="bg-amber-600"
                  style={{ width: `${(medCount / totalClauses) * 100}%` }}
                  title={`${medCount} Medium Risk`}
                />
              )}
              {lowCount > 0 && (
                <div
                  className="bg-emerald-700"
                  style={{ width: `${(lowCount / totalClauses) * 100}%` }}
                  title={`${lowCount} Low Risk`}
                />
              )}
            </div>

            <div className="mt-4 divide-y divide-slate-100 text-sm tabular-nums">
              <div className="py-2 flex items-center justify-between">
                <span className="text-red-700 font-medium">High Risk Clauses</span>
                <span className="font-mono font-semibold text-slate-900">{highCount}</span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-amber-700 font-medium">Medium Risk Clauses</span>
                <span className="font-mono font-semibold text-slate-900">{medCount}</span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-emerald-700 font-medium">Low Risk Clauses</span>
                <span className="font-mono font-semibold text-slate-900">{lowCount}</span>
              </div>
            </div>
          </section>

          {/* Parties */}
          <section className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Parties Identified
            </h2>
            <div className="mt-3 divide-y divide-slate-100">
              {analysis.parties.map((party, i) => (
                <div key={i} className="py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{party.name}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{party.role}</p>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">{party.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Urgent Deadlines Peek */}
          {highDeadlines.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Critical Deadlines
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('obligations')}
                  className="text-xs font-medium text-[#162D4D] hover:underline cursor-pointer whitespace-nowrap"
                >
                  View all
                </button>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {highDeadlines.slice(0, 4).map((dl) => (
                  <div key={dl.id} className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{dl.label}</span>
                      <button
                        type="button"
                        onClick={() => onOpenSourcePage(dl.pageNumber)}
                        className="font-mono text-[11px] text-[#162D4D] hover:underline tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        p. {dl.pageNumber}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{dl.timeframe} · {dl.party}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
        LegalEase AI provides plain-language interpretation grounded in the uploaded document text for educational and review assistance only; it does not constitute legal advice.
      </p>
    </div>
  );
}
