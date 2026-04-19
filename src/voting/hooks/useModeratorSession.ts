import { useCallback, useEffect, useState } from 'react';
import { moderatorClient } from '../api/moderatorClient';

export function useModeratorSession() {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await moderatorClient.getOwnPolls();
      setIsAuthenticated(true);
    } catch {
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { loading, isAuthenticated, refresh };
}
