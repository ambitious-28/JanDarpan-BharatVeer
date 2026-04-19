import type {
  AgeRange,
  Gender,
  Poll,
  VoterProfile,
  VoteChoice,
  VoteHistoryItem,
  VoteListItem,
  VoteRecord,
} from '../types';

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

export const votingClient = {
  requestOtp(aadhaar: string): Promise<{ ok: true; demoOtp?: string }> {
    return apiRequest('/api/voting/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ aadhaar }),
    });
  },

  verifyOtp(
    aadhaar: string,
    otp: string,
  ): Promise<{ ok: true; needsProfile: boolean; tempToken?: string }> {
    return apiRequest('/api/voting/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ aadhaar, otp }),
    });
  },

  completeProfile(input: {
    tempToken: string;
    age_range: AgeRange;
    gender: Gender;
    constituency_id: number;
  }): Promise<{ ok: true }> {
    return apiRequest('/api/voting/auth/complete-profile', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  logout(): Promise<{ ok: true }> {
    return apiRequest('/api/voting/auth/logout', { method: 'POST' });
  },

  getPolls(query?: { scope?: string; status?: string; constituency_id?: number }): Promise<Poll[]> {
    const params = new URLSearchParams();
    if (query?.scope) params.set('scope', query.scope);
    if (query?.status) params.set('status', query.status);
    if (query?.constituency_id) params.set('constituency_id', String(query.constituency_id));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/api/voting/polls${suffix}`);
  },

  getPoll(id: string): Promise<Poll & { myVote?: VoteRecord | null }> {
    return apiRequest(`/api/voting/polls/${id}`);
  },

  castVote(pollId: string, choice: VoteChoice): Promise<{ ok: true; receiptHash: string }> {
    return apiRequest(`/api/voting/polls/${pollId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ choice }),
    });
  },

  changeVote(pollId: string, choice: VoteChoice): Promise<{ ok: true; receiptHash: string }> {
    return apiRequest(`/api/voting/polls/${pollId}/vote`, {
      method: 'PUT',
      body: JSON.stringify({ choice }),
    });
  },

  getMyVotes(): Promise<VoteListItem[]> {
    return apiRequest('/api/voting/me/votes');
  },

  getMyVoteHistory(pollId: string): Promise<VoteHistoryItem[]> {
    return apiRequest(`/api/voting/me/votes/${pollId}/history`);
  },

  getMyProfile(): Promise<VoterProfile> {
    return apiRequest('/api/voting/me/profile');
  },

  verifyReceipt(hash: string): Promise<{ valid: boolean; poll_id?: string; cast_at?: string; action?: string }> {
    return apiRequest(`/api/voting/receipts/${hash}/verify`);
  },
};
