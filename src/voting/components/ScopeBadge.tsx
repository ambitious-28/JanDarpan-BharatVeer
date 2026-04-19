import type { PollScopeType } from '../types';

const labelMap: Record<PollScopeType, string> = {
  all_delhi: 'All Delhi',
  all_india: 'All India',
  constituencies: 'Targeted Constituencies',
};

export function ScopeBadge({ scopeType }: { scopeType: PollScopeType }) {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
      {labelMap[scopeType]}
    </span>
  );
}
