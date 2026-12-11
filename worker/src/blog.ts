import { badRequest, Env, forbidden, json, readBody, readSession, requireAdmin } from './utils';

type BlogPostInput = { title?: unknown; slug?: unknown; description?: unknown; content?: unknown; status?: unknown };

const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();

export function slugifyTitle(title: string): string {
  const latin = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ').trim().replace(/[\s-]+/g, '-').replace(/^-+|-+$/g, '');
  return latin || `blog-${Date.now()}`;
}

async function uniqueSlug(env: Env, requested: string, excludeId?: string): Promise<string> {
  const base = slugifyTitle(requested);
  let candidate = base;
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const row = await env.DB.prepare('SELECT id FROM blog_posts WHERE slug = ?').bind(candidate).first<{ id: string }>();
    if (!row || row.id === excludeId) return candidate;
    candidate = `${base}-${suffix}`;
  }
  throw new Error('Unable to generate unique slug');
}

function mapPost(row: Record<string, unknown>) {
  return { id: row.id, title: row.title, slug: row.slug, description: row.description, content: row.content, status: row.status, publishedAt: row.published_at, createdAt: row.created_at, updatedAt: row.updated_at };
}

export async function listBlogPosts(req: Request, env: Env): Promise<Response> {
  const rows = await env.DB.prepare("SELECT id,title,slug,description,content,status,published_at,created_at,updated_at FROM blog_posts WHERE status='published' ORDER BY COALESCE(published_at, updated_at) DESC").all<Record<string, unknown>>();
  return json(req, env, { posts: rows.results.map(mapPost) });
}

export async function getBlogPost(req: Request, env: Env, slug: string): Promise<Response> {
  const row = await env.DB.prepare("SELECT id,title,slug,description,content,status,published_at,created_at,updated_at FROM blog_posts WHERE slug=? AND status='published'").bind(slug).first<Record<string, unknown>>();
  return row ? json(req, env, { post: mapPost(row) }) : json(req, env, { error: 'Not found' }, { status: 404 });
}

async function guard(req: Request, env: Env) {
  const user = await readSession(req, env);
  return user && await requireAdmin(req, env, user) ? user : null;
}

export async function adminListBlogPosts(req: Request, env: Env): Promise<Response> {
  if (!await guard(req, env)) return forbidden(req, env);
  const rows = await env.DB.prepare('SELECT id,title,slug,description,content,status,published_at,created_at,updated_at FROM blog_posts ORDER BY updated_at DESC').all<Record<string, unknown>>();
  return json(req, env, { posts: rows.results.map(mapPost) });
}

export async function adminCreateBlogPost(req: Request, env: Env): Promise<Response> {
  if (!await guard(req, env)) return forbidden(req, env);
  const body = await readBody<BlogPostInput>(req, 200_000);
  const title = text(body.title, 200); const content = text(body.content, 100_000); const description = text(body.description, 500);
  if (!title || !content) return badRequest(req, env, '標題與文章內容為必填');
  const status = body.status === 'published' ? 'published' : 'draft'; const timestamp = now(); const slug = await uniqueSlug(env, text(body.slug, 120) || title); const postId = id();
  await env.DB.prepare('INSERT INTO blog_posts (id,title,slug,description,content,status,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(postId, title, slug, description, content, status, status === 'published' ? timestamp : null, timestamp, timestamp).run();
  const row = await env.DB.prepare('SELECT id,title,slug,description,content,status,published_at,created_at,updated_at FROM blog_posts WHERE id=?').bind(postId).first<Record<string, unknown>>();
  return json(req, env, { post: row && mapPost(row) }, { status: 201 });
}

export async function adminUpdateBlogPost(req: Request, env: Env, postId: string): Promise<Response> {
  if (!await guard(req, env)) return forbidden(req, env);
  const body = await readBody<BlogPostInput>(req, 200_000); const current = await env.DB.prepare('SELECT * FROM blog_posts WHERE id=?').bind(postId).first<Record<string, unknown>>();
  if (!current) return json(req, env, { error: 'Not found' }, { status: 404 });
  const title = text(body.title ?? current.title, 200); const content = text(body.content ?? current.content, 100_000); const description = text(body.description ?? current.description, 500); const status = body.status === 'published' || (body.status === undefined && current.status === 'published') ? 'published' : 'draft';
  if (!title || !content) return badRequest(req, env, '標題與文章內容為必填');
  const slug = await uniqueSlug(env, text(body.slug ?? current.slug, 120) || title, postId); const timestamp = now();
  await env.DB.prepare('UPDATE blog_posts SET title=?,slug=?,description=?,content=?,status=?,published_at=?,updated_at=? WHERE id=?').bind(title, slug, description, content, status, status === 'published' ? (current.published_at || timestamp) : null, timestamp, postId).run();
  const row = await env.DB.prepare('SELECT id,title,slug,description,content,status,published_at,created_at,updated_at FROM blog_posts WHERE id=?').bind(postId).first<Record<string, unknown>>();
  return json(req, env, { post: row && mapPost(row) });
}

export async function adminDeleteBlogPost(req: Request, env: Env, postId: string): Promise<Response> {
  if (!await guard(req, env)) return forbidden(req, env);
  await env.DB.prepare('DELETE FROM blog_posts WHERE id=?').bind(postId).run();
  return json(req, env, { ok: true });
}
