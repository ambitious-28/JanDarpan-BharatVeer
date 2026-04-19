import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminClient, type ModeratorRow } from '../../api/adminClient';

export function AdminModeratorsPage() {
  const [rows, setRows] = useState<ModeratorRow[]>([]);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminClient.listModerators();
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load moderators');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const invite = async () => {
    setMessage('');
    setError('');
    try {
      const data = await adminClient.inviteModerator(email);
      setMessage(`Invite created: ${data.inviteLink}`);
      setEmail('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to invite moderator');
    }
  };

  const revoke = async (id: string) => {
    await adminClient.revokeModerator(id, 'Revoked by admin');
    await load();
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link to="/admin" className="text-sm font-medium text-blue-700">← Back to admin</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Moderators</h1>
      <div className="mt-3 flex gap-2">
        <input className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2" placeholder="Invite by email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button onClick={invite} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
          Invite
        </button>
      </div>
      {message ? <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 break-all">{message}</div> : null}
      {error ? <div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
      {loading ? <div className="mt-3 rounded-lg bg-white p-3 text-sm text-slate-600">Loading...</div> : null}

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-slate-100">
                <td className="px-3 py-2">{row.email}</td>
                <td className="px-3 py-2">{row.full_name || '-'}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className="px-3 py-2">
                  {row.status !== 'revoked' ? (
                    <button onClick={() => revoke(row.id)} className="text-xs font-semibold text-rose-700">
                      Revoke
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">Revoked</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
