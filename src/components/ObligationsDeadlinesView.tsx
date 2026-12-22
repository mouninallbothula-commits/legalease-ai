import { useMemo, useState } from 'react';
import { LegalDocumentRecord } from '../types';

interface ObligationsDeadlinesViewProps {
  document: LegalDocumentRecord;
  onOpenSourcePage: (pageNumber: number) => void;
}

export function ObligationsDeadlinesView({
  document,
  onOpenSourcePage,
}: ObligationsDeadlinesViewProps) {
  const obligations = document.analysis?.obligations ?? [];
  const deadlines = document.analysis?.deadlines ?? [];

  const partyOptions = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const o of obligations) set.add(o.party);
    return Array.from(set);
  }, [obligations]);

  const [selectedParty, setSelectedParty] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');

  const filteredObligations = obligations.filter(
    (o) => selectedParty === 'All' || o.party === selectedParty
  );
  const filteredDeadlines = deadlines.filter(
    (d) => urgencyFilter === 'All' || d.urgency === urgencyFilter
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight">
          Party Obligations & Deadline Tracker
        </h1>
        <p className="text-[15px] text-slate-600 mt-1">
          Every responsibility and notice rule mapped by owner, trigger condition, and verifiable source page.
        </p>
      </div>

      {/* Party-wise Obligations */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Party-Wise Obligations
          </h2>
          {partyOptions.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200 w-fit">
              {partyOptions.map((party) => (
                <button
                  key={party}
                  type="button"
                  onClick={() => setSelectedParty(party)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    selectedParty === party
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {party}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-3 whitespace-nowrap">Responsible Party</th>
                <th className="px-4 py-3">Obligation</th>
                <th className="px-4 py-3">Condition / Scope</th>
                <th className="px-4 py-3 whitespace-nowrap">Priority</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Citation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredObligations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500 text-sm">
                    {obligations.length === 0
                      ? 'Run document analysis to extract party-wise obligations.'
                      : 'No obligations match the selected party.'}
                  </td>
                </tr>
              ) : (
                filteredObligations.map((ob) => (
                  <tr key={ob.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {ob.party}
                    </td>
                    <td className="px-4 py-3.5 text-slate-800 leading-relaxed min-w-[240px]">
                      {ob.obligation}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 leading-relaxed min-w-[180px]">
                      {ob.condition}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span
                        className={
                          ob.priority === 'Critical'
                            ? 'text-red-700 font-semibold'
                            : ob.priority === 'Conditional'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-600 font-medium'
                        }
                      >
                        {ob.priority}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenSourcePage(ob.pageNumber)}
                        className="font-mono text-xs text-[#162D4D] hover:underline tabular-nums cursor-pointer"
                      >
                        p. {ob.pageNumber}, {ob.clauseId}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deadlines & Notice Rules */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Deadlines & Notice Schedule
          </h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200 w-fit">
            {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setUrgencyFilter(level)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  urgencyFilter === level
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {level === 'All' ? 'All urgency' : `${level}`}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Deadline Event</th>
                <th className="px-4 py-3 whitespace-nowrap">Window / Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Owner</th>
                <th className="px-4 py-3">Consequence if Missed</th>
                <th className="px-4 py-3 whitespace-nowrap">Urgency</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Citation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredDeadlines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500 text-sm">
                    {deadlines.length === 0
                      ? 'Run document analysis to extract deadlines and notice rules.'
                      : 'No deadlines match the selected urgency level.'}
                  </td>
                </tr>
              ) : (
                filteredDeadlines.map((dl) => (
                  <tr key={dl.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-5 py-3.5 min-w-[200px]">
                      <div className="font-semibold text-slate-900">{dl.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{dl.triggerEvent}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                      {dl.timeframe}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {dl.party}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 leading-relaxed min-w-[220px]">
                      {dl.consequence}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span
                        className={
                          dl.urgency === 'High'
                            ? 'text-red-700 font-semibold'
                            : dl.urgency === 'Medium'
                              ? 'text-amber-700 font-semibold'
                              : 'text-emerald-700 font-medium'
                        }
                      >
                        {dl.urgency}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenSourcePage(dl.pageNumber)}
                        className="font-mono text-xs text-[#162D4D] hover:underline tabular-nums cursor-pointer"
                      >
                        p. {dl.pageNumber}, {dl.clauseId}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
