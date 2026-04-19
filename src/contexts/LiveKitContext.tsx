import { createContext, useContext, useState, useRef, useCallback, useEffect, type ReactNode } from 'react';
import { LiveKitRoom } from '@livekit/components-react';
import '@livekit/components-styles';
import { ConnectionState } from 'livekit-client';
import { RoomContent } from '../components/ai-avatar/RoomContent';
import type { TranscriptMessage } from '../components/ai-avatar/types';
import { classifySentiment } from '../components/ai-avatar/types';

interface LiveKitContextValue {
  // Connection
  token: string;
  connectionState: ConnectionState;
  isConnecting: boolean;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  // Audio
  isMicEnabled: boolean;
  toggleMic: () => void;
  isAgentSpeaking: boolean;
  audioLevel: number;
  // Transcript
  transcript: TranscriptMessage[];
  clearTranscript: () => void;
  sendPrompt: (text: string) => void;
  // Preview
  previewImageUrl: string | null;
}

const LiveKitCtx = createContext<LiveKitContextValue | null>(null);

export function useLiveKit() {
  const ctx = useContext(LiveKitCtx);
  if (!ctx) throw new Error('useLiveKit must be used within <LiveKitProvider>');
  return ctx;
}

export function LiveKitProvider({ children }: { children: ReactNode }) {
  // Connection
  const [token, setToken] = useState('');
  const [roomName] = useState(() => `advisor-${Date.now()}`);
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.Disconnected);
  const [isConnecting, setIsConnecting] = useState(false);

  // Avatar
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isMicEnabled, setIsMicEnabled] = useState(true);

  // Transcript
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const pendingRef = useRef<Map<string, string>>(new Map());
  const sendChatRef = useRef<((text: string) => void) | null>(null);

  // Preview
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // LiveAvatar preview disabled — using SiriOrb instead

  const handleTranscript = useCallback((role: 'user' | 'assistant', text: string, isFinal: boolean) => {
    const key = `${role}-pending`;
    if (isFinal) {
      pendingRef.current.delete(key);
      setTranscript((prev) => {
        const existing = prev.findIndex((m) => m.id === key);
        const msg: TranscriptMessage = {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text,
          timestamp: new Date(),
          sentiment: classifySentiment(text),
        };
        if (existing >= 0) {
          const next = [...prev];
          next[existing] = msg;
          return next;
        }
        return [...prev, msg];
      });
    } else {
      const prevText = pendingRef.current.get(key);
      if (prevText === text) return;
      pendingRef.current.set(key, text);
      setTranscript((prev) => {
        const existing = prev.findIndex((m) => m.id === key);
        const msg: TranscriptMessage = {
          id: key,
          role,
          text,
          timestamp: new Date(),
          sentiment: 'neutral',
        };
        if (existing >= 0) {
          const next = [...prev];
          next[existing] = msg;
          return next;
        }
        return [...prev, msg];
      });
    }
  }, []);

  const connect = useCallback(async () => {
    setIsConnecting(true);
    try {
      const res = await fetch('/api/livekit/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName, participantName: 'user' }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { token: jwt } = await res.json();
      setToken(jwt);
    } catch (err) {
      console.error('[LiveKit] Failed to get token:', err);
      setIsConnecting(false);
    }
  }, [roomName]);

  const disconnect = useCallback(() => {
    setToken('');
    setConnectionState(ConnectionState.Disconnected);
    setIsAgentSpeaking(false);
    setAudioLevel(0);
    sendChatRef.current = null;
  }, []);

  const toggleMic = useCallback(() => setIsMicEnabled((v) => !v), []);

  const sendPrompt = useCallback((text: string) => {
    // Filter out page navigation messages from visible transcript
    if (!text.startsWith('[PAGE_NAVIGATION]')) {
      const msg: TranscriptMessage = {
        id: `user-prompt-${Date.now()}`,
        role: 'user',
        text,
        timestamp: new Date(),
        sentiment: 'neutral',
      };
      setTranscript((prev) => [...prev, msg]);
    }

    if (sendChatRef.current) {
      sendChatRef.current(text);
    }
  }, []);

  const clearTranscript = useCallback(() => setTranscript([]), []);

  const isConnected = connectionState === ConnectionState.Connected;

  const value: LiveKitContextValue = {
    token,
    connectionState,
    isConnecting,
    isConnected,
    connect,
    disconnect,
    isMicEnabled,
    toggleMic,
    isAgentSpeaking,
    audioLevel,
    transcript,
    clearTranscript,
    sendPrompt,
    previewImageUrl,
  };

  return (
    <LiveKitRoom
      serverUrl={import.meta.env.VITE_LIVEKIT_URL}
      token={token || undefined}
      connect={!!token}
      audio={isMicEnabled}
      onConnected={() => {
        setConnectionState(ConnectionState.Connected);
        setIsConnecting(false);
      }}
      onDisconnected={() => {
        setConnectionState(ConnectionState.Disconnected);
        setIsConnecting(false);
      }}
      onError={() => {
        setConnectionState(ConnectionState.Disconnected);
        setIsConnecting(false);
      }}
    >
      {!!token && (
        <RoomContent
          onTranscript={handleTranscript}
          onSpeakingChange={setIsAgentSpeaking}
          onAudioLevel={setAudioLevel}
          onReady={(fn) => { sendChatRef.current = fn; }}
        />
      )}
      <LiveKitCtx.Provider value={value}>
        {children}
      </LiveKitCtx.Provider>
    </LiveKitRoom>
  );
}
