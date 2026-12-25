import { corsHeaders, json, readSession, requireAdmin, type Env } from './utils';

const PAID_AUDIO_KEYS: Record<string, string> = {
  '01': '賽特冥想.mp3',
  '04': '歐西里斯冥想.mp3',
  '06': '艾希斯冥想2.mp3',
  '07': '哈索爾冥想.mp3',
  '08': '荷魯斯冥想.mp3',
  '09': '塞赫邁特冥想.mp3',
  '10': '拉冥想.mp3',
  '11': '瑪特冥想.mp3',
  '12': '托特冥想.mp3',
  '13': '阿努比斯冥想.mp3',
};

function canonicalAudioKey(trackId: string, isFree: number) {
  if (isFree) return `meditation/冥想課程音檔/試聽版/${trackId}.mp3`;
  const filename = PAID_AUDIO_KEYS[trackId];
  return filename ? `meditation/冥想課程音檔/${filename}` : `meditation/冥想課程音檔/${trackId}.mp3`;
}

export async function meditationTracks(req: Request, env: Env) {
  const lang = new URL(req.url).searchParams.get('lang') === 'en' ? 'en' : 'zh';
  const rows = await env.DB.prepare('SELECT id,title_zh,description_zh,title_en,description_en,duration_seconds,is_free,is_published FROM meditation_audio_tracks WHERE is_published=1 ORDER BY sort_order').all();
  return json(req, env, { tracks: (rows.results ?? []).map((r: any) => ({ id:r.id, title:lang==='en'?r.title_en:r.title_zh, description:lang==='en'?r.description_en:r.description_zh, durationSeconds:r.duration_seconds, isFree:Boolean(r.is_free) })) });
}

export async function meditationEntitlement(req: Request, env: Env) {
  const user = await readSession(req, env);
  if (!user) return new Response('Login required', { status: 401 });
  const row = await env.DB.prepare("SELECT 1 AS active FROM meditation_entitlements WHERE user_id=? AND product_code='meditation_bundle' AND status='active' LIMIT 1").bind(user.id).first();
  return json(req, env, { active: Boolean(row) });
}

export async function meditationEbook(req: Request, env: Env, format: string) {
  const key = format === 'epub' ? 'ebooks/egyptian-ten-gods-preview.epub' : format === 'pdf' ? 'ebooks/egyptian-ten-gods-preview.pdf' : '';
  if (!key || !env.MEDITATION_AUDIO_BUCKET) return new Response('Not found', { status: 404 });
  const user = await readSession(req, env);
  if (!user) {
    const email = new URL(req.url).searchParams.get('email')?.trim().toLowerCase() || '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return new Response('Login or email unlock required', { status: 403 });
    const saved = await env.DB.prepare('SELECT 1 FROM emails WHERE lower(email)=? LIMIT 1').bind(email).first();
    if (!saved) return new Response('Email unlock required', { status: 403 });
  }
  const object = await env.MEDITATION_AUDIO_BUCKET.get(key);
  if (!object) return new Response('Not found', { status: 404 });
  return new Response(object.body, { headers: { 'Content-Type': format === 'epub' ? 'application/epub+zip' : 'application/pdf', 'Content-Disposition': `attachment; filename="egyptian-ten-gods-preview.${format}"`, 'Cache-Control': 'private, no-store' } });
}

export async function meditationAudio(req: Request, env: Env, trackId: string) {
  const row = await env.DB.prepare('SELECT id,is_free,is_published,r2_key FROM meditation_audio_tracks WHERE id=?').bind(trackId).first<any>();
  if (!row || !row.is_published) return new Response('Not found', { status: 404 });
  const user = await readSession(req, env);
  const isAdmin = user ? await requireAdmin(req, env, user) : false;
  if (!row.is_free) {
    if (!user) return new Response('Login required', { status: 401 });
    if (!isAdmin) {
      const entitlement = await env.DB.prepare("SELECT 1 FROM meditation_entitlements WHERE user_id=? AND status='active' LIMIT 1").bind(user.id).first();
      if (!entitlement && !new URL(req.url).searchParams.has('preview')) return new Response('Entitlement required', { status: 403 });
    }
  }
  const bucket = env.MEDITATION_AUDIO_BUCKET;
  if (!bucket || !row.r2_key) return new Response('Audio not configured', { status: 503 });
  const rangeHeader = req.headers.get('Range');
  if (rangeHeader && !/^bytes=\d+-\d*$/.test(rangeHeader)) return new Response('Range Not Satisfiable', { status: 416, headers: { 'Content-Range': 'bytes */*' } });
  const match = rangeHeader?.match(/^bytes=(\d+)-(\d*)$/);
  const range = match ? { offset: Number(match[1]), length: match[2] ? Number(match[2]) - Number(match[1]) + 1 : undefined } : undefined;
  const canonicalKey = canonicalAudioKey(row.id, row.is_free);
  let object = await bucket.get(canonicalKey, range ? { range } : undefined);
  if (!object && canonicalKey !== row.r2_key) object = await bucket.get(row.r2_key, range ? { range } : undefined);
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers(corsHeaders(req, env)); headers.set('Content-Type','audio/mpeg'); headers.set('Cache-Control','private, max-age=300'); headers.set('Access-Control-Expose-Headers','Accept-Ranges,Content-Length,Content-Range');
  if (object.httpMetadata?.contentType) headers.set('Content-Type', object.httpMetadata.contentType);
  if (object.range && 'offset' in object.range && 'length' in object.range) {
    const returnedRange = object.range as { offset: number; length: number };
    headers.set('Accept-Ranges','bytes');
    headers.set('Content-Length', String(returnedRange.length));
    headers.set('Content-Range', `bytes ${returnedRange.offset}-${returnedRange.offset + returnedRange.length - 1}/${object.size}`);
  } else if (object.size !== undefined) headers.set('Content-Length', String(object.size));
  return new Response(object.body, { status: object.range ? 206 : 200, headers });
}

