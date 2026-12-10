import { useMemo } from 'react';

export function parseYouTubeVideoId(value: string | null | undefined): string | null {
  const raw = (value || '').trim();
  if (!raw) return null;
  if (/^[\w-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0] || null;
    if (url.hostname.endsWith('youtube.com')) {
      const id = url.searchParams.get('v') || url.pathname.match(/\/(?:shorts|embed)\/([^/?]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? id : null;
    }
  } catch { return null; }
  return null;
}

export default function YouTubePlayer({ value, title = 'Codex 課程試看' }: { value?: string | null; title?: string }) {
  const videoId = useMemo(() => parseYouTubeVideoId(value), [value]);
  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-950/80 shadow-[0_0_60px_rgba(34,211,238,0.12)]">
      <div className="border-b border-cyan-300/15 px-4 py-3 text-sm tracking-[0.2em] text-cyan-100">{title}</div>
      <div className="aspect-video">
        {videoId ? <iframe className="h-full w-full" src={`https://www.youtube.com/embed/${videoId}`} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : (
          <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-900 to-cyan-950/30 px-6 text-center text-cyan-100/70"><span className="text-4xl">◉</span><p>課程試看影片即將上線</p></div>
        )}
      </div>
    </div>
  );
}
