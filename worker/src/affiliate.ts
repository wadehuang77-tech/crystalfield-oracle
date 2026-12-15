import { json, readBody, readSession, requireAdmin, type Env } from './utils';

const validStatus = new Set(['approved', 'rejected', 'suspended']);
function link(code: string | null): string | null { return code ? `https://www.crystalfield101.com/?ref=${encodeURIComponent(code)}` : null; }
function cookie(req: Request, name: string): string | null { return req.headers.get('Cookie')?.split(';').map(v => v.trim()).find(v => v.startsWith(`${name}=`))?.slice(name.length + 1) ?? null; }

export async function affiliateClick(req: Request, env: Env, code: string): Promise<Response> {
  const row = await env.DB.prepare(`SELECT a.id FROM affiliate_codes c JOIN affiliate_applications a ON a.id=c.affiliate_id WHERE c.code=? AND c.active=1 AND a.status='approved'`).bind(code).first<{id:string}>();
  if (!row) return json(req, env, { error: 'INVALID_REFERRAL' }, { status: 404 });
  const id = crypto.randomUUID();
  await env.DB.prepare(`INSERT INTO affiliate_clicks (id,affiliate_id,code,expires_at) VALUES (?,?,?,datetime('now','+30 days'))`).bind(id, row.id, code).run();
  return new Response(null, { status: 204, headers: { 'Set-Cookie': `cf_affiliate=${encodeURIComponent(code)}; Max-Age=2592000; Path=/; Secure; HttpOnly; SameSite=Lax` } });
}

export async function attributeAffiliateOrder(req: Request, env: Env, orderId: string, buyerId: string | null): Promise<void> {
  const code = cookie(req, 'cf_affiliate'); if (!code) return;
  const row = await env.DB.prepare(`SELECT c.affiliate_id,c.user_id,cl.id click_id,cl.expires_at FROM affiliate_codes c JOIN affiliate_applications a ON a.id=c.affiliate_id LEFT JOIN affiliate_clicks cl ON cl.code=c.code AND cl.expires_at>datetime('now') WHERE c.code=? AND c.active=1 AND a.status='approved' ORDER BY cl.clicked_at DESC LIMIT 1`).bind(code).first<{affiliate_id:string;user_id:string;click_id:string|null;expires_at:string}>();
  if (!row || row.user_id === buyerId) return;
  await env.DB.prepare(`INSERT OR IGNORE INTO affiliate_attributions (id,order_id,affiliate_id,click_id,expires_at) VALUES (?,?,?,?,?)`).bind(crypto.randomUUID(), orderId, row.affiliate_id, row.click_id, row.expires_at).run();
}

export async function createAffiliateCommission(env: Env, orderId: string, amount: number, reference: string): Promise<void> {
  if (!Number.isInteger(amount) || amount <= 0) return;
  await env.DB.prepare(`INSERT OR IGNORE INTO affiliate_commissions (id,order_id,affiliate_id,net_amount,rate_bps,commission_amount,status,eligible_at) SELECT ?,order_id,affiliate_id,?,3000,CAST(? * 30 / 100 AS INTEGER),'pending',datetime('now','+14 days') FROM affiliate_attributions WHERE order_id=?`).bind(crypto.randomUUID(), amount, amount, orderId).run();
}

export async function reverseAffiliateCommission(env: Env, orderId: string, reference: string, amount: number): Promise<void> {
  await env.DB.prepare(`UPDATE affiliate_commissions SET reversed_amount=MIN(commission_amount,reversed_amount+?), status='reversed', updated_at=datetime('now') WHERE order_id=?`).bind(amount, orderId).run();
  await env.DB.prepare(`INSERT OR IGNORE INTO payment_adjustments (id,order_id,ledger_id,adjustment_type,amount,provider_reference,note) SELECT ?,?,?, 'full_refund',?,?, 'affiliate commission reversal' FROM payment_ledger WHERE order_id=? AND event_type='payment_succeeded' ORDER BY created_at LIMIT 1`).bind(crypto.randomUUID(), orderId, `affiliate-ledger-${orderId}`, amount, reference, orderId).run().catch(() => {});
}

