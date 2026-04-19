import { useEffect, useRef } from 'react';
import {
  RoomAudioRenderer,
  useVoiceAssistant,
  useTrackTranscription,
  useLocalParticipant,
} from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';

export const RoomContent = ({
  onTranscript,
  onSpeakingChange,
  onAudioLevel,
  onReady,
}: {
  onTranscript: (role: 'user' | 'assistant', text: string, isFinal: boolean) => void;
  onSpeakingChange: (speaking: boolean) => void;
  onAudioLevel: (level: number) => void;
  onReady: (sendChat: (text: string) => void) => void;
}) => {
  const voiceAssistant = useVoiceAssistant();
  const localParticipant = useLocalParticipant();

  // Expose sendChat to parent
  useEffect(() => {
    const lp = localParticipant.localParticipant;
    if (!lp) return;
    const room = (lp as any).room;
    if (!room) return;

    const sendChat = (text: string) => {
      const encoder = new TextEncoder();
      const payload = encoder.encode(JSON.stringify({ text }));
      room.localParticipant.publishData(payload, { reliable: true, topic: 'lk-chat-message' });
    };
    onReady(sendChat);
  }, [localParticipant.localParticipant, onReady]);

  // Agent speaking state
  useEffect(() => {
    onSpeakingChange(voiceAssistant.state === 'speaking');
  }, [voiceAssistant.state, onSpeakingChange]);

  // Agent transcription
  const agentTranscription = useTrackTranscription(voiceAssistant.audioTrack);
  const lastAgentSegmentRef = useRef('');
  useEffect(() => {
    const segments = agentTranscription.segments;
    if (segments.length > 0) {
      const latest = segments[segments.length - 1];
      if (latest.text && latest.text !== lastAgentSegmentRef.current) {
        lastAgentSegmentRef.current = latest.text;
        onTranscript('assistant', latest.text, latest.final);
      }
    }
  }, [agentTranscription.segments, onTranscript]);

  // User transcription
  const roomRef = useRef<any>(null);
  useEffect(() => {
    const lp = localParticipant.localParticipant;
    if (!lp) return;
    const room = (lp as any).room;
    if (!room || roomRef.current === room) return;
    roomRef.current = room;

    const handler = (...args: any[]) => {
      const segments = args[0];
      const participant = args[1];
      if (!segments || !participant) return;
      if (participant.identity === lp.identity) {
        for (const seg of segments) {
          if (seg.text) {
            onTranscript('user', seg.text, seg.final);
          }
        }
      }
    };

    room.on(RoomEvent.TranscriptionReceived, handler);
    return () => {
      room.off(RoomEvent.TranscriptionReceived, handler);
    };
  }, [localParticipant.localParticipant, onTranscript]);

  // Audio level
  useEffect(() => {
    const track = voiceAssistant.audioTrack?.publication?.track;
    if (!track) { onAudioLevel(0); return; }
    const mediaStream = track.mediaStream;
    if (!mediaStream) { onAudioLevel(0); return; }
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(mediaStream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let raf: number;

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      onAudioLevel(Math.min(1, rms * 4));
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ctx.close();
    };
  }, [voiceAssistant.audioTrack, onAudioLevel]);

  return <RoomAudioRenderer />;
};
