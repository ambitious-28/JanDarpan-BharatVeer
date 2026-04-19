import { Link, useNavigate } from 'react-router-dom';
import { adminClient } from '../../api/adminClient';

export function AdminDashboardPage() {
  const navigate = useNavigate();

  const logout = async () => {
    await adminClient.logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <button onClick={logout} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">
          Logout
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/moderators" className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800">
          Moderators
        </Link>
        <Link to="/admin/applications" className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800">
          Applications
        </Link>
        <Link to="/admin/polls" className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800">
          Polls
        </Link>
        <Link to="/admin/audit" className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800">
          Audit Log
        </Link>
      </div>
    </section>
  );
}
