import { useEffect, useRef } from 'react';
import { useTracks } from '@livekit/components-react';

export const ChromaKeyCanvas = ({ trackRef }: { trackRef: ReturnType<typeof useTracks>[number] }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const track = trackRef.publication?.track;
    if (!track) return;

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    track.attach(video);
    videoRef.current = video;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: true });
    if (!ctx) return;

    const opts = { minHue: 55, maxHue: 185, minSat: 0.10, threshold: 1.0 };

    const render = () => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imageData.data;

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;

          let h = 0;
          if (delta !== 0) {
            if (max === r) h = ((g - b) / delta) % 6;
            else if (max === g) h = (b - r) / delta + 2;
            else h = (r - g) / delta + 4;
          }
          h = Math.round(h * 60);
          if (h < 0) h += 360;

          const s = max === 0 ? 0 : delta / max;
          const v = max / 255;

          if (
            h >= opts.minHue && h <= opts.maxHue &&
            s > opts.minSat && v > 0.15 &&
            g > r * opts.threshold && g > b * opts.threshold
          ) {
            const greenness = (g - Math.max(r, b)) / (g || 1);
            const alpha = Math.max(0, 1 - greenness * 4);
            d[i + 3] = alpha < 0.2 ? 0 : Math.round(alpha * 255);
          }
        }
        ctx.putImageData(imageData, 0, 0);
      }
      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafRef.current);
      track.detach(video);
      video.remove();
      videoRef.current = null;
    };
  }, [trackRef]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
    />
  );
};
