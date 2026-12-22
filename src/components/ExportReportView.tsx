import { useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { downloadReport } from '../api';
import { LegalDocumentRecord, ReportExportOptions } from '../types';

interface ExportReportViewProps {
  document: LegalDocumentRecord;
  onNotify: (msg: string, tone?: 'ok' | 'error') => void;
}

const FORMAT_OPTIONS: Array<{
  id: 'pdf' | 'docx' | 'txt';
  title: string;
  description: string;
}> = [
  {
    id: 'pdf',
    title: 'PDF Briefing (.pdf)',
    description: 'Formatted, print-ready document with page numbers, risk labels, and citations.',
  },
  {
    id: 'docx',
    title: 'Word Document (.docx)',
    description: 'Editable report with structured tables for obligations, deadlines, and clauses.',
  },
  {
    id: 'txt',
    title: 'Plain Text (.txt)',
    description: 'Lightweight portable audit brief compatible with any editor or archive system.',
  },
];

export function ExportReportView({ document, onNotify }: ExportReportViewProps) {
  const [options, setOptions] = useState<ReportExportOptions>({
    format: 'pdf',
    includeExecutiveSummary: true,
    includeRiskClauses: true,
    includeObligations: true,
    includeDeadlines: true,
    includeGlossary: true,
    includeQaTranscript: document.qaHistory.length > 0,
    includeEvaluation: Boolean(document.evaluationReport),
  });
  const [downloading, setDownloading] = useState(false);

  const toggle = (key: keyof Omit<ReportExportOptions, 'format'>) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const safeBase = document.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_') || 'LegalEase_Report';
      await downloadReport(document.id, options, safeBase);
      onNotify(`Downloaded ${options.format.toUpperCase()} report for ${document.title}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to generate report.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const a = document.analysis;

  const sectionItems: Array<{
    key: keyof Omit<ReportExportOptions, 'format'>;
    label: string;
    detail: string;
    available: boolean;
  }> = [
    {
      key: 'includeExecutiveSummary',
      label: 'Executive Summary & Parties',
      detail: a ? `${a.parties.length} parties, ${a.topConcerns.length} key concerns` : 'Run analysis first',
      available: Boolean(a),
    },
    {
      key: 'includeRiskClauses',
      label: 'Plain-Language Clauses & Risk Levels',
      detail: a ? `${a.clauses.length} clauses with source quotes` : 'Run analysis first',
      available: Boolean(a && a.clauses.length > 0),
    },
    {
      key: 'includeObligations',
      label: 'Party-Wise Obligations Table',
      detail: a ? `${a.obligations.length} mapped responsibilities` : 'Run analysis first',
      available: Boolean(a && a.obligations.length > 0),
    },
    {
      key: 'includeDeadlines',
      label: 'Deadlines & Notice Timeline',
      detail: a ? `${a.deadlines.length} tracked notice rules` : 'Run analysis first',
      available: Boolean(a && a.deadlines.length > 0),
    },
    {
      key: 'includeGlossary',
      label: 'Legal Terminology Glossary',
      detail: a ? `${a.glossary.length} defined terms` : 'Run analysis first',
      available: Boolean(a && a.glossary.length > 0),
    },
    {
      key: 'includeQaTranscript',
      label: 'Grounded Q&A Transcript',
      detail:
        document.qaHistory.length > 0
          ? `${Math.ceil(document.qaHistory.length / 2)} answered question(s)`
          : 'No Q&A turns recorded yet',
      available: document.qaHistory.length > 0,
    },
    {
      key: 'includeEvaluation',
      label: 'Groundedness Evaluation Summary',
      detail: document.evaluationReport
        ? `${document.evaluationReport.passedCases}/${document.evaluationReport.totalCases} checks passed`
        : 'Not evaluated yet',
      available: Boolean(document.evaluationReport),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight">
          Export Analysis Report
        </h1>
        <p className="text-[15px] text-slate-600 mt-1">
          Generate a downloadable legal briefing in PDF, DOCX, or TXT format containing the exact sections and verifiable citations you select.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">1. Choose Output Format</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {FORMAT_OPTIONS.map((fmt) => {
                const active = options.format === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, format: fmt.id }))}
                    className={`text-left p-4 rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#162D4D] bg-[#EBF0F6]/60'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className={`text-sm font-semibold ${active ? 'text-[#162D4D]' : 'text-slate-900'}`}>
                      {fmt.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{fmt.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">2. Select Report Sections</h2>
            <div className="divide-y divide-slate-100">
              {sectionItems.map((item) => (
                <label
                  key={item.key}
                  className={`py-3 flex items-start gap-3 ${
                    item.available ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.available && options[item.key]}
                    disabled={!item.available}
                    onChange={() => toggle(item.key)}
                    className="mt-1 rounded border-slate-300 text-[#162D4D] focus:ring-[#162D4D]"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{item.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{item.detail}</p>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-[#162D4D] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Report Target</p>
                <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                  {document.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {document.fileName} · {document.pageCount} pages
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Selected format</span>
                <span className="font-mono font-semibold text-slate-900 uppercase">{options.format}</span>
              </div>
              <div className="flex justify-between">
                <span>Sections included</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {sectionItems.filter((s) => s.available && options[s.key]).length} of {sectionItems.length}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors disabled:opacity-60 cursor-pointer"
            >
              {downloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating {options.format.toUpperCase()}...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Download {options.format.toUpperCase()} Report
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Every exported report includes an informational disclaimer and preserves page & clause references for independent verification.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
