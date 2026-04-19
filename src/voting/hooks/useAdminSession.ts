import { useCallback, useEffect, useState } from 'react';
import { adminClient } from '../api/adminClient';

export function useAdminSession() {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await adminClient.listModerators();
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
