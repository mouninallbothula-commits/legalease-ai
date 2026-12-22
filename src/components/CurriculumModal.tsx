import { X } from 'lucide-react';

interface CurriculumModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

const OBJECTIVES = [
  {
    num: '01',
    title: 'Analyze Legal Document Requirements & Challenges',
    description:
      'Multi-format ingestion handling digital PDFs, scanned documents via OCR, DOCX, TXT, and photographed legal notices, with explicit safeguards against missed deadlines and hallucinated text.',
    skills: 'Generative AI · LLMs · Natural Language Processing',
    tab: 'documents',
    cta: 'Open Documents',
  },
  {
    num: '02',
    title: 'Design Semantic Processing & RAG Architecture',
    description:
      'Clause-aware segmentation preserving section identifiers and exact page numbers, paired with dense vector embeddings (gemini-embedding-2) and hybrid cosine + BM25 retrieval.',
    skills: 'Prompt Engineering · Critical Thinking',
    tab: 'clauses',
    cta: 'Inspect Clauses & Search',
  },
  {
    num: '03',
    title: 'Develop AI-Powered Legal Analysis Capabilities',
    description:
      'Automated plain-language simplification, legal terminology glossary, party-wise obligation mapping, deadline tracking, risk classification, and grounded conversational Q&A.',
    skills: 'Full-Stack AI · Vertex / Gemini · Solution Design',
    tab: 'overview',
    cta: 'View Contract Analysis',
  },
  {
    num: '04',
    title: 'Evaluate Grounded Responses & Legal Accuracy',
    description:
      'Automated 5-case evaluation harness testing factual retrieval, numeric deadline extraction, terminology context, out-of-context refusal, and adversarial prompt-injection resistance.',
    skills: 'AI Ethics & Governance · Problem Solving · Business Acumen',
    tab: 'evaluate',
    cta: 'Run Evaluation Lab',
  },
  {
    num: '05',
    title: 'Integrate Dashboard & Multi-Format Reporting',
    description:
      'Complete end-to-end interactive workspace connecting document upload, grounded reasoning, citation inspection, and downloadable PDF, DOCX, and TXT reports.',
    skills: 'System Integration · Document Automation',
    tab: 'export',
    cta: 'Export Report',
  },
];

export function CurriculumModal({ open, onClose, onNavigate }: CurriculumModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Course curriculum map"
    >
      <div
        className="w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Course Curriculum Roadmap</p>
            <h2 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
              Five Objectives Mapped to This Platform
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Close curriculum guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto legal-scroll divide-y divide-slate-200">
          {OBJECTIVES.map((obj) => (
            <div key={obj.num} className="px-6 py-5">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  <span className="font-mono text-slate-400 mr-2 tabular-nums">{obj.num}.</span>
                  {obj.title}
                </h3>
              </div>
              <p className="text-[13.5px] leading-relaxed text-slate-600 mt-2">{obj.description}</p>
              <div className="flex items-center justify-between gap-4 mt-3 pt-1">
                <span className="text-xs text-slate-500">{obj.skills}</span>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(obj.tab);
                    onClose();
                  }}
                  className="text-xs font-medium text-[#162D4D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {obj.cta}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
