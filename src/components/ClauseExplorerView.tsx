import React, { useMemo, useState } from 'react';
import { BookOpen, Loader2, Search } from 'lucide-react';
import { searchChunks } from '../api';
import { LegalDocumentRecord, RetrievalMode, RetrievedChunk, RiskLevel } from '../types';

interface ClauseExplorerViewProps {
  document: LegalDocumentRecord;
  onOpenSourcePage: (pageNumber: number, highlight?: string) => void;
}

type SubView = 'clauses' | 'semantic' | 'glossary' | 'pages';

const RISK_LABEL_CLASS: Record<RiskLevel, string> = {
  High: 'text-red-700 font-semibold',
  Medium: 'text-amber-700 font-semibold',
  Low: 'text-emerald-700 font-semibold',
};

export function ClauseExplorerView({ document, onOpenSourcePage }: ClauseExplorerViewProps) {
  const [subView, setSubView] = useState<SubView>('clauses');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [clauseQuery, setClauseQuery] = useState('');

  // Semantic retrieval sandbox state
  const [semanticQuery, setSemanticQuery] = useState('');
  const [topK, setTopK] = useState(5);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<RetrievedChunk[] | null>(null);
  const [searchMode, setSearchMode] = useState<RetrievalMode | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedPage, setSelectedPage] = useState(1);

  const clauses = document.analysis?.clauses ?? [];
  const glossary = document.analysis?.glossary ?? [];

  const filteredClauses = useMemo(() => {
    const q = clauseQuery.trim().toLowerCase();
    return clauses.filter((c) => {
      if (riskFilter !== 'All' && c.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.plainLanguage.toLowerCase().includes(q) ||
        c.exactQuote.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.clauseId.toLowerCase().includes(q)
      );
    });
  }, [clauses, riskFilter, clauseQuery]);

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semanticQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await searchChunks(document.id, semanticQuery.trim(), topK, 0.05);
      setSearchResults(res.chunks);
      setSearchMode(res.mode);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Semantic search failed.');
    } finally {
      setSearching(false);
    }
  };

  const activePage =
    document.pages.find((p) => p.pageNumber === selectedPage) ?? document.pages[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight">
            Clause Explorer & Semantic Index
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Compare original contract wording against plain-language explanations, test vector retrieval, and look up defined legal terms.
          </p>
        </div>
      </div>

      {/* Interactive Segmented Control */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {(
          [
            { id: 'clauses', label: `Clauses (${clauses.length})` },
            { id: 'semantic', label: 'Vector Search Sandbox' },
            { id: 'glossary', label: `Terminology (${glossary.length})` },
            { id: 'pages', label: `Source Pages (${document.pageCount})` },
          ] as Array<{ id: SubView; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubView(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subView === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Analyzed Clauses */}
      {subView === 'clauses' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={clauseQuery}
                onChange={(e) => setClauseQuery(e.target.value)}
                placeholder="Search clauses, topics, or wording..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#162D4D]/20 focus:border-[#162D4D]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200 w-fit">
              {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setRiskFilter(level)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    riskFilter === level
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {level === 'All' ? 'All risks' : `${level} risk`}
                </button>
              ))}
            </div>
          </div>

          {filteredClauses.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
              {clauses.length === 0
                ? 'Run full analysis on this document to generate plain-language clause interpretations.'
                : 'No clauses match your current search or risk filter.'}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {filteredClauses.map((clause, idx) => (
                <article key={`${clause.clauseId}-${idx}`} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className={RISK_LABEL_CLASS[clause.riskLevel]}>
                          {clause.riskLevel} Risk
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{clause.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{clause.clauseId}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                        {clause.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSourcePage(clause.pageNumber, clause.exactQuote)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#162D4D] hover:underline tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Verify on p. {clause.pageNumber}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-1.5">Plain-Language Explanation</p>
                      <p className="text-sm leading-[1.68] text-slate-800">{clause.plainLanguage}</p>
                      <p className="text-xs text-slate-600 mt-2.5">
                        <strong className="text-slate-800 font-semibold">Suggested action:</strong>{' '}
                        {clause.actionRequired}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-1.5">Original Document Quote</p>
                      <blockquote className="text-[13.5px] leading-[1.65] text-slate-600 font-serif bg-slate-50 border border-slate-200 rounded-md p-3.5">
                        “{clause.exactQuote}”
                      </blockquote>
                      <p className="text-xs text-slate-500 mt-2">
                        Why flagged: {clause.riskReason}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Live Semantic Retrieval Sandbox */}
      {subView === 'semantic' && (
        <div className="space-y-5">
          <form onSubmit={handleSemanticSearch} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Clause-Aware Vector Retrieval Debugger
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Inspect how queries match segmented chunks using dense embeddings (`gemini-embedding-2`) combined with BM25 lexical scoring.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={semanticQuery}
                onChange={(e) => setSemanticQuery(e.target.value)}
                placeholder="Try: cancellation penalty, security breach notice, late rent fee..."
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#162D4D]/20 focus:border-[#162D4D]"
              />
              <select
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-700"
                aria-label="Number of retrieved chunks"
              >
                <option value={3}>Top 3 chunks</option>
                <option value={5}>Top 5 chunks</option>
                <option value={8}>Top 8 chunks</option>
              </select>
              <button
                type="submit"
                disabled={searching || !semanticQuery.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#162D4D] hover:bg-[#10223A] rounded-md transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Retrieve
              </button>
            </div>
            {searchError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                {searchError}
              </p>
            )}
          </form>

          {searchResults && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Retrieval mode:{' '}
                  <strong className="text-slate-800">
                    {searchMode === 'hybrid-vector-lexical'
                      ? 'Hybrid Dense Vector + BM25'
                      : 'BM25 Lexical Fallback'}
                  </strong>
                </span>
                <span className="font-mono tabular-nums">{searchResults.length} passages returned</span>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
                {searchResults.map((chunk, i) => (
                  <div key={chunk.id} className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-sm font-semibold text-slate-900">
                        <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                          #{i + 1}
                        </span>
                        {chunk.clauseId} · {chunk.heading}
                      </div>
                      <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
                        <span>Hybrid {chunk.hybridScore.toFixed(3)}</span>
                        <span aria-hidden="true" className="text-slate-300">|</span>
                        <span>Vec {chunk.vectorScore.toFixed(3)}</span>
                        <span aria-hidden="true" className="text-slate-300">|</span>
                        <span>BM25 {chunk.lexicalScore.toFixed(3)}</span>
                        <button
                          type="button"
                          onClick={() => onOpenSourcePage(chunk.pageNumber)}
                          className="text-[#162D4D] font-semibold hover:underline cursor-pointer"
                        >
                          p. {chunk.pageNumber}
                        </button>
                      </div>
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-slate-600 font-serif whitespace-pre-wrap">
                      {chunk.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Legal Terminology Glossary */}
      {subView === 'glossary' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {glossary.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No terminology definitions extracted yet. Run full analysis to generate the glossary.
            </div>
          ) : (
            glossary.map((term, idx) => (
              <div key={idx} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-3">
                  <h3 className="font-display text-base font-semibold text-slate-900">{term.term}</h3>
                  <button
                    type="button"
                    onClick={() => onOpenSourcePage(term.pageNumber)}
                    className="font-mono text-xs text-[#162D4D] hover:underline mt-0.5 tabular-nums cursor-pointer"
                  >
                    Referenced on p. {term.pageNumber}
                  </button>
                </div>
                <div className="md:col-span-5 text-sm leading-relaxed text-slate-700">
                  {term.definition}
                </div>
                <div className="md:col-span-4 text-xs leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-800 block mb-0.5">In this agreement:</span>
                  {term.contextInDocument}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Full Source Page Reader */}
      {subView === 'pages' && activePage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden">
            {document.pages.map((p) => (
              <button
                key={p.pageNumber}
                type="button"
                onClick={() => setSelectedPage(p.pageNumber)}
                className={`w-full px-4 py-3 text-left flex items-center justify-between text-sm transition-colors cursor-pointer ${
                  p.pageNumber === activePage.pageNumber
                    ? 'bg-[#EBF0F6] text-[#162D4D] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="tabular-nums">Page {p.pageNumber}</span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {p.charCount.toLocaleString()} ch
                </span>
              </button>
            ))}
          </div>

          <article className="lg:col-span-9 bg-white border border-slate-200 rounded-lg p-8">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 text-xs text-slate-500">
              <span>{document.fileName}</span>
              <span className="font-mono tabular-nums">
                Page {activePage.pageNumber} of {document.pageCount} · {activePage.usedOcr ? 'OCR' : 'Digital text'}
              </span>
            </div>
            <div className="font-serif text-[15px] leading-[1.8] text-slate-800 whitespace-pre-wrap max-w-[72ch]">
              {activePage.text}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
