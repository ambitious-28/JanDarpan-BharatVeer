import type { Poll, PollQuestionType, PollScopeType, PollVisibility } from '../types';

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

export const moderatorClient = {
  apply(input: {
    email: string;
    full_name: string;
    designation: string;
    ministry?: string;
    notes?: string;
  }): Promise<{ applicationId: string }> {
    return apiRequest('/api/moderator/apply', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  login(input: { email: string; password: string }): Promise<{ id: string; email: string }> {
    return apiRequest('/api/moderator/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  acceptInvite(input: {
    inviteToken: string;
    password: string;
    full_name?: string;
    designation: string;
    ministry?: string;
  }): Promise<{ id: string; email: string; full_name: string | null }> {
    return apiRequest('/api/moderator/accept-invite', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  logout(): Promise<{ ok: true }> {
    return apiRequest('/api/moderator/logout', { method: 'POST' });
  },

  getOwnPolls(): Promise<Poll[]> {
    return apiRequest('/api/moderator/polls');
  },

  getOwnPoll(id: string): Promise<Poll> {
    return apiRequest(`/api/moderator/polls/${id}`);
  },

  createPoll(input: {
    title: string;
    description?: string;
    question_type: PollQuestionType;
    options: unknown;
    scope_type: PollScopeType;
    scope_constituency_ids?: number[];
    results_visibility: PollVisibility;
    starts_at: string;
    ends_at: string;
  }): Promise<Poll> {
    return apiRequest('/api/moderator/polls', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updatePoll(id: string, input: { title?: string; description?: string; ends_at?: string }): Promise<Poll> {
    return apiRequest(`/api/moderator/polls/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  deletePoll(id: string): Promise<{ ok: true }> {
    return apiRequest(`/api/moderator/polls/${id}`, {
      method: 'DELETE',
    });
  },
};
