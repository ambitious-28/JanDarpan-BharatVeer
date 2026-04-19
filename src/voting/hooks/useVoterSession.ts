import { useCallback, useEffect, useState } from 'react';
import { votingClient } from '../api/votingClient';
import type { VoterProfile } from '../types';

export function useVoterSession() {
  const [profile, setProfile] = useState<VoterProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await votingClient.getMyProfile();
      setProfile(data);
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const clear = useCallback(() => {
    setProfile(null);
  }, []);

  return { profile, loading, refresh, clear, isAuthenticated: Boolean(profile) };
}
