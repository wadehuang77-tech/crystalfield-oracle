import { sendEmail } from './email';
import { json, readBody, readSession, requireAdmin, SessionUser, unauthorized, forbidden, type Env } from './utils';

type BookingBody = { name?: string; contact?: string; phone?: string; preferredTime?: string; note?: string; primaryChakra?: string; secondaryChakra?: string; productPlan?: string };

export async function createChakraBooking(req: Request, env: Env): Promise<Response> {
  const body = await readBody<BookingBody>(req);
  const name = body.name?.trim(); const contact = body.contact?.trim(); const phone = body.phone?.trim(); const preferredTime = body.preferredTime?.trim();
  if (!name || !contact || !preferredTime || !body.primaryChakra || !body.secondaryChakra) return json(req, env, { error: '請完整填寫預約資料' }, { status: 400 });
  const user = await readSession(req, env);
  const id = crypto.randomUUID(); const note = body.note?.trim() || '';
  const productPlan = body.productPlan?.trim() || '脈輪光體淨化';
  const storedNote = productPlan === '脈輪光體淨化' ? note : `【預約項目】${productPlan}\n${note}`;
  const contactWithPhone = phone ? `${contact}｜手機：${phone}` : contact;
  await env.DB.prepare('INSERT INTO chakra_bookings (id,user_id,name,contact,preferred_time,note,primary_chakra,secondary_chakra) VALUES (?,?,?,?,?,?,?,?)').bind(id, user?.id ?? null, name.slice(0,100), contactWithPhone.slice(0,200), preferredTime.slice(0,100), storedNote.slice(0,2000), body.primaryChakra, body.secondaryChakra).run();
  try { await sendEmail(env, { to: 'wadehuang77@gmail.com', subject: `${productPlan}新預約：${name}`, text: `方案：${productPlan}\n姓名：${name}\n聯絡方式：${contact}\n手機：${phone}\n方便時段：${preferredTime}\n最需平衡：${body.primaryChakra}\n次要平衡：${body.secondaryChakra}\n補充：${note}`, html: `<h2>${productPlan}新預約</h2><p>姓名：${name}</p><p>聯絡方式：${contact}</p><p>手機：${phone}</p><p>方便時段：${preferredTime}</p><p>方案：${productPlan}</p><p>補充：${note || '—'}</p>` }); } catch (error) { console.error('chakra booking email failed', error); }
  return json(req, env, { ok: true, id });
}

async function guard(req: Request, env: Env): Promise<SessionUser | Response> { const user = await readSession(req, env); if (!user) return unauthorized(req, env); if (!(await requireAdmin(req, env, user))) return forbidden(req, env); return user; }
export async function listChakraBookings(req: Request, env: Env): Promise<Response> { const result = await guard(req, env); if (result instanceof Response) return result; const rows = await env.DB.prepare('SELECT * FROM chakra_bookings ORDER BY created_at DESC LIMIT 500').all(); return json(req, env, { bookings: rows.results || [] }); }