export async function reconcileSubscriptionCommission(env: Env, merchantTradeNo: string, amount: number, reference: string): Promise<void> {
  const order = await env.DB.prepare('SELECT id FROM orders WHERE merchant_trade_no=? LIMIT 1').bind(merchantTradeNo).first<{id:string}>();
  if (!order || amount <= 0) return;
  await env.DB.prepare(`UPDATE affiliate_commissions SET net_amount=net_amount+?,commission_amount=CAST((net_amount+?)*30/100 AS INTEGER),updated_at=datetime('now') WHERE order_id=?`).bind(amount, amount, order.id).run();
  await env.DB.prepare(`INSERT OR IGNORE INTO payment_ledger (id,order_id,event_type,amount,provider_reference,idempotency_key) VALUES (?,?,?,?,?,?)`).bind(crypto.randomUUID(), order.id, 'payment_succeeded', amount, reference, `tarot-renewal:${reference}`).run();
}

export async function adminAffiliateRefund(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env); if (!user || !await requireAdmin(req, env, user)) return json(req, env, { error: 'ADMIN_REQUIRED' }, { status: 403 });
  const body = await readBody<{order_id?:string;amount?:number;reference?:string}>(req);
  if (!body || typeof body.order_id !== 'string' || typeof body.amount !== 'number' || !Number.isInteger(body.amount) || body.amount <= 0 || typeof body.reference !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(body.reference)) return json(req, env, { error: 'INVALID_INPUT' }, { status: 400 });
  const order = await env.DB.prepare('SELECT amount FROM orders WHERE id=?').bind(body.order_id).first<{amount:number}>(); if (!order) return json(req, env, { error: 'NOT_FOUND' }, { status: 404 });
  const refundAmount: number = body.amount;
  const netAmount = Math.max(0, order.amount - refundAmount);
  const commission = Math.floor(netAmount * 30 / 100);
  await env.DB.prepare(`UPDATE affiliate_commissions SET net_amount=?,commission_amount=?,reversed_amount=MAX(0,commission_amount-?),status=CASE WHEN ?=0 THEN 'reversed' ELSE status END,updated_at=datetime('now') WHERE order_id=?`).bind(netAmount, commission, commission, commission, body.order_id).run();
  await env.DB.prepare(`INSERT OR IGNORE INTO payment_ledger (id,order_id,event_type,amount,provider_reference,idempotency_key) VALUES (?,?,?,?,?,?)`).bind(crypto.randomUUID(), body.order_id, 'refund', refundAmount, body.reference, `refund:${body.reference}`).run();
  return json(req, env, { ok: true, net_amount: netAmount, commission_amount: commission });
}

export async function affiliateSettlement(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env); if (!user || !await requireAdmin(req, env, user)) return json(req, env, { error: 'ADMIN_REQUIRED' }, { status: 403 });
  await env.DB.prepare(`UPDATE affiliate_commissions SET status='eligible',updated_at=datetime('now') WHERE status='pending' AND eligible_at<=datetime('now') AND reversed_amount<commission_amount`).run();
  const rows = await env.DB.prepare(`SELECT affiliate_id,SUM(commission_amount-reversed_amount) amount FROM affiliate_commissions WHERE status='eligible' GROUP BY affiliate_id HAVING amount>=1000`).all<{affiliate_id:string;amount:number}>();
  for (const row of rows.results) await env.DB.prepare(`INSERT OR IGNORE INTO affiliate_settlements (id,affiliate_id,period,amount,status) VALUES (?,?,strftime('%Y-%m','now'),?,'payable')`).bind(crypto.randomUUID(), row.affiliate_id, row.amount).run();
  return json(req, env, { ok: true, eligible: rows.results.length });
}

