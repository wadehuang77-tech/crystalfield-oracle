import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_BASE } from './api';

export default function AiMeditationSessionPage() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const call = async (path: string) => { setBusy(true); try { const r = await fetch(`${API_BASE}/api/ai-meditation/${id}${path}`, { method: 'POST', credentials: 'include' }); if (!r.ok) { const v = await r.json().catch(() => null); throw new Error(v?.error || '操作失敗'); } if (path === '/audio') { setAudioUrl(URL.createObjectURL(await r.blob())); setData((x: any) => ({ ...x, audioReady: true })); } else { const v = await r.json(); setData((x: any) => ({ ...x, isFavorite: v.isFavorite })); } } catch (e) { setError(e instanceof Error ? e.message : '操作失敗'); } finally { setBusy(false); } };
  useEffect(() => { void fetch(`${API_BASE}/api/ai-meditation/${id}`, { credentials: 'include' }).then(async r => { const v = await r.json(); if (!r.ok) throw new Error(v.error); setData(v); }).catch(e => setError(e.message || '載入失敗')); }, [id]);
  return <main className="sanctuary-page session-page"><header className="sanctuary-nav"><Link to="/ai-meditation" className="sanctuary-brand">晶域心語</Link><nav><Link to="/ai-meditation/create">開始冥想</Link><Link to="/ai-meditation/library">冥想收藏</Link></nav></header>{error ? <p className="session-error">{error}</p> : !data ? <p className="session-loading">正在載入你的冥想…</p> : <section className="session-layout"><article className="session-content"><p className="sanctuary-kicker">冥想 · {data.durationMinutes} 分鐘</p><h1>{data.title}</h1><p className="session-script">{data.script}</p><div className="session-actions"><button disabled={busy} className="session-primary" onClick={() => void call('/audio')}>{busy ? '正在準備語音…' : '生成並播放語音'}</button><button disabled={busy} onClick={() => void call('/favorite')}>{data.isFavorite ? '取消收藏' : '收藏冥想'}</button><Link to="/ai-meditation/create">新的冥想</Link></div>{audioUrl && <audio className="session-audio" controls autoPlay src={audioUrl}/>}</article></section>}</main>;
}
