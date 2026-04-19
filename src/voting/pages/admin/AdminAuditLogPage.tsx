import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminClient } from '../../api/adminClient';
import type { AuditLogRow } from '../../types';

export function AdminAuditLogPage() {
  const [rows, setRows] = useState<AuditLogRow[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      const data = await adminClient.listAuditLog({ action: actionFilter || undefined, page: 1, page_size: 50 });
      setRows(data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit log');
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link to="/admin" className="text-sm font-medium text-blue-700">← Back to admin</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Audit Log</h1>

      <div className="mt-3 flex gap-2">
        <input
          className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2"
          placeholder="Filter by action"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        />
        <button onClick={load} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Apply
        </button>
      </div>

      {error ? <div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Target</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-slate-100">
                <td className="px-3 py-2">{new Date(row.created_at).toLocaleString()}</td>
                <td className="px-3 py-2">{row.actor_role}</td>
                <td className="px-3 py-2">{row.action}</td>
                <td className="px-3 py-2">{row.target_id || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
