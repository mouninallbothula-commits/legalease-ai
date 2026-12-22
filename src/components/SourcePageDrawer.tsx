import { ChevronLeft, ChevronRight, FileText, X } from 'lucide-react';
import { LegalDocumentRecord } from '../types';

interface SourcePageDrawerProps {
  document: LegalDocumentRecord | null;
  pageNumber: number | null;
  highlightQuote?: string;
  onClose: () => void;
  onChangePage: (page: number) => void;
}

export function SourcePageDrawer({
  document,
  pageNumber,
  highlightQuote,
  onClose,
  onChangePage,
}: SourcePageDrawerProps) {
  if (!document || pageNumber === null) return null;
  const page = document.pages.find((p) => p.pageNumber === pageNumber) ?? document.pages[0];
  if (!page) return null;

  const renderHighlighted = (content: string) => {
    if (!highlightQuote || highlightQuote.trim().length < 12) return content;
    const probe = highlightQuote.trim().slice(0, 60).toLowerCase();
    const idx = content.toLowerCase().indexOf(probe);
    if (idx === -1) return content;
    const end = Math.min(content.length, idx + highlightQuote.trim().length);
    return (
      <>
        {content.slice(0, idx)}
        <mark className="bg-amber-100 text-slate-900 rounded px-0.5">{content.slice(idx, end)}</mark>
        {content.slice(end)}
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Source document page viewer"
    >
      <div
        className="w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{document.fileName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                Page {page.pageNumber} of {document.pageCount}
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-900 truncate mt-0.5">
              Verified Source Excerpt
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Close source viewer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums">{page.charCount.toLocaleString()} characters</span>
            <span aria-hidden="true">·</span>
            <span>{page.usedOcr ? 'Extracted via OCR' : 'Digital text extraction'}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangePage(Math.max(1, page.pageNumber - 1))}
              disabled={page.pageNumber <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => onChangePage(Math.min(document.pageCount, page.pageNumber + 1))}
              disabled={page.pageNumber >= document.pageCount}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto legal-scroll p-8 bg-[#F8F9FB]">
          <article className="bg-white border border-slate-200 rounded-lg p-8 text-[14.5px] leading-[1.75] text-slate-800 whitespace-pre-wrap font-serif">
            {renderHighlighted(page.text)}
          </article>
        </div>
      </div>
    </div>
  );
}
