import type { PollResults } from '../types';

export function PollDemographicsBreakdown({ results }: { results: PollResults }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-base font-semibold text-slate-900">Demographic Breakdown</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="py-2">Age</th>
              <th className="py-2">Gender</th>
              <th className="py-2">Constituency</th>
              <th className="py-2">Choice</th>
              <th className="py-2">Count</th>
            </tr>
          </thead>
          <tbody>
            {results.demographics.map((row, index) => (
              <tr key={`${row.age_range}-${row.gender}-${row.constituency_id}-${row.choice_key}-${index}`} className="border-b border-slate-100">
                <td className="py-2">{row.age_range}</td>
                <td className="py-2 capitalize">{row.gender}</td>
                <td className="py-2">{row.constituency_id ?? 'N/A'}</td>
                <td className="py-2 font-mono text-xs">{row.choice_key}</td>
                <td className="py-2 font-semibold">{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
