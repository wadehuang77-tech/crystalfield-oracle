import { badRequest, Env, forbidden, json, readBody, readSession, requireAdmin, unauthorized } from './utils';

export async function codexCourseConfig(req: Request, env: Env) {
  const row = await env.DB.prepare("SELECT video_url FROM codex_course_settings WHERE id = 'default'").first<{ video_url: string }>();
  return json(req, env, { videoUrl: row?.video_url || '' });
}

export async function adminCodexCourseConfig(req: Request, env: Env) {
  const user = await readSession(req, env);
  if (!user) return unauthorized(req, env);
  if (!(await requireAdmin(req, env, user))) return forbidden(req, env);
  if (req.method === 'GET') return codexCourseConfig(req, env);
  const body = await readBody<{ video_url?: string }>(req);
  const videoUrl = typeof body.video_url === 'string' ? body.video_url.trim().slice(0, 500) : '';
  if (videoUrl && videoUrl.length < 6) return badRequest(req, env, '影片網址或 ID 格式錯誤');
  await env.DB.prepare("INSERT INTO codex_course_settings (id, video_url, updated_at) VALUES ('default', ?, datetime('now')) ON CONFLICT(id) DO UPDATE SET video_url = excluded.video_url, updated_at = excluded.updated_at").bind(videoUrl).run();
  return json(req, env, { videoUrl });
}
