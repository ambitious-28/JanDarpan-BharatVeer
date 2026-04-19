import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Phone, PhoneOff, Loader2, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ConnectionState } from 'livekit-client';
import { useLiveKit } from '../../contexts/LiveKitContext';
import { usePageContext } from '../../hooks/usePageContext';
import { SiriOrb } from '../ui/siri-orb';

export const FloatingAvatar = () => {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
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
    sendPrompt,
  } = useLiveKit();

  const { pathname, pageDescription } = usePageContext();
  const prevPathRef = useRef(pathname);

  const isOnAdvisorPage = pathname === '/ai-advisor';

  // Send page context to agent on navigation OR on first connect
  const hasSentInitialRef = useRef(false);

  useEffect(() => {
    if (connectionState !== ConnectionState.Connected) {
      hasSentInitialRef.current = false;
      return;
    }
    if (pathname === '/ai-advisor') return;

    const isNavigation = pathname !== prevPathRef.current;
    const isInitialConnect = !hasSentInitialRef.current;
    prevPathRef.current = pathname;

    if ((isNavigation || isInitialConnect) && pageDescription) {
      hasSentInitialRef.current = true;
      sendPrompt(`[PAGE_NAVIGATION] ${pageDescription} Please give a brief 1-2 sentence contextual greeting about how you can help on this page.`);
    }
  }, [pathname, connectionState, pageDescription, sendPrompt]);

  if (isOnAdvisorPage) return null;

  // Orb colors shift when speaking
  const orbColors = isAgentSpeaking
    ? { c1: 'oklch(75% 0.2 30)', c2: 'oklch(80% 0.18 200)', c3: 'oklch(78% 0.2 280)' }
    : isConnected
    ? { c1: 'oklch(75% 0.15 160)', c2: 'oklch(80% 0.12 200)', c3: 'oklch(78% 0.14 280)' }
    : undefined;

  const orbSpeed = isAgentSpeaking ? 8 : 20;

  return (
    <>
      {/* Mini Orb — bottom right */}
      <AnimatePresence>
        {!isExpanded && (
          <motion.div
            className="fixed bottom-6 right-6 z-[55]"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          >
            <button
              onClick={() => setIsExpanded(true)}
              className="relative block cursor-pointer transition-transform hover:scale-110"
            >
              <SiriOrb
                size="56px"
                colors={orbColors}
                animationDuration={orbSpeed}
                className="drop-shadow-lg"
              />

              {/* Connected dot */}
              {isConnected && (
                <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-white" />
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded — centered orb with controls, no background box */}
      <AnimatePresence>
        {isExpanded && (
          <>
            {/* Click-away area (transparent) */}
            <motion.div
              className="fixed inset-0 z-[60]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpanded(false)}
            />

            {/* Centered content */}
            <motion.div
              className="fixed z-[70] top-1/2 left-1/2 flex flex-col items-center gap-5"
              style={{ translateX: '-50%', translateY: '-50%' }}
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', damping: 22, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={() => setIsExpanded(false)}
                className="absolute -top-2 -right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-lg backdrop-blur-sm transition hover:bg-white hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Orb with circle field behind */}
              <div className="relative flex items-center justify-center">
                <div className="absolute h-[280px] w-[280px] rounded-full border border-white/10 bg-slate-900/60 backdrop-blur-xl shadow-[0_12px_50px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.08)]" />
                <SiriOrb
                  size="220px"
                  colors={orbColors}
                  animationDuration={orbSpeed}
                  className="relative z-10 drop-shadow-2xl"
                />
              </div>

              {/* Status text */}
              <p className="text-sm font-medium text-slate-600">
                {isAgentSpeaking
                  ? t('UNITA is speaking...')
                  : isConnected
                  ? t('Listening...')
                  : t('Ask UNITA anything')}
              </p>

              {/* Controls */}
              <div className="flex items-center gap-3">
                {!token ? (
                  <button
                    onClick={connect}
                    disabled={isConnecting}
                    className="flex items-center gap-2 rounded-full bg-[var(--gov-navy)] px-7 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-50"
                  >
                    {isConnecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Phone className="h-4 w-4" />}
                    {isConnecting ? t('Connecting...') : t('Start Session')}
                  </button>
                ) : (
                  <>
                    <button
                      onClick={toggleMic}
                      className={`rounded-full p-3.5 shadow-md transition hover:-translate-y-0.5 ${
                        isMicEnabled
                          ? 'bg-white/90 text-[var(--gov-navy)] backdrop-blur-sm'
                          : 'bg-red-100 text-red-600'
                      }`}
                      title={isMicEnabled ? t('Mute') : t('Unmute')}
                    >
                      {isMicEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                    </button>
                    <button
                      onClick={disconnect}
                      className="rounded-full bg-red-500 p-3.5 text-white shadow-md transition hover:-translate-y-0.5 hover:bg-red-600"
                      title={t('End Session')}
                    >
                      <PhoneOff className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
