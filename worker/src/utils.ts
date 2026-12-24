import { verifyJwt } from './auth';

export interface Env {
  FACEBOOK_APP_ID?: string;
  FACEBOOK_APP_SECRET?: string;
  FACEBOOK_GRAPH_VERSION?: string;
  VEDIC_ANNUAL_TRANSITS_ENABLED?: string;
  VEDIC_ANNUAL_PRICE_TWD?: string;
  VEDIC_ANNUAL_PAYMENT_ENABLED?: string;
  VEDIC_ANNUAL_GENERATION_ENABLED?: string;
  VEDIC_ANNUAL_REPORT_WORKFLOW?: Workflow<import('./vedicAnnualReport').AnnualJobInput>;
  MAYA_ANNUAL_ENABLED?: string;
  MAYA_PRO_LOCAL_ENABLED?: string;
  MAYA_PRO_PAYMENT_ENABLED?: string;
  MAYA_RELATIONSHIP_V2_PAYMENT_ENABLED?: string;
  MAYA_PRO_REPORT_CAP_TWD?: string;
  MAYA_PREMIUM_LIVE_ENABLED?: string;
  DB: D1Database;
  DB_CARDS: D1Database;
  MEDITATION_AUDIO_BUCKET?: R2Bucket;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_MALE_VOICE_ID?: string;
  ELEVENLABS_FEMALE_VOICE_ID?: string;
  ELEVENLABS_MODEL_ID?: string;
  JWT_SECRET: string;
  ENV?: string;
  ALLOWED_ORIGINS?: string;
  ECPAY_MERCHANT_ID?: string;
  ECPAY_HASH_KEY?: string;
  ECPAY_HASH_IV?: string;
  ECPAY_ENV?: string;
  ZIWEI_TEST_CHECKOUT_ENABLED?: string;

  RESEND_API_KEY?: string;
  RESEND_API_KEY2?: string;
  MAIL_FROM_ADDRESS?: string;
  MAIL_FROM_NAME?: string;
  MAIL_REPLY_TO?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
  GOOGLE_CLIENT_ID?: string;
  VEDASTRO_API_KEY?: string;
  VEDASTRO_API_BASE?: string;
  PROKERALA_CLIENT_ID?: string;
  PROKERALA_CLIENT_SECRET?: string;
  PROKERALA_VERIFICATION_ENABLED?: string;
  PROKERALA_VERIFY_LIMITER?: RateLimit;
  AI_MEDITATION_API_TOKEN?: string;
  VEDIC_REPORT_WORKFLOW?: Workflow<import('./vedicReportWorkflowRunner').VedicReportJobInput>;
  MAYA_AI_MODE?: string;
  MAYA_CONTENT_SOURCE?: string;
  MAYA_AI_TEST_CAP_ENABLED?: string;
  MAYA_PUBLIC_ENABLED?: string;
  MAYA_MEMBER_ENABLED?: string;
  MAYA_MEMBER_TEST_USER_IDS?: string;
  MAYA_ADMIN_PREVIEW_ENABLED?: string;
  MAYA_ADMIN_LIVE_ENABLED?: string;
  MAYA_PAYMENT_ENABLED?: string;
  MAYA_AI_ENABLED?: string;
  MAYA_PAYMENT_API_ORIGIN?: string;
  MAYA_PAYMENT_FRONTEND_ORIGIN?: string;
  MAYA_SANDBOX_ENABLED?: string;
  MAYA_SANDBOX_MERCHANT_ID?: string;
  MAYA_SANDBOX_HASH_KEY?: string;
  MAYA_SANDBOX_HASH_IV?: string;
  MAYA_SANDBOX_API_ORIGIN?: string;
  MAYA_SANDBOX_FRONTEND_ORIGIN?: string;
}

export interface SessionUser {
  id: string;
  email: string;
}

