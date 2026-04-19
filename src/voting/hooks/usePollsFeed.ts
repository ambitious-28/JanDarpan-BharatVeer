import { useCallback, useEffect, useState } from 'react';
import { votingClient } from '../api/votingClient';
import type { Poll } from '../types';

export function usePollsFeed() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await votingClient.getPolls();
      setPolls(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch polls';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { polls, loading, error, refresh };
}