export async function affiliateMe(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env); if (!user) return json(req, env, { error: 'LOGIN_REQUIRED' }, { status: 401 });
  const application = await env.DB.prepare('SELECT id,display_name,contact_email,status,review_reason,created_at,updated_at FROM affiliate_applications WHERE user_id=?').bind(user.id).first();
  const code = await env.DB.prepare('SELECT code FROM affiliate_codes WHERE user_id=? AND active=1').bind(user.id).first<{code:string}>();
  const summary = await env.DB.prepare(`SELECT COALESCE(SUM(CASE WHEN status IN ('pending','eligible','payable') THEN commission_amount-reversed_amount ELSE 0 END),0) total, COUNT(*) orders FROM affiliate_commissions WHERE affiliate_id=(SELECT id FROM affiliate_applications WHERE user_id=?)`).bind(user.id).first();
  const commissions = await env.DB.prepare(`SELECT order_id,net_amount,commission_amount,status,eligible_at,created_at FROM affiliate_commissions WHERE affiliate_id=(SELECT id FROM affiliate_applications WHERE user_id=?) ORDER BY created_at DESC LIMIT 100`).bind(user.id).all();
  return json(req, env, { application, code: code?.code ?? null, link: link(code?.code ?? null), summary, commissions: commissions.results });
}

export async function affiliateApply(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env); if (!user) return json(req, env, { error: 'LOGIN_REQUIRED' }, { status: 401 });
  const body = await readBody<Record<string, unknown>>(req, 4096);
  if (!body || typeof body.display_name !== 'string' || body.display_name.trim().length < 1 || body.display_name.length > 100 || typeof body.contact_email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.contact_email) || typeof body.remittance_data !== 'string' || body.remittance_data.length > 2000 || body.consent !== true) return json(req, env, { error: 'INVALID_INPUT' }, { status: 400 });
  await env.DB.prepare(`INSERT INTO affiliate_applications (id,user_id,display_name,contact_email,remittance_data,consent_at) VALUES (?,?,?,?,?,datetime('now')) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,contact_email=excluded.contact_email,remittance_data=excluded.remittance_data,consent_at=excluded.consent_at,status='pending',updated_at=datetime('now')`).bind(crypto.randomUUID(), user.id, body.display_name.trim(), body.contact_email.toLowerCase().trim(), body.remittance_data.trim()).run();
  return json(req, env, { ok: true, status: 'pending' });
}

export async function adminAffiliates(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env); if (!user || !await requireAdmin(req, env, user)) return json(req, env, { error: 'ADMIN_REQUIRED' }, { status: 403 });
  const [applications, commissions, settlements] = await Promise.all([
    env.DB.prepare('SELECT id,user_id,display_name,contact_email,status,review_reason,created_at,updated_at FROM affiliate_applications ORDER BY created_at DESC').all(),
    env.DB.prepare('SELECT * FROM affiliate_commissions ORDER BY created_at DESC LIMIT 500').all(),
    env.DB.prepare(`SELECT s.id settlement_id,s.affiliate_id,COALESCE(a.display_name,'') affiliate_display_name,s.period,s.amount,s.status,p.paid_at,p.method,p.note,s.created_at FROM affiliate_settlements s LEFT JOIN affiliate_applications a ON a.id=s.affiliate_id LEFT JOIN affiliate_payouts p ON p.settlement_id=s.id ORDER BY s.created_at DESC LIMIT 200`).all(),
  ]);
  return json(req, env, { applications: applications.results, commissions: commissions.results, settlements: settlements.results });
}

