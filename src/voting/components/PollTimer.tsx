import { useEffect, useMemo, useState } from 'react';

function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function PollTimer({ startsAt, endsAt }: { startsAt: string; endsAt: string }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { label, value } = useMemo(() => {
    const startMs = new Date(startsAt).getTime();
    const endMs = new Date(endsAt).getTime();
    if (now < startMs) return { label: 'Opens in', value: formatDuration(startMs - now) };
    if (now < endMs) return { label: 'Closes in', value: formatDuration(endMs - now) };
    return { label: 'Closed', value: 'Ended' };
  }, [endsAt, now, startsAt]);

  return (
    <div className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700">
      <span className="font-semibold">{label}:</span> {value}
    </div>
  );
}
