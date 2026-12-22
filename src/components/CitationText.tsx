import React from 'react';

interface CitationTextProps {
  text: string;
  onCitationClick?: (pageNumber: number) => void;
  className?: string;
}

const CITATION_REGEX = /\[Page\s+(\d+)(?:,\s*[^\]]+)?\]/gi;

/**
 * XSS-safe renderer that turns inline [Page X, §Y] markers into clickable source page buttons.
 */
export function CitationText({ text, onCitationClick, className = '' }: CitationTextProps) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  CITATION_REGEX.lastIndex = 0;

  while ((match = CITATION_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const pageNum = Number(match[1]);
    const label = match[0].slice(1, -1);
    if (onCitationClick && pageNum > 0) {
      parts.push(
        <button
          key={`${match.index}-${pageNum}`}
          type="button"
          onClick={() => onCitationClick(pageNum)}
          className="inline-flex items-center mx-0.5 px-1.5 py-0.5 rounded bg-[#EBF0F6] hover:bg-[#DAE4F0] text-[#162D4D] font-mono text-[11px] font-medium tabular-nums transition-colors cursor-pointer align-baseline"
          title={`Open source page ${pageNum}`}
        >
          {label}
        </button>
      );
    } else {
      parts.push(
        <span
          key={`${match.index}-${pageNum}`}
          className="font-mono text-[11px] text-[#162D4D] tabular-nums"
        >
          [{label}]
        </span>
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <span className={className}>{parts}</span>;
}
