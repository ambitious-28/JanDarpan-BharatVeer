import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  BrainCircuit,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ConnectionState } from 'livekit-client';
import { useLiveKit } from '../../contexts/LiveKitContext';
import { AvatarVisualization } from './AvatarVisualization';
import { TranscriptPanel } from './TranscriptPanel';

export const AIAvatarPage = () => {
  const { t } = useLanguage();
  const {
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
    sendPrompt,
    previewImageUrl,
  } = useLiveKit();

  // Send UNITA-specific welcome when connected on this page
  const hasSentWelcomeRef = useRef(false);
  useEffect(() => {
    if (connectionState === ConnectionState.Connected && !hasSentWelcomeRef.current) {
      hasSentWelcomeRef.current = true;
      sendPrompt('[PAGE_NAVIGATION] The user is on the full UNITA AI Advisor page for dedicated conversation. Give a warm welcome in Hindi and ask how you can help with political sentiment analysis today.');
    }
    if (connectionState !== ConnectionState.Connected) {
      hasSentWelcomeRef.current = false;
    }
  }, [connectionState, sendPrompt]);

  return (
    <section className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-6 flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--gov-navy)] text-white shadow-md">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-[var(--gov-navy)]">UNITA</h1>
            <p className="text-sm text-[var(--gov-muted)]">{t('Real-time sentiment intelligence via voice')}</p>
          </div>
        </div>
        <button
          onClick={() =>
            sendPrompt(
              'Give me today\'s daily political sentiment briefing covering the top sentiment shifts, emerging issues, regional hotspots, and strategic recommendations.'
            )
          }
          className="rounded-xl bg-gradient-to-r from-[var(--gov-navy)] to-[#164580] px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          {t('Get Daily Briefing')}
        </button>
      </motion.div>

      {/* Avatar — full width, larger */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="mx-auto w-full max-w-3xl flex flex-col rounded-2xl border border-[var(--gov-border)] bg-white p-6 shadow-sm"
      >
        <AvatarVisualization
          isAgentSpeaking={isAgentSpeaking}
          audioLevel={audioLevel}
          previewImageUrl={previewImageUrl}
        />

        {/* Controls */}
        <div className="mt-4 flex items-center justify-center gap-4">
          {!token ? (
            <button
              onClick={connect}
              disabled={isConnecting}
              className="flex items-center gap-2 rounded-full bg-[var(--gov-navy)] px-8 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50"
            >
              {isConnecting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Phone className="h-5 w-5" />
              )}
              {isConnecting ? t('Connecting...') : t('Start Session')}
            </button>
          ) : (
            <>
              <button
                onClick={toggleMic}
                className={`rounded-full p-4 shadow-md transition hover:-translate-y-0.5 ${
                  isMicEnabled
                    ? 'bg-[var(--gov-soft)] text-[var(--gov-navy)]'
                    : 'bg-red-100 text-red-600'
                }`}
                title={isMicEnabled ? t('Mute') : t('Unmute')}
              >
                {isMicEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
              </button>
              <button
                onClick={disconnect}
                className="rounded-full bg-red-500 p-4 text-white shadow-md transition hover:-translate-y-0.5 hover:bg-red-600"
                title={t('End Session')}
              >
                <PhoneOff className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </motion.div>

      {/* Live Conversation — below avatar */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
        className="mx-auto mt-6 w-full max-w-3xl flex flex-col rounded-2xl border border-[var(--gov-border)] bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[var(--gov-saffron)]" />
          <h2 className="text-lg font-semibold text-[var(--gov-navy)]">{t('Live Conversation')}</h2>
          {isConnected && (
            <span className="ml-auto inline-flex h-2 w-2 rounded-full bg-green-500" />
          )}
        </div>

        <TranscriptPanel
          transcript={transcript}
          isConnected={isConnected}
          hasToken={!!token}
        />
      </motion.div>
    </section>
  );
};
