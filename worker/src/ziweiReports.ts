import { badRequest, forbidden, json, readBody, readSession, unauthorized, type Env } from './utils';
import { isZiweiAdmin } from './ziweiPaid';

type ReportRow = { id: string; user_id: string; snapshot_id: string; entitlement_id: string; report_type: string; period_key: string; status: string; report_json: string | null; error_code: string | null; updated_at: string };

async function access(env: Env, userId: string, entitlementId: string, type: string, periodKey: string) {
  return env.DB.prepare(`SELECT e.id,e.snapshot_id FROM ziwei_entitlements e WHERE e.id=? AND e.user_id=? AND e.scope=? AND e.period_key=? AND e.status='active'`).bind(entitlementId, userId, type, periodKey).first<{ id: string; snapshot_id: string }>();
}

function reportText(snapshot: { chart_json: string; rules_version?: string }, type: string, periodKey: string) {
  const chart = JSON.parse(snapshot.chart_json) as { palaces?: Array<{ name: string; stars?: string[]; branch?: string }> };
  const palace = (name: string) => chart.palaces?.find(p => p.name === name);
  const career = palace('官祿'); const wealth = palace('財帛'); const relationship = palace('夫妻'); const fortune = palace('福德');
  if (type === 'natal_career') return { title: '事業與財富藍圖', period_key: periodKey, sections: [{ heading: '官祿宮做事風格', body: `${career?.name ?? '官祿宮'}（${career?.branch ?? ''}）${(career?.stars ?? []).join('、') || '目前沒有主星'}，適合先整理自己的節奏與可持續的方法。` }, { heading: '財帛宮資源管理', body: `${wealth?.name ?? '財帛宮'}（${wealth?.branch ?? ''}）${(wealth?.stars ?? []).join('、') || '目前沒有主星'}，可以觀察收入習慣、能力變現與守成方式。` }, { heading: '今天的小行動', body: '寫下目前最想累積的一項能力，安排一個本週可完成的小步驟。' }] };
  if (type === 'natal_relationship') return { title: '感情與親密關係', period_key: periodKey, sections: [{ heading: '夫妻宮互動線索', body: `${relationship?.name ?? '夫妻宮'}（${relationship?.branch ?? ''}）${(relationship?.stars ?? []).join('、') || '目前沒有主星'}，可用來觀察彼此靠近與溝通的方式。` }, { heading: '福德與子女宮', body: `福德宮${(fortune?.stars ?? []).join('、') || '目前沒有主星'}與子女宮的互動，提醒你在親密關係中保留說明感受的時間。` }, { heading: '今天的小行動', body: '選一件小事，用「我感受到……我希望……」說清楚自己的需要。' }] };
  if (type === 'annual') {
    const year = Number(periodKey); const stems = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']; const branches = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']; const start = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }[stems[((year - 4) % 10 + 10) % 10]] ?? 0;
    const months = Array.from({ length: 12 }, (_, i) => { const palaceIndex = chart.palaces?.findIndex(p => p.branch === branches[(2 + i) % 12]) ?? -1; const palace = chart.palaces?.[palaceIndex]; const startDate = new Date(Date.UTC(year, i, 1)); const endDate = new Date(Date.UTC(year, i + 1, 0)); return { month: i + 1, start: startDate.toISOString().slice(0, 10), end: endDate.toISOString().slice(0, 10), stem: stems[(start + i) % 10], branch: branches[(2 + i) % 12], palace: palace?.name ?? '命宮', stars: palace?.stars ?? [], advice: i % 2 === 0 ? '適合推進一個清楚的小目標。' : '適合盤整節奏，留意人際與合約細節。' }; });
    return { title: `${year} 年度流年攻略`, period_key: periodKey, rules_version: snapshot.rules_version ?? 'unknown', chapters: months };
  }
  return { title: '十年大限深解', period_key: periodKey, sections: [{ heading: '十年發展方向', body: `以${periodKey}這段大限為整理單位，結合本命強項，選一個值得持續投入的方向。` }, { heading: '近期小行動', body: '把方向拆成一個可在七天內完成的行動，並記錄回饋。' }] };
}

async function generate(env: Env, row: ReportRow) {
  const snapshot = await env.DB.prepare('SELECT chart_json,rules_version FROM ziwei_chart_snapshots WHERE id=? AND user_id=?').bind(row.snapshot_id, row.user_id).first<{ chart_json: string; rules_version: string }>();
  if (!snapshot) throw new Error('SNAPSHOT_NOT_FOUND');
  const report = reportText(snapshot, row.report_type, row.period_key);
  await env.DB.prepare("UPDATE ziwei_reports SET status='completed',report_json=?,error_code=NULL,lease_until=NULL,updated_at=datetime('now') WHERE id=? AND status='processing'").bind(JSON.stringify(report), row.id).run();
}

