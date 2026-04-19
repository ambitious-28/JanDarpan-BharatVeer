import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, User, Wifi, WifiOff } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { format } from 'date-fns';
import type { TranscriptMessage } from './types';
import { severityStyles } from './types';

export const TranscriptPanel = ({
  transcript,
  isConnected: _isConnected,
  hasToken,
  maxHeight = '360px',
}: {
  transcript: TranscriptMessage[];
  isConnected: boolean;
  hasToken: boolean;
  maxHeight?: string;
}) => {
  const { t } = useLanguage();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = endRef.current;
    if (el?.parentElement) {
      el.parentElement.scrollTop = el.parentElement.scrollHeight;
    }
  }, [transcript]);

  return (
    <div className="flex-1 overflow-y-auto rounded-xl bg-[var(--gov-bg)] p-4" style={{ maxHeight }}>
      {transcript.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center py-12 text-center">
          {hasToken ? (
            <Wifi className="mb-3 h-8 w-8 text-[var(--gov-muted)] opacity-40" />
          ) : (
            <WifiOff className="mb-3 h-8 w-8 text-[var(--gov-muted)] opacity-40" />
          )}
          <p className="text-sm text-[var(--gov-muted)]">
            {hasToken
              ? t('Waiting for conversation to begin...')
              : t('Start a session to begin your conversation')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {transcript.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    msg.role === 'assistant'
                      ? 'bg-[var(--gov-navy)] text-white'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {msg.role === 'assistant' ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                    msg.role === 'assistant'
                      ? 'bg-white border border-[var(--gov-border)]'
                      : 'bg-blue-50 border border-blue-100'
                  }`}
                >
                  <p className="text-sm leading-relaxed text-[var(--gov-text)]">{msg.text}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-[10px] text-[var(--gov-muted)]">
                      {format(msg.timestamp, 'HH:mm')}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                        severityStyles[msg.sentiment].trend
                      }`}
                    >
                      {msg.sentiment}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
};
