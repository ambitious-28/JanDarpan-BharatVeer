import { createContext, useContext, type ReactNode } from 'react';
import { useVoterSession } from '../hooks/useVoterSession';

type VoterSessionValue = ReturnType<typeof useVoterSession>;

const VoterSessionContext = createContext<VoterSessionValue | null>(null);

export function VoterSessionProvider({ children }: { children: ReactNode }) {
  const session = useVoterSession();
  return <VoterSessionContext.Provider value={session}>{children}</VoterSessionContext.Provider>;
}

export function useVoterSessionContext() {
  const value = useContext(VoterSessionContext);
  if (!value) {
    throw new Error('useVoterSessionContext must be used within VoterSessionProvider');
  }
  return value;
}