function parseAllowed(env: Env): string[] {
  const raw = (env.ALLOWED_ORIGINS ?? '').trim();
  if (!raw) return [];
  if (raw === '*') {
    return env.ENV === 'dev' ? ['*'] : [];
  }
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function corsHeaders(req: Request, env: Env): Record<string, string> {
  const allowed = parseAllowed(env);
  const origin = req.headers.get('Origin') ?? '';

  if (allowed.includes('*')) {
    return {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Credentials': origin ? 'true' : 'false',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Vary': 'Origin',
    };
  }

  const allow = allowed.includes(origin) ? origin : '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
  if (allow) {
    headers['Access-Control-Allow-Origin'] = allow;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }
  return headers;
}

export function json(
  req: Request,
  env: Env,
  data: unknown,
  init: ResponseInit = {},
): Response {
  const headers = {
    'Content-Type': 'application/json',
    ...corsHeaders(req, env),
    ...(init.headers || {}),
  };
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function badRequest(req: Request, env: Env, message: string) {
  return json(req, env, { error: message }, { status: 400 });
}

export function unauthorized(req: Request, env: Env, message = 'Unauthorized') {
  return json(req, env, { error: message }, { status: 401 });
}

export function forbidden(req: Request, env: Env, message = 'Forbidden') {
  return json(req, env, { error: message }, { status: 403 });
}

export function serverError(req: Request, env: Env, err: unknown) {
  return json(req, env, { error: 'Internal server error' }, { status: 500 });
}

const COOKIE_NAME = 'bolt_session';

export function buildSessionCookie(token: string, maxAgeSec: number): string {
  return [
    `${COOKIE_NAME}=${token}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Domain=.crystalfield101.com',
  ].join('; ');
}

export function buildClearCookie(): string {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None`;
}

function parseCookie(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const pair of header.split(';')) {
    const [k, ...rest] = pair.trim().split('=');
    if (k) out[k] = rest.join('=');
  }
  return out;
}

export async function readSession(req: Request, env: Env, failClosed = false): Promise<SessionUser | null> {
  const cookies = parseCookie(req.headers.get('Cookie'));
  let token: string | null = cookies[COOKIE_NAME] || null;
  if (!token) {
    const auth = req.headers.get('Authorization');
    if (auth?.startsWith('Bearer ')) token = auth.slice(7);
  }
  if (!token) return null;

  const payload = await verifyJwt(token, env.JWT_SECRET);
  if (!payload) return null;

  const tokenGen = payload.gen ?? 0;
  try {
    const row = await env.DB.prepare(
      'SELECT token_generation FROM profiles WHERE id = ?'
    ).bind(payload.sub).first<{ token_generation: number | null }>();
    if (!row) return null;
    const currentGen = row.token_generation ?? 0;
    if (tokenGen !== currentGen) return null;
  } catch (error) {
    if (failClosed) throw error;
  }

  return { id: payload.sub, email: payload.email };
}

export async function requireAdmin(
  req: Request,
  env: Env,
  user: SessionUser,
): Promise<boolean> {
  if (user.email.toLowerCase().trim() === 'wadehuang77@gmail.com') {
    return true;
  }

  const row = await env.DB.prepare('SELECT id FROM admins WHERE id = ?')
    .bind(user.id)
    .first();
  return !!row;
}

export function isAllowedOrigin(req: Request, env: Env): boolean {
  const allowed = parseAllowed(env);
  if (allowed.includes('*')) return true;
  if (allowed.length === 0) return false;
  const origin = req.headers.get('Origin');
  if (origin && allowed.includes(origin)) return true;
  const referer = req.headers.get('Referer');
  if (referer) {
    try {
      const o = new URL(referer).origin;
      if (allowed.includes(o)) return true;
    } catch {
    }
  }
  return false;
}

export function validEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

const DEFAULT_MAX_BODY_BYTES = 64 * 1024;

export class PayloadTooLargeError extends Error {
  constructor() { super('payload too large'); this.name = 'PayloadTooLargeError'; }
}

export async function readBody<T = unknown>(
  req: Request,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES,
): Promise<T> {
  const lenHeader = req.headers.get('Content-Length');
  if (lenHeader && Number(lenHeader) > maxBytes) {
    throw new PayloadTooLargeError();
  }
  const text = await req.text();
  if (text.length > maxBytes) {
    throw new PayloadTooLargeError();
  }
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

export function payloadTooLarge(req: Request, env: Env): Response {
  return json(req, env, { error: 'Payload too large' }, { status: 413 });
}

export function clientIp(req: Request): string {
  return req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || 'unknown';
}

export async function rateLimit(
  env: Env,
  scope: string,
  key: string,
  max: number,
  windowSec: number,
  failClosed = false,
): Promise<{ allowed: boolean; remaining: number; unavailable?: boolean }> {
  const cutoff = new Date(Date.now() - windowSec * 1000).toISOString();
  try {
    const r = await env.DB.prepare(
      'SELECT COUNT(*) AS c FROM rate_limit_events WHERE scope = ? AND rl_key = ? AND created_at > ?'
    ).bind(scope, key, cutoff).first<{ c: number }>();
    const used = r?.c ?? 0;
    if (used >= max) return { allowed: false, remaining: 0 };

    await env.DB.prepare(
      'INSERT INTO rate_limit_events (id, scope, rl_key) VALUES (?, ?, ?)'
    ).bind(crypto.randomUUID(), scope, key).run();

    if (Math.random() < 0.01) {
      const stale = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      env.DB.prepare('DELETE FROM rate_limit_events WHERE created_at < ?')
        .bind(stale).run().catch(() => {});
    }

    return { allowed: true, remaining: max - used - 1 };
  } catch {
    return { allowed: !failClosed, remaining: failClosed ? 0 : max, ...(failClosed ? { unavailable: true } : {}) };
  }
}

export function tooManyRequests(req: Request, env: Env, message = '請求過於頻繁,請稍後再試') {
  return json(req, env, { error: message }, { status: 429 });
}
