import { badRequest, json, readBody, readSession, unauthorized, type Env } from './utils';

export const ZIWEI_PRODUCTS = new Set(['ziwei_natal', 'ziwei_decade', 'ziwei_annual', 'ziwei_full']);
export type ZiweiScope = 'natal_career' | 'natal_relationship' | 'decade' | 'annual';

export function isZiweiProduct(itemId: string): boolean { return ZIWEI_PRODUCTS.has(itemId); }

export function ziweiScopes(itemId: string, periodKey: string): Array<{ scope: ZiweiScope; periodKey: string }> {
  if (itemId === 'ziwei_natal') return [{ scope: 'natal_career', periodKey: 'natal' }, { scope: 'natal_relationship', periodKey: 'natal' }];
  if (itemId === 'ziwei_decade') return [{ scope: 'decade', periodKey }];
  if (itemId === 'ziwei_annual') return [{ scope: 'annual', periodKey }];
  if (itemId === 'ziwei_full') return [{ scope: 'natal_career', periodKey: 'natal' }, { scope: 'natal_relationship', periodKey: 'natal' }, { scope: 'decade', periodKey: periodKey.split('|')[0] }, { scope: 'annual', periodKey: periodKey.split('|')[1] ?? '' }];
  return [];
}

export async function grantZiweiOrder(env: Env, order: { id: string; user_id: string | null; item_id: string; picks_payload: string | null }): Promise<void> {
  if (!order.user_id || !isZiweiProduct(order.item_id)) return;
  let payload: { snapshot_id?: string; period_key?: string } = {};
  try { payload = JSON.parse(order.picks_payload ?? '{}'); } catch { return; }
  if (!payload.snapshot_id || !payload.period_key) return;
  const snapshot = await env.DB.prepare('SELECT id FROM ziwei_chart_snapshots WHERE id = ? AND user_id = ?').bind(payload.snapshot_id, order.user_id).first();
  if (!snapshot) return;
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
    const rows = await env.DB.prepare('SELECT id,input_json,chart_json,rules_version,created_at FROM ziwei_chart_snapshots WHERE user_id=? ORDER BY created_at DESC LIMIT 20').bind(user.id).all();
    return json(req, env, { snapshots: rows.results });
  }
  const body = await readBody<{ input?: unknown; chart?: unknown; rules_version?: unknown }>(req);
  if (!body.input || !body.chart || typeof body.rules_version !== 'string' || body.rules_version.length > 80) return badRequest(req, env, '紫微命盤資料不完整');
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO ziwei_chart_snapshots(id,user_id,input_json,chart_json,rules_version) VALUES (?,?,?,?,?)').bind(id, user.id, JSON.stringify(body.input), JSON.stringify(body.chart), body.rules_version).run();
  return json(req, env, { id, rules_version: body.rules_version }, { status: 201 });
}
