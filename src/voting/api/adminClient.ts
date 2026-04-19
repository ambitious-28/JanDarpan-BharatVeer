import type { AuditLogRow, Poll } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';

type ApiEnvelope<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !payload || payload.ok === false) {
    const message = payload && 'error' in payload ? payload.error.message : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload.data;
}

export type ModeratorRow = {
  id: string;
  email: string;
  full_name: string | null;
  designation: string | null;
  ministry: string | null;
  status: string;
  invited_by: string | null;
  created_at: string;
  activated_at: string | null;
};

export type ModeratorApplicationRow = {
  id: string;
  email: string;
  full_name: string;
  designation: string;
  ministry: string | null;
  notes: string | null;
  status: string;
  reviewed_by: string | null;
  review_reason: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export const adminClient = {
  login(input: { email: string; password: string }): Promise<{ id: string; email: string }> {
    return apiRequest('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  logout(): Promise<{ ok: true }> {
    return apiRequest('/api/admin/logout', { method: 'POST' });
  },

  inviteModerator(email: string): Promise<{ inviteLink: string }> {
    return apiRequest('/api/admin/moderators/invite', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  listModerators(status?: string): Promise<ModeratorRow[]> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/api/admin/moderators${suffix}`);
  },

  revokeModerator(id: string, reason?: string): Promise<ModeratorRow> {
    return apiRequest(`/api/admin/moderators/${id}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  listApplications(status?: string): Promise<ModeratorApplicationRow[]> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/api/admin/applications${suffix}`);
  },

  approveApplication(id: string): Promise<{ moderatorId: string; inviteLink: string }> {
    return apiRequest(`/api/admin/applications/${id}/approve`, {
      method: 'POST',
    });
  },

  rejectApplication(id: string, reason: string): Promise<{ id: string; status: string }> {
    return apiRequest(`/api/admin/applications/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  listPolls(): Promise<Poll[]> {
    return apiRequest('/api/admin/polls');
  },

  removePoll(id: string, reason?: string): Promise<{ id: string; status: string }> {
    return apiRequest(`/api/admin/polls/${id}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason }),
    });
  },

  listAuditLog(input?: {
    action?: string;
    actor_id?: string;
    from?: string;
    to?: string;
    page?: number;
    page_size?: number;
  }): Promise<{ rows: AuditLogRow[]; pagination: { page: number; page_size: number; total: number; total_pages: number } }> {
    const params = new URLSearchParams();
    if (input?.action) params.set('action', input.action);
    if (input?.actor_id) params.set('actor_id', input.actor_id);
    if (input?.from) params.set('from', input.from);
    if (input?.to) params.set('to', input.to);
    if (input?.page) params.set('page', String(input.page));
    if (input?.page_size) params.set('page_size', String(input.page_size));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/api/admin/audit-log${suffix}`);
  },
};
