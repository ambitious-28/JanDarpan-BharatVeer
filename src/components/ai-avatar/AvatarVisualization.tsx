import { motion } from 'framer-motion';
import { BrainCircuit } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useTracks } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { ChromaKeyCanvas } from './ChromaKeyCanvas';

export const AvatarVisualization = ({
  isAgentSpeaking,
  audioLevel,
  previewImageUrl,
  compact = false,
}: {
  isAgentSpeaking: boolean;
  audioLevel: number;
  previewImageUrl: string | null;
  compact?: boolean;
}) => {
  const { t } = useLanguage();
  const videoTracks = useTracks([Track.Source.Camera], { onlySubscribed: true });
  const avatarTrack = videoTracks.find(
    (t) => t.participant.identity !== 'user' && t.publication?.track
  );

  const hasLiveTrack = !!avatarTrack;
  const hasPreview = !!previewImageUrl;

  const speakingBadge = hasLiveTrack && isAgentSpeaking && (
    <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 backdrop-blur-sm">
      <span className="relative inline-block h-2 w-2 rounded-full bg-green-400">
        <span className="absolute inset-0 animate-ping rounded-full bg-green-400 opacity-75" />
      </span>
      <span className="text-xs font-medium text-white">{t('Speaking')}</span>
    </div>
  );

  const statusLabel = hasLiveTrack ? (
    isAgentSpeaking ? (
      <span className="text-[var(--gov-saffron)]">{t('UNITA is speaking...')}</span>
    ) : (
      <span className="text-[var(--gov-muted)]">{t('Listening...')}</span>
    )
  ) : (
    <span className="text-[var(--gov-muted)]">{t('Click Start Session to begin')}</span>
  );

  // Live track → chroma-keyed canvas
  if (hasLiveTrack) {
    return (
      <div className={`flex flex-col items-center justify-center ${compact ? 'py-2' : 'py-4'}`}>
        <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[var(--gov-border)] shadow-lg" style={{ aspectRatio: '16/9' }}>
          <ChromaKeyCanvas trackRef={avatarTrack} />
          {speakingBadge}
        </div>
        {!compact && (
          <motion.p className="mt-3 text-sm font-medium" animate={{ opacity: 1 }} initial={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {statusLabel}
          </motion.p>
        )}
      </div>
    );
  }

  // Preview image
  if (hasPreview) {
    return (
      <div className={`flex flex-col items-center justify-center ${compact ? 'py-2' : 'py-4'}`}>
        <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[var(--gov-border)] bg-[var(--gov-navy)] shadow-lg" style={{ aspectRatio: '16/9' }}>
          <img
            src={previewImageUrl!}
            alt="UNITA"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
        {!compact && (
          <motion.p className="mt-3 text-sm font-medium" animate={{ opacity: 1 }} initial={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {statusLabel}
          </motion.p>
        )}
      </div>
    );
  }

  // Fallback rings
  const ringCount = 3;
  const baseRadius = compact ? 30 : 52;

  return (
    <div className={`flex flex-col items-center justify-center ${compact ? 'py-2' : 'py-8'}`}>
      <div className={`relative flex items-center justify-center ${compact ? 'h-32 w-32' : 'h-56 w-56'}`}>
        <svg viewBox="0 0 220 220" className="absolute inset-0 h-full w-full">
          {Array.from({ length: ringCount }).map((_, i) => {
            const r = baseRadius + (i + 1) * 18;
            const scale = isAgentSpeaking ? 1 + audioLevel * 0.15 * (i + 1) : 1;
            const opacity = isAgentSpeaking ? 0.25 + audioLevel * 0.4 - i * 0.08 : 0.08 + i * 0.03;
            return (
              <motion.circle
                key={i}
                cx="110"
                cy="110"
                r={r}
                fill="none"
                stroke="var(--gov-saffron)"
                strokeWidth={2 - i * 0.4}
                animate={{ scale, opacity: Math.max(0.05, Math.min(1, opacity)) }}
                transition={{ duration: isAgentSpeaking ? 0.15 : 1.5, ease: 'easeOut' }}
                style={{ transformOrigin: '110px 110px' }}
              />
            );
          })}
        </svg>
        <motion.div
          className={`relative z-10 flex items-center justify-center rounded-full bg-[var(--gov-navy)] shadow-xl ${compact ? 'h-16 w-16' : 'h-28 w-28'}`}
          animate={isAgentSpeaking ? { scale: [1, 1.04, 1] } : { scale: 1 }}
          transition={isAgentSpeaking ? { duration: 0.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.5 }}
        >
          <BrainCircuit className={compact ? 'h-8 w-8 text-white' : 'h-14 w-14 text-white'} />
        </motion.div>
      </div>
      {!compact && (
        <motion.p className="mt-4 text-sm font-medium" animate={{ opacity: 1 }} initial={{ opacity: 0 }} transition={{ duration: 0.3 }}>
          {statusLabel}
        </motion.p>
      )}
    </div>
  );
};
