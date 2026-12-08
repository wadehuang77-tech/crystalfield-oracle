// Reads only the dedicated Ziwei Sandbox D1. --replay resends an ORIGINAL
// ECPay-signed callback; it never creates a payment or fabricates a signature.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const cwd = fileURLToPath(new URL('..', import.meta.url));
const config = JSON.parse(readFileSync(resolve(cwd, 'wrangler.ziwei-test.json'), 'utf8'));
assert.equal(config.name, 'crystalfield-ziwei-sandbox');
assert.equal(config.vars.ECPAY_ENV, 'stage');
assert.equal(config.d1_databases[0].database_id, '47cce762-340c-4ce4-8f8e-df185f3c78fb');
const origin = config.vars.ALLOWED_ORIGINS;
const user = '4079a29d-0202-45ed-b0ed-11a68c13e045';
function query(sql) {
  const result = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'crystalfield-ziwei-sandbox-customer', '--config', 'wrangler.ziwei-test.json', '--remote', '--command', sql, '--json'], { cwd, encoding: 'utf8' });
  if (result.status) throw new Error(result.stderr);
  return JSON.parse(result.stdout)[0].results;
}
assert.equal(query(`SELECT count(*) AS n FROM admins WHERE id='${user}'`)[0].n, 0);
const orders = query(`SELECT id,item_id,merchant_trade_no,user_id,picks_payload,status,paid_at,raw_callback FROM orders WHERE user_id='${user}' AND status='paid' ORDER BY paid_at`);
assert.equal(orders.length, 4);
const evidence = [];
for (const order of orders) {
  const input = JSON.parse(order.picks_payload);
  const callback = JSON.parse(order.raw_callback);
  assert.equal(callback.RtnCode, '1');
  assert.notEqual(callback.SimulatePaid, '1');
  const reports = query(`SELECT r.id,r.user_id,r.snapshot_id,r.report_type,r.period_key,r.status,r.report_json,e.user_id AS grant_user,e.snapshot_id AS grant_snapshot FROM ziwei_reports r JOIN ziwei_entitlements e ON e.id=r.entitlement_id WHERE e.order_id='${order.id}' ORDER BY r.report_type`);
  assert.equal(reports.length, { ziwei_natal: 2, ziwei_decade: 1, ziwei_annual: 1, ziwei_full: 4 }[order.item_id]);
  const receipts = query(`SELECT validated,result,received_at,processed_at FROM ziwei_test_callbacks WHERE trade_no='${order.merchant_trade_no}' ORDER BY received_at`);
  assert.ok(receipts.some(r => r.validated === 1 && r.result === '1|OK'));
  for (const report of reports) {
    assert.equal(report.status, 'completed');
    assert.equal(report.user_id, user); assert.equal(report.grant_user, user);
    assert.equal(report.snapshot_id, input.snapshot_id); assert.equal(report.grant_snapshot, input.snapshot_id);
    const content = JSON.parse(report.report_json);
    const expected = report.report_type.startsWith('natal_') ? 'natal' : order.item_id === 'ziwei_full' ? input.period_key.split('|')[report.report_type === 'decade' ? 0 : 1] : input.period_key;
    assert.equal(report.period_key, expected); assert.equal(content.period_key, expected);
    if (report.report_type === 'annual') { assert.equal(content.period_chart.year, +expected); assert.equal(content.chapters.length, 12); }
    if (report.report_type === 'decade') assert.equal(content.period_chart.limit.label, expected);
  }
  evidence.push({ product: order.item_id, order_id: order.id, trade_no: order.merchant_trade_no, snapshot: input.snapshot_id, period: input.period_key, paid_at: order.paid_at, callback: receipts, reports: reports.map(({ id, report_type, period_key, status }) => ({ id, report_type, period_key, status })) });
}
let replay;
if (process.argv.includes('--replay')) {
  const order = orders.find(o => o.item_id === 'ziwei_annual');
  const state = () => ({ grants: query(`SELECT id FROM ziwei_entitlements WHERE order_id='${order.id}' ORDER BY id`), reports: query(`SELECT r.id,r.updated_at,r.report_json FROM ziwei_reports r JOIN ziwei_entitlements e ON e.id=r.entitlement_id WHERE e.order_id='${order.id}' ORDER BY r.id`) });
  const before = state();
  const original = query(`SELECT payload FROM ziwei_test_callbacks WHERE trade_no='${order.merchant_trade_no}' AND validated=1 AND result='1|OK' ORDER BY received_at LIMIT 1`)[0].payload;
  const response = await fetch(origin + '/api/ecpay-webhook', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: original });
  assert.equal(response.status, 200); assert.equal(await response.text(), '1|OK');
  assert.deepEqual(state(), before);
  replay = { product: 'ziwei_annual', source: 'original verified ECPay Sandbox callback', result: '1|OK', unchanged_entitlements_reports_and_updated_at: true };
}
mkdirSync(resolve(cwd, 'artifacts'), { recursive: true });
writeFileSync(resolve(cwd, 'artifacts/ziwei-sandbox-acceptance.json'), JSON.stringify({ checked_at: new Date().toISOString(), origin, database: config.d1_databases[0].database_name, test_user: user, non_admin: true, source: 'Actual ECPay stage credit-card checkout and external HTTPS callbacks; no manual unlocks', orders: evidence, replay }, null, 2));
console.log(JSON.stringify({ products: evidence.map(e => ({ product: e.product, period: e.period, callback: '1|OK', report_count: e.reports.length })), replay }, null, 2));
