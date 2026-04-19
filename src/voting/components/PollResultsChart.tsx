import type { PollResults } from '../types';

function parseChoiceLabel(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    if (parsed.selected) {
      return Array.isArray(parsed.selected) ? parsed.selected.join(', ') : String(parsed.selected);
    }
    if (parsed.rating !== undefined) {
      return `Rating ${parsed.rating}`;
    }
  } catch {
    return raw;
  }
  return raw;
}

export function PollResultsChart({ results }: { results: PollResults }) {
  const max = Math.max(1, ...results.counts.map((item) => item.count));
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="text-base font-semibold text-slate-900">Results</h3>
      <p className="mt-1 text-xs text-slate-500">Total votes: {results.totalVotes}</p>
      <div className="mt-3 space-y-3">
        {results.counts.map((item) => {
          const width = Math.max(6, (item.count / max) * 100);
          return (
            <div key={item.key}>
              <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                <span>{parseChoiceLabel(item.key)}</span>
                <span>{item.count}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200">
                <div className="h-2 rounded-full bg-blue-600" style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