export async function meditationPlayback(req: Request, env: Env) {
  const body = await req.json<{trackId?: string; sessionId?: string; seconds?: number}>();
  const seconds = body.seconds ?? 0;
  if (!body.trackId || !body.sessionId || !Number.isFinite(seconds) || seconds <= 0) return new Response('Invalid playback', { status: 400 });
  const track = await env.DB.prepare('SELECT id,is_published FROM meditation_audio_tracks WHERE id=?').bind(body.trackId).first<any>();
  if (!track?.is_published) return new Response('Not found', { status: 404 });
  const user = await readSession(req, env);
  try {
    await env.DB.prepare('INSERT OR IGNORE INTO meditation_playback_history (id,user_id,track_id,session_id) VALUES (?,?,?,?)').bind(crypto.randomUUID(), user?.id ?? null, body.trackId, body.sessionId).run();
  } catch (error) {
    // Keep playback counting working while an older production D1 is waiting for migration 038.
    if (!String(error).toLowerCase().includes('session_id')) throw error;
    await env.DB.prepare('INSERT INTO meditation_playback_history (id,user_id,track_id) VALUES (?,?,?)').bind(crypto.randomUUID(), user?.id ?? null, body.trackId).run();
  }
  return json(req, env, { ok: true });
}

export async function adminMeditationTracks(req: Request, env: Env) {
  const user = await readSession(req, env); if (!user || !(await requireAdmin(req, env, user))) return new Response('Forbidden',{status:403});
  const url = new URL(req.url); const id = url.searchParams.get('id');
  if (id && req.method === 'PATCH') {
    const body = await req.json<any>(); const allowed = ['title_zh','description_zh','title_en','description_en','is_free','is_published','sort_order'];
    const fields = allowed.filter(k => body[k] !== undefined); if (!fields.length) return new Response('No changes',{status:400});
    await env.DB.prepare(`UPDATE meditation_audio_tracks SET ${fields.map(k=>`${k}=?`).join(',')},updated_at=datetime('now') WHERE id=?`).bind(...fields.map(k=>body[k]),id).run(); return json(req,env,{ok:true});
  }
  if (id && req.method === 'POST') {
    const bucket=env.MEDITATION_AUDIO_BUCKET; if (!bucket) return new Response('R2 not configured',{status:503});
    const file:any=(await req.formData()).get('file'); if (!(file instanceof File) || file.type !== 'audio/mpeg') return new Response('MP3 required',{status:400});
    const track = await env.DB.prepare('SELECT is_free FROM meditation_audio_tracks WHERE id=?').bind(id).first<{is_free?: number}>();
    const key=canonicalAudioKey(id, track?.is_free ?? 0); await bucket.put(key,file.stream(),{httpMetadata:{contentType:'audio/mpeg'}}); await env.DB.prepare("UPDATE meditation_audio_tracks SET r2_key=?,updated_at=datetime('now') WHERE id=?").bind(key,id).run(); return json(req,env,{ok:true});
  }
  if (id && req.method === 'DELETE') {
    const row = await env.DB.prepare('SELECT r2_key FROM meditation_audio_tracks WHERE id=?').bind(id).first<{r2_key?: string}>();
    if (!row) return new Response('Not found', { status: 404 });
    if (env.MEDITATION_AUDIO_BUCKET && row.r2_key) await env.MEDITATION_AUDIO_BUCKET.delete(row.r2_key);
    await env.DB.prepare('DELETE FROM meditation_audio_tracks WHERE id=?').bind(id).run();
    return json(req, env, { ok: true });
  }
  const rows = await env.DB.prepare('SELECT t.*, COUNT(h.id) AS play_count FROM meditation_audio_tracks t LEFT JOIN meditation_playback_history h ON h.track_id=t.id GROUP BY t.id ORDER BY t.sort_order').all();
  return json(req, env, { tracks: rows.results ?? [] });
}

export async function adminMeditationMembers(req: Request, env: Env) {
  const user = await readSession(req, env); if (!user || !(await requireAdmin(req, env, user))) return new Response('Forbidden', { status: 403 });
  if (req.method === 'PATCH') {
    const body = await req.json<{ userId?: string; tier?: string }>();
    if (!body.userId || !['free', 'general', 'premium', 'vip'].includes(body.tier || '')) return new Response('Invalid member tier', { status: 400 });
    await env.DB.prepare("UPDATE profile_member_metadata SET membership_tier=?,updated_at=datetime('now') WHERE user_id=?").bind(body.tier, body.userId).run();
    return json(req, env, { ok: true });
  }
  const rows = await env.DB.prepare(`SELECT p.id AS user_id,p.email,COALESCE(m.membership_tier,'free') AS tier,COALESCE(u.generation_count,0) AS generation_count,u.usage_month FROM profiles p LEFT JOIN profile_member_metadata m ON m.user_id=p.id LEFT JOIN ai_meditation_usage u ON u.user_id=p.id ORDER BY p.created_at DESC LIMIT 500`).all();
  return json(req, env, { members: rows.results ?? [] });
}
