import { clientIp, json, readBody, readSession, rateLimit, unauthorized, type Env } from './utils';

type Input = { feelings?: unknown; note?: unknown; goal?: unknown; durationMinutes?: unknown };
const text = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const crisis = /(自殺|自殘|傷害自己|不想活|想死|立即危險|要殺人|傷人)/i;
function parseGeneratedJson(content: unknown): { title?: unknown; script?: unknown } {
  const raw = String(content || '').trim().replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
  try { return JSON.parse(raw); } catch {
    const start = raw.indexOf('{'); const end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('AI_INVALID_JSON');
    return JSON.parse(raw.slice(start, end + 1));
  }
}

export async function createAiMeditation(req: Request, env: Env) {
  const body = await readBody<Input>(req, 12000);
  const feelings = Array.isArray(body.feelings) ? body.feelings.map((v) => text(v, 40)).filter(Boolean).slice(0, 9) : [];
  const note = text(body.note, 1200); const goal = text(body.goal, 80) || '讓 AI 協助選擇';
  const durationMinutes = [3, 5, 10].includes(Number(body.durationMinutes)) ? Number(body.durationMinutes) : 5;
  if (!feelings.length) return json(req, env, { error: '請至少選擇一種目前感受。' }, { status: 400 });
  const limited = await rateLimit(env, 'ai-meditation-create', clientIp(req), 5, 3600, true);
  if (!limited.allowed) return json(req, env, { error: '生成次數已達上限，請稍後再試。' }, { status: 429, headers: { 'Retry-After': '3600' } });
  const sessionId = id(); const user = await readSession(req, env); const timestamp = now();
  if (crisis.test(`${feelings.join(' ')} ${note}`)) {
    await env.DB.prepare('INSERT INTO ai_meditation_sessions (id,user_id,feelings,note,goal,duration_minutes,status,error_code,created_at,updated_at) VALUES (?,?,?,?,?,?,?, ?,?,?)').bind(sessionId, user?.id || null, JSON.stringify(feelings), note, goal, durationMinutes, 'blocked', 'CRISIS_SUPPORT', timestamp, timestamp).run();
    return json(req, env, { id: sessionId, status: 'blocked', message: '你現在的安全很重要。請先聯絡可信任的人、當地緊急服務或心理健康專業協助；這裡不會替代危機支援。' });
  }
  if (!env.OPENAI_API_KEY) return json(req, env, { id: sessionId, status: 'failed', error: 'AI 服務尚未設定，請稍後再試。' }, { status: 503 });
  await env.DB.prepare('INSERT INTO ai_meditation_sessions (id,user_id,feelings,note,goal,duration_minutes,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?, ?,?)').bind(sessionId, user?.id || null, JSON.stringify(feelings), note, goal, durationMinutes, 'processing', timestamp, timestamp).run();
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(55000), headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: env.OPENAI_MODEL || 'gpt-5.4', temperature: 0.7, max_completion_tokens: durationMinutes * 700, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: `你是溫和的繁體中文冥想引導撰稿者。生成約 ${durationMinutes} 分鐘可朗讀的引導詞，允許睜眼、隨時停止，不做醫療承諾。只回傳 JSON：title, script。` }, { role: 'user', content: `感受：${feelings.join('、')}\n補充：${note || '無'}\n目標：${goal}` }] }) });
    if (!response.ok) throw new Error('AI_API_ERROR');
    const data = await response.json() as any; const parsed = parseGeneratedJson(data.choices?.[0]?.message?.content);
    const title = text(parsed.title, 120) || '你的專屬冥想'; const script = text(parsed.script, 20000); if (!script) throw new Error('AI_EMPTY');
    await env.DB.prepare('UPDATE ai_meditation_sessions SET title=?,script=?,status=?,updated_at=? WHERE id=?').bind(title, script, 'completed', now(), sessionId).run();
    return json(req, env, { id: sessionId, status: 'completed', title, script, audioAvailable: false, audioMessage: '目前尚未設定 TTS 服務，先提供文字稿。' });
  } catch (error) { await env.DB.prepare('UPDATE ai_meditation_sessions SET status=?,error_code=?,updated_at=? WHERE id=?').bind('failed', error instanceof Error ? error.message.slice(0, 80) : 'AI_FAILED', now(), sessionId).run(); return json(req, env, { id: sessionId, status: 'failed', error: '生成未完成，請稍後重試。' }, { status: 502 }); }
}

export async function regenerateAiMeditation(req: Request, env: Env, sessionId: string) {
  const row = await env.DB.prepare('SELECT user_id,feelings,note,goal,duration_minutes FROM ai_meditation_sessions WHERE id=?').bind(sessionId).first<any>();
  if (!row) return json(req, env, { error: '找不到原始冥想。' }, { status: 404 });
  const user = await readSession(req, env); if (row.user_id && row.user_id !== user?.id) return json(req, env, { error: '無權限重新生成。' }, { status: 403 });
  const replay = new Request(new URL('/api/ai-meditation', req.url), { method: 'POST', headers: req.headers, body: JSON.stringify({ feelings: JSON.parse(row.feelings), note: row.note, goal: row.goal, durationMinutes: row.duration_minutes }) });
  return createAiMeditation(replay, env);
}

export async function toggleAiMeditationFavorite(req: Request, env: Env, sessionId: string) {
  const user = await readSession(req, env); if (!user) return unauthorized(req, env, '請先登入才能收藏');
  const row = await env.DB.prepare('SELECT is_favorite FROM ai_meditation_sessions WHERE id=? AND user_id=?').bind(sessionId, user.id).first<any>();
  if (!row) return json(req, env, { error: '找不到可收藏的冥想。' }, { status: 404 });
  const favorite = row.is_favorite ? 0 : 1; await env.DB.prepare('UPDATE ai_meditation_sessions SET is_favorite=?,updated_at=? WHERE id=? AND user_id=?').bind(favorite, now(), sessionId, user.id).run();
  return json(req, env, { isFavorite: Boolean(favorite) });
}

export async function getAiMeditation(req: Request, env: Env, sessionId: string) {
  const row = await env.DB.prepare('SELECT * FROM ai_meditation_sessions WHERE id=?').bind(sessionId).first<any>(); if (!row) return json(req, env, { error: '找不到這段冥想。' }, { status: 404 });
  const user = await readSession(req, env); if (row.user_id && row.user_id !== user?.id) return json(req, env, { error: '無權限查看。' }, { status: 403 });
  return json(req, env, { id: row.id, title: row.title, script: row.script, status: row.status, durationMinutes: row.duration_minutes, isFavorite: Boolean(row.is_favorite), audioAvailable: false, errorCode: row.error_code });
}
