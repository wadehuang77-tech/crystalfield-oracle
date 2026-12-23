import { getMembershipSummary } from './subscriptions';
import { json, readSession, type Env } from './utils';

const hash = async (value: string) => {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(data)].map((n) => n.toString(16).padStart(2, '0')).join('');
};

const random = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/,'');
};

export async function meditationSsoStart(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env);
  if (!user) return json(req, env, { error: '請先登入主網站。' }, { status: 401 });
  if (!env.AI_MEDITATION_API_TOKEN) return json(req, env, { error: 'SSO 尚未設定。' }, { status: 503 });
  const raw = random();
  await env.DB.prepare('INSERT INTO meditation_sso_tokens (token_hash,user_id,expires_at) VALUES (?,?,datetime(\'now\',\'+60 seconds\'))')
    .bind(await hash(raw), user.id).run();
  const target = new URL('https://meditation.crystalfield101.com/api/auth/sso');
  target.searchParams.set('token', raw);
  return Response.redirect(target.toString(), 302);
}

export async function meditationSsoExchange(req: Request, env: Env): Promise<Response> {
  if (!env.AI_MEDITATION_API_TOKEN || req.headers.get('Authorization') !== `Bearer ${env.AI_MEDITATION_API_TOKEN}`) {
    return json(req, env, { error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json<{ token?: string }>().catch(() => ({ token: undefined }));
  if (!body.token) return json(req, env, { error: 'Invalid token' }, { status: 400 });
  const row = await env.DB.prepare('SELECT user_id FROM meditation_sso_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>datetime(\'now\')')
    .bind(await hash(body.token)).first<{ user_id: string }>();
  if (!row) return json(req, env, { error: 'Token expired or already used' }, { status: 401 });
  await env.DB.prepare('UPDATE meditation_sso_tokens SET used_at=CURRENT_TIMESTAMP WHERE token_hash=? AND used_at IS NULL').bind(await hash(body.token)).run();
  const user = await readSession(req, env);
  const member = await env.DB.prepare('SELECT email FROM profiles WHERE id=?').bind(row.user_id).first<{ email: string }>();
  const membership = await getMembershipSummary(env, row.user_id);
  return json(req, env, { userId: row.user_id, email: member?.email ?? user?.email ?? '', membership });
}