export async function generateReportsForOrder(env: Env, order: { id: string; user_id: string | null; item_id: string }): Promise<void> {
  if (!order.user_id || !order.item_id.startsWith('ziwei_')) return;
  const rows = await env.DB.prepare('SELECT id,snapshot_id,scope,period_key FROM ziwei_entitlements WHERE order_id=? AND user_id=? AND status=\'active\'').bind(order.id, order.user_id).all<{ id: string; snapshot_id: string; scope: string; period_key: string }>();
  for (const grant of rows.results) {
    const existing = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE user_id=? AND report_type=? AND period_key=?').bind(order.user_id, grant.scope, grant.period_key).first<ReportRow>();
    if (existing?.status === 'completed') continue;
    const id = existing?.id ?? crypto.randomUUID();
    await env.DB.prepare('INSERT OR IGNORE INTO ziwei_reports(id,user_id,snapshot_id,entitlement_id,report_type,period_key) VALUES (?,?,?,?,?,?)').bind(id, order.user_id, grant.snapshot_id, grant.id, grant.scope, grant.period_key).run();
    const row = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE id=? AND user_id=?').bind(id, order.user_id).first<ReportRow>();
    if (!row) continue;
    const claim = await env.DB.prepare("UPDATE ziwei_reports SET status='processing',lease_until=datetime('now','+2 minutes'),updated_at=datetime('now') WHERE id=? AND status IN ('pending','failed') RETURNING id").bind(row.id).first();
    if (claim) { try { await generate(env, { ...row, status: 'processing' }); } catch { await env.DB.prepare("UPDATE ziwei_reports SET status='failed',error_code='GENERATION_FAILED',lease_until=NULL,updated_at=datetime('now') WHERE id=?").bind(row.id).run(); } }
  }
}

export async function ziweiReports(req: Request, env: Env, path: string): Promise<Response> {
  const user = await readSession(req, env, true);
  if (!user) return unauthorized(req, env, '請先登入');
  if (req.method === 'GET' && path === '/api/ziwei/reports') {
    const rows = await env.DB.prepare('SELECT id,report_type,period_key,status,error_code,updated_at FROM ziwei_reports WHERE user_id=? ORDER BY updated_at DESC').bind(user.id).all();
    return json(req, env, { reports: rows.results });
  }
  const match = path.match(/^\/api\/ziwei\/reports\/([A-Za-z0-9_-]{1,80})(\/retry)?$/);
  if (!match) return badRequest(req, env, '報告路徑無效');
  const id = match[1];
  const row = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE id=? AND user_id=?').bind(id, user.id).first<ReportRow>();
  if (!row) return forbidden(req, env, '無法取得此報告');
  if (req.method === 'GET') return json(req, env, { report: { ...row, report: row.report_json ? JSON.parse(row.report_json) : null } });
  if (req.method !== 'POST' || !match[2]) return badRequest(req, env, '報告操作無效');
  const claim = await env.DB.prepare("UPDATE ziwei_reports SET status='processing',error_code=NULL,lease_until=datetime('now','+2 minutes'),updated_at=datetime('now') WHERE id=? AND user_id=? AND status IN ('pending','failed') RETURNING id").bind(id, user.id).first();
  if (!claim) return json(req, env, { id, status: row.status }, { status: 202 });
  try { await generate(env, { ...row, status: 'processing' }); return json(req, env, { id, status: 'completed' }); }
  catch { await env.DB.prepare("UPDATE ziwei_reports SET status='failed',error_code='GENERATION_FAILED',lease_until=NULL,updated_at=datetime('now') WHERE id=?").bind(id).run(); return json(req, env, { id, status: 'failed', error: '報告生成失敗，請稍後重試' }, { status: 502 }); }
}

export async function createZiweiReport(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env, true); if (!user) return unauthorized(req, env, '請先登入');
  const body = await readBody<{ entitlement_id?: string; report_type?: string; period_key?: string }>(req);
  const type = body.report_type ?? ''; const period = body.period_key ?? ''; const ent = body.entitlement_id ?? '';
  if (!['natal_career', 'natal_relationship', 'decade', 'annual'].includes(type) || !ent || !period) return badRequest(req, env, '報告參數無效');
  let grant = await access(env, user.id, ent, type, period);
  if (!grant && await isZiweiAdmin(req, env, user)) {
    const snapshot = await env.DB.prepare('SELECT id FROM ziwei_chart_snapshots WHERE id=? AND user_id=?').bind(ent, user.id).first<{ id: string }>();
    if (!snapshot) return forbidden(req, env, '管理者仍需提供自己的命盤快照');
    const orderId = `ziwei-admin-${crypto.randomUUID()}`;
    await env.DB.prepare("INSERT OR IGNORE INTO orders(id,merchant_trade_no,user_id,email,item_type,item_id,item_name,amount,status) VALUES (?,?,?,?,?,?,?,?, 'complimentary')").bind(orderId, orderId.slice(0, 20), user.id, user.email, 'ziwei_admin', type, '紫微管理者免費報告', 0).run();
    const entitlementId = crypto.randomUUID();
    await env.DB.prepare('INSERT OR IGNORE INTO ziwei_entitlements(id,user_id,snapshot_id,order_id,scope,period_key) VALUES (?,?,?,?,?,?)').bind(entitlementId, user.id, snapshot.id, orderId, type, period).run();
    grant = { id: entitlementId, snapshot_id: snapshot.id };
  }
  if (!grant) return forbidden(req, env, '尚未取得此報告授權');
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT OR IGNORE INTO ziwei_reports(id,user_id,snapshot_id,entitlement_id,report_type,period_key) VALUES (?,?,?,?,?,?)').bind(id, user.id, grant.snapshot_id, ent, type, period).run();
  const row = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE user_id=? AND report_type=? AND period_key=?').bind(user.id, type, period).first<ReportRow>();
  if (!row) return badRequest(req, env, '報告建立失敗');
  const claim = await env.DB.prepare("UPDATE ziwei_reports SET status='processing',lease_until=datetime('now','+2 minutes') WHERE id=? AND status='pending' RETURNING id").bind(row.id).first();
  if (claim) { try { await generate(env, { ...row, status: 'processing' }); } catch { await env.DB.prepare("UPDATE ziwei_reports SET status='failed',error_code='GENERATION_FAILED' WHERE id=?").bind(row.id).run(); } }
  return json(req, env, { id: row.id, status: claim ? 'completed' : row.status }, { status: 201 });
}
