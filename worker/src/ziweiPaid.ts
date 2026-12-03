import { badRequest, forbidden, json, readBody, readSession, requireAdmin, unauthorized, type Env } from './utils';

export const ZIWEI_PRODUCTS = new Set(['ziwei_natal', 'ziwei_decade', 'ziwei_annual', 'ziwei_full']);
export type ZiweiScope = 'natal_career' | 'natal_relationship' | 'decade' | 'annual';
export async function isZiweiAdmin(req: Request, env: Env, user: { id: string; email: string }): Promise<boolean> {
  return user.email.toLowerCase() === 'wadehuang77@gmail.com' && await requireAdmin(req, env, user);
}

export function isZiweiProduct(itemId: string): boolean { return ZIWEI_PRODUCTS.has(itemId); }

export function ziweiScopes(itemId: string, periodKey: string): Array<{ scope: ZiweiScope; periodKey: string }> {
  if (itemId === 'ziwei_natal') return [{ scope: 'natal_career', periodKey: 'natal' }, { scope: 'natal_relationship', periodKey: 'natal' }];
  if (itemId === 'ziwei_decade') return [{ scope: 'decade', periodKey }];
  if (itemId === 'ziwei_annual') return [{ scope: 'annual', periodKey }];
  if (itemId === 'ziwei_full') return [{ scope: 'natal_career', periodKey: 'natal' }, { scope: 'natal_relationship', periodKey: 'natal' }, { scope: 'decade', periodKey: periodKey.split('|')[0] }, { scope: 'annual', periodKey: periodKey.split('|')[1] ?? '' }];
  return [];
}

export function ziweiPeriodError(product: string, period: string, chart: { limits?: Array<{ label: string }> }): string | null {
  const [decade, year] = product === 'ziwei_full' ? period.split('|') : [product === 'ziwei_decade' ? period : '', product === 'ziwei_annual' ? period : ''];
  if (product === 'ziwei_natal') return period === 'natal' ? null : "期間必須為本命";
  if (product === 'ziwei_decade' || product === 'ziwei_full') {
    if (!decade) return "請選擇大限歲段";
    if (!chart.limits?.some(limit => limit.label === decade)) return "所選大限不屬於此命盤";
  }
  if (product === 'ziwei_annual' || product === 'ziwei_full') {
    if (!year) return "請選擇流年年份";
    if (!/^\d{4}$/.test(year) || +year < 1900 || +year > 2100) return "流年年份無效";
  }
  return ziweiScopes(product, period).length && (product !== 'ziwei_full' || period.split('|').length === 2) ? null : "商品或期間無效";
}

export async function grantZiweiOrder(env: Env, order: { id: string; user_id: string | null; item_id: string; picks_payload: string | null }): Promise<void> {
  if (!order.user_id || !isZiweiProduct(order.item_id)) return;
  const paid = await env.DB.prepare("SELECT id FROM orders WHERE id=? AND user_id=? AND status IN ('paid','complimentary')").bind(order.id, order.user_id).first();
  if (!paid) return;
  let payload: { snapshot_id?: string; period_key?: string } = {};
  try { payload = JSON.parse(order.picks_payload ?? '{}'); } catch { return; }
  if (!payload.snapshot_id || !payload.period_key) return;
  const snapshot = await env.DB.prepare('SELECT id,chart_json FROM ziwei_chart_snapshots WHERE id = ? AND user_id = ?').bind(payload.snapshot_id, order.user_id).first<{ id: string; chart_json: string }>();
  if (!snapshot || ziweiPeriodError(order.item_id, payload.period_key, JSON.parse(snapshot.chart_json))) return;
  for (const grant of ziweiScopes(order.item_id, payload.period_key)) {
    const entitlementId = crypto.randomUUID();
    await env.DB.prepare(`INSERT OR IGNORE INTO ziwei_entitlements (id,user_id,snapshot_id,order_id,scope,period_key) VALUES (?,?,?,?,?,?)`)
      .bind(entitlementId, order.user_id, payload.snapshot_id, order.id, grant.scope, grant.periodKey).run();
  }
}

export async function ziweiSnapshot(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env);
  if (!user) return unauthorized(req, env, '請先登入以保存紫微命盤');
  if (req.method === 'GET') {
    const rows = await env.DB.prepare('SELECT id,input_json,chart_json,rules_version,created_at FROM ziwei_chart_snapshots WHERE user_id=? ORDER BY created_at DESC').bind(user.id).all();
    return json(req, env, { snapshots: rows.results });
  }
  const body = await readBody<{ input?: unknown; chart?: unknown; rules_version?: unknown }>(req);
  if (!body.input || !body.chart || typeof body.rules_version !== 'string' || body.rules_version.length > 80) return badRequest(req, env, '紫微命盤資料不完整');
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO ziwei_chart_snapshots(id,user_id,input_json,chart_json,rules_version) VALUES (?,?,?,?,?)').bind(id, user.id, JSON.stringify(body.input), JSON.stringify(body.chart), body.rules_version).run();
  return json(req, env, { id, rules_version: body.rules_version }, { status: 201 });
}

export async function ziweiCheckoutPreview(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env, true);
  if (!user) return unauthorized(req, env, '請先登入');
  const body = await readBody<{ product_code?: string; snapshot_id?: string; period_key?: string }>(req);
  const product = body.product_code ?? ''; const snapshotId = body.snapshot_id ?? ''; const periodKey = body.period_key ?? '';
  const catalog: Record<string, { name: string; amount: number; scope: string; enabled: boolean }> = {
    ziwei_natal: { name: '紫微斗數｜本命深解', amount: 399, scope: '本命兩篇', enabled: true },
    ziwei_decade: { name: '紫微斗數｜十年大限深解', amount: 499, scope: '指定大限', enabled: true },
    ziwei_annual: { name: '紫微斗數｜年度流年攻略', amount: 399, scope: '指定流年', enabled: true },
    ziwei_full: { name: '紫微斗數｜全套深解', amount: 999, scope: '本命兩篇、指定大限與指定流年', enabled: true },
  };
  const item = catalog[product]; if (!item) return badRequest(req, env, '商品代碼無效');
  const snapshot = await env.DB.prepare('SELECT id,chart_json FROM ziwei_chart_snapshots WHERE id=? AND user_id=?').bind(snapshotId, user.id).first<{ id: string; chart_json: string }>();
  if (!snapshot) return forbidden(req, env, '命盤不屬於目前會員');
  let reason: string | null = "命盤資料無效";
  try { reason = ziweiPeriodError(product, periodKey, JSON.parse(snapshot.chart_json)); } catch {}
  const valid = !reason;
  const canCheckout = valid && (item.enabled || env.ZIWEI_TEST_CHECKOUT_ENABLED === '1' || await isZiweiAdmin(req, env, user));
  return json(req, env, { product: { code: product, name: item.name, amount: item.amount, currency: 'TWD' }, snapshot_id: snapshot.id, period_key: valid ? periodKey : null, authorization_scope: item.scope, can_checkout: canCheckout, reason: canCheckout ? null : (valid ? '正式商品尚未開放結帳' : reason) });
}
