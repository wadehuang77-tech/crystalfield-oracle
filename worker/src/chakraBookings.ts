import { sendEmail } from './email';
import { json, readBody, readSession, requireAdmin, SessionUser, unauthorized, forbidden, type Env } from './utils';

type BookingBody = { name?: string; contact?: string; preferredTime?: string; note?: string; primaryChakra?: string; secondaryChakra?: string };

export async function createChakraBooking(req: Request, env: Env): Promise<Response> {
  const body = await readBody<BookingBody>(req);
  const name = body.name?.trim(); const contact = body.contact?.trim(); const preferredTime = body.preferredTime?.trim();
  if (!name || !contact || !preferredTime || !body.primaryChakra || !body.secondaryChakra) return json(req, env, { error: '請完整填寫預約資料' }, { status: 400 });
  const user = await readSession(req, env);
  const id = crypto.randomUUID(); const note = body.note?.trim() || '';
  await env.DB.prepare('INSERT INTO chakra_bookings (id,user_id,name,contact,preferred_time,note,primary_chakra,secondary_chakra) VALUES (?,?,?,?,?,?,?,?)').bind(id, user?.id ?? null, name.slice(0,100), contact.slice(0,200), preferredTime.slice(0,100), note.slice(0,2000), body.primaryChakra, body.secondaryChakra).run();
  try { await sendEmail(env, { to: 'wadehuang77@gmail.com', subject: `脈輪光體淨化新預約：${name}`, text: `姓名：${name}\n聯絡方式：${contact}\n方便時段：${preferredTime}\n最需平衡：${body.primaryChakra}\n次要平衡：${body.secondaryChakra}\n補充：${note}`, html: `<h2>脈輪光體淨化新預約</h2><p>姓名：${name}</p><p>聯絡方式：${contact}</p><p>方便時段：${preferredTime}</p><p>最需平衡：${body.primaryChakra}</p><p>次要平衡：${body.secondaryChakra}</p><p>補充：${note || '—'}</p>` }); } catch (error) { console.error('chakra booking email failed', error); }
  return json(req, env, { ok: true, id });
}

async function guard(req: Request, env: Env): Promise<SessionUser | Response> { const user = await readSession(req, env); if (!user) return unauthorized(req, env); if (!(await requireAdmin(req, env, user))) return forbidden(req, env); return user; }
export async function listChakraBookings(req: Request, env: Env): Promise<Response> { const result = await guard(req, env); if (result instanceof Response) return result; const rows = await env.DB.prepare('SELECT * FROM chakra_bookings ORDER BY created_at DESC LIMIT 500').all(); return json(req, env, { bookings: rows.results || [] }); }