export async function adminMarkAffiliatePaid(req: Request, env: Env, settlementId: string): Promise<Response> {
  const user = await readSession(req, env); if (!user || !await requireAdmin(req, env, user)) return json(req, env, { error: 'ADMIN_REQUIRED' }, { status: 403 });
  const body = await readBody<{amount?:number;paid_at?:string;method?:string;note?:string}>(req);
  if (!body || typeof body.amount !== 'number' || !Number.isInteger(body.amount) || body.amount <= 0 || typeof body.paid_at !== 'string' || Number.isNaN(Date.parse(body.paid_at)) || typeof body.method !== 'string' || body.method.length < 1 || body.method.length > 100 || (body.note !== undefined && (typeof body.note !== 'string' || body.note.length > 1000))) return json(req, env, { error: 'INVALID_INPUT' }, { status: 400 });
  const settlement = await env.DB.prepare('SELECT id,amount,status FROM affiliate_settlements WHERE id=?').bind(settlementId).first<{id:string;amount:number;status:string}>();
  if (!settlement) return json(req, env, { error: 'NOT_FOUND' }, { status: 404 });
  if (settlement.status === 'paid') return json(req, env, { ok: true, already_paid: true });
  if (settlement.status !== 'payable' || body.amount !== settlement.amount) return json(req, env, { error: 'SETTLEMENT_CONFLICT' }, { status: 409 });
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO affiliate_payouts (id,settlement_id,amount,paid_at,method,note,operator_id) VALUES (?,?,?,?,?,?,?)`).bind(crypto.randomUUID(), settlement.id, body.amount, body.paid_at, body.method.trim(), body.note?.trim() || null, user.id),
    env.DB.prepare(`UPDATE affiliate_settlements SET status='paid' WHERE id=? AND status='payable'`).bind(settlement.id),
    env.DB.prepare(`INSERT INTO affiliate_audit_logs (id,actor_id,action,target_id,metadata_json) VALUES (?,?,?,?,?)`).bind(crypto.randomUUID(), user.id, 'affiliate_payout_completed', settlement.id, JSON.stringify({ amount: body.amount, paid_at: body.paid_at, method: body.method.trim() })),
  ]);
  return json(req, env, { ok: true, status: 'paid', paid_at: body.paid_at });
}

export async function adminAffiliateRemittance(req: Request, env: Env, affiliateId: string): Promise<Response> {
  const user = await readSession(req, env); if (!user || !await requireAdmin(req, env, user)) return json(req, env, { error: 'ADMIN_REQUIRED' }, { status: 403 });
  const row = await env.DB.prepare('SELECT id,display_name,remittance_data FROM affiliate_applications WHERE id=?').bind(affiliateId).first<{id:string;display_name:string;remittance_data:string}>();
  if (!row) return json(req, env, { error: 'NOT_FOUND' }, { status: 404 });
  await env.DB.prepare('INSERT INTO affiliate_audit_logs (id,actor_id,action,target_id,metadata_json) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), user.id, 'affiliate_remittance_viewed', row.id, JSON.stringify({})).run();
  return json(req, env, { display_name: row.display_name || '未提供名稱', remittance_data: row.remittance_data });
}

export async function adminReviewAffiliate(req: Request, env: Env, id: string): Promise<Response> {
  const user = await readSession(req, env); if (!user || !await requireAdmin(req, env, user)) return json(req, env, { error: 'ADMIN_REQUIRED' }, { status: 403 });
  const body = await readBody<{status?: string;reason?: string}>(req); if (!body || !validStatus.has(String(body.status)) || (body.reason !== undefined && (typeof body.reason !== 'string' || body.reason.length > 1000))) return json(req, env, { error: 'INVALID_STATUS' }, { status: 400 });
  const app = await env.DB.prepare('SELECT id,user_id FROM affiliate_applications WHERE id=?').bind(id).first<{id:string;user_id:string}>(); if (!app) return json(req, env, { error: 'NOT_FOUND' }, { status: 404 });
  await env.DB.prepare('UPDATE affiliate_applications SET status=?,review_reason=?,reviewed_by=?,reviewed_at=datetime(\'now\'),updated_at=datetime(\'now\') WHERE id=?').bind(body.status, body.reason?.trim() || null, user.id, id).run();
  if (body.status === 'approved') await env.DB.prepare(`INSERT OR IGNORE INTO affiliate_codes (id,affiliate_id,user_id,code) VALUES (?,?,?,?)`).bind(crypto.randomUUID(), id, app.user_id, `CF${crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`).run();
  if (body.status !== 'approved') await env.DB.prepare('UPDATE affiliate_codes SET active=0 WHERE affiliate_id=?').bind(id).run();
  await env.DB.prepare('INSERT INTO affiliate_audit_logs (id,actor_id,action,target_id,metadata_json) VALUES (?,?,?,?,?)').bind(crypto.randomUUID(), user.id, `affiliate_${body.status}`, id, JSON.stringify({})).run();
  return json(req, env, { ok: true, status: body.status });
}
