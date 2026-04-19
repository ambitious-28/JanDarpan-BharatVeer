import { Navigate, useLocation } from 'react-router-dom';
import { useAdminSession } from '../hooks/useAdminSession';
import { useModeratorSession } from '../hooks/useModeratorSession';
import { useVoterSessionContext } from '../contexts/VoterSessionContext';

type Role = 'voter' | 'moderator' | 'admin';

export function ProtectedRoute({ role, children }: { role: Role; children: JSX.Element }) {
  if (role === 'voter') {
    return <VoterProtected>{children}</VoterProtected>;
  }
  if (role === 'moderator') {
    return <ModeratorProtected>{children}</ModeratorProtected>;
  }
  return <AdminProtected>{children}</AdminProtected>;
}

function VoterProtected({ children }: { children: JSX.Element }) {
  const location = useLocation();
  const voter = useVoterSessionContext();
  if (voter.loading) return <div className="p-6 text-sm text-slate-600">Checking voter session...</div>;
  if (!voter.isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/polls/verify?next=${next}`} replace />;
  }
  return children;
}

function ModeratorProtected({ children }: { children: JSX.Element }) {
  const moderator = useModeratorSession();
  if (moderator.loading) return <div className="p-6 text-sm text-slate-600">Checking moderator session...</div>;
  if (!moderator.isAuthenticated) {
    return <Navigate to="/moderator/login" replace />;
  }
  return children;
}

function AdminProtected({ children }: { children: JSX.Element }) {
  const admin = useAdminSession();
  if (admin.loading) return <div className="p-6 text-sm text-slate-600">Checking admin session...</div>;
  if (!admin.isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}
