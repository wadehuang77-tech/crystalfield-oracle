import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { signJwt } from '../src/auth';
import { createOrder } from '../src/checkout';
import { grantZiweiOrder, ziweiPeriodError } from '../src/ziweiPaid';
import { createZiweiReport, generateReportsForOrder, ziweiReports } from '../src/ziweiReports';
import { calculateZiwei } from '../../app/src/lib/ziwei';
import type { Env } from '../src/utils';

async function main() {
 const mf = new Miniflare({ modules:true, script:'export default {fetch(){return new Response("test")}}', compatibilityDate:'2026-06-25', d1Databases:{DB:'ziwei-isolated'} });
 try {
 const {DB} = await mf.getBindings<{DB:D1Database}>();
 const env = {DB,JWT_SECRET:'local-test-only',ENV:'dev'} as Env;
 await DB.exec('CREATE TABLE profiles (id TEXT PRIMARY KEY, token_generation INTEGER DEFAULT 0); CREATE TABLE orders (id TEXT PRIMARY KEY,user_id TEXT,item_id TEXT,picks_payload TEXT,status TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);');
 const sql=await readFile(new URL('../../d1/migrations/042_ziwei_paid_reports.sql',import.meta.url),'utf8');
 for (const statement of sql.replace(/--[^\n]*/g,'').split(';').filter(s=>s.trim())) await DB.prepare(statement).run();
 await DB.exec("INSERT INTO profiles(id) VALUES ('owner'),('other')");
 const token=await signJwt({sub:'owner',email:'owner@example.test'},env.JWT_SECRET);
 const other=await signJwt({sub:'other',email:'other@example.test'},env.JWT_SECRET);
 const request=(path:string,body?:unknown,auth=token)=>new Request('https://local.test'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const chart=calculateZiwei({calendar:'solar',date:'2000-01-01',time:'12:00',timezone:'Asia/Taipei',gender:'male'});
 assert.equal(chart.palaces.length,12); assert.equal(ziweiPeriodError('ziwei_decade','',chart),'請選擇大限歲段'); assert.equal(ziweiPeriodError('ziwei_annual','',chart),'請選擇流年年份'); assert.ok(ziweiPeriodError('ziwei_full','5–14 歲|',chart));
 for (const [i,product] of ['ziwei_natal','ziwei_decade','ziwei_annual','ziwei_full'].entries()) {
 const sid='snapshot'+i;
 await DB.prepare('INSERT INTO ziwei_chart_snapshots(id,user_id,input_json,chart_json,rules_version) VALUES (?,?,?,?,?)').bind(sid,'owner',JSON.stringify(chart.input),JSON.stringify(chart),'ziwei-v1').run();
 const period=product==='ziwei_natal'?'natal':product==='ziwei_decade'?chart.limits[2].label:product==='ziwei_annual'?'2030':chart.limits[3].label+'|2031';
 const order={id:'order'+i,user_id:'owner',item_id:product,picks_payload:JSON.stringify({snapshot_id:sid,period_key:period})};
 await DB.prepare('INSERT INTO orders(id,user_id,item_id,picks_payload,status) VALUES (?,?,?,?,?)').bind(order.id,'owner',product,order.picks_payload,'paid').run();
 await grantZiweiOrder(env,order); await grantZiweiOrder(env,order);
 await Promise.all([generateReportsForOrder(env,order),generateReportsForOrder(env,order)]);
 const rows=await DB.prepare('SELECT * FROM ziwei_reports WHERE snapshot_id=?').bind(sid).all<any>();
 assert.equal(rows.results.length,[2,1,1,4][i]);
 for (const row of rows.results) {
 assert.equal(row.status,'completed');
 const result=await ziweiReports(request('/api/ziwei/reports/'+row.id),env,'/api/ziwei/reports/'+row.id); assert.equal(result.status,200);
 const report=(await result.json() as any).report.report;
 assert.equal(report.birth_date,chart.solarDate);assert.equal(report.period_key,row.period_key);assert.ok(report.sections.length>=5);
 if(row.report_type==='annual'){assert.equal(report.period_chart.year,+row.period_key);assert.equal(report.chapters.length,12);}
 if(row.report_type==='decade'){assert.equal(report.period_chart.limit.label,row.period_key);assert.ok(report.period_chart.palaces.some((p:any)=>p.transforms.some((t:any)=>t.source==='大限')));}
 assert.equal((await ziweiReports(request('/api/ziwei/reports/'+row.id,undefined,other),env,'/api/ziwei/reports/'+row.id)).status,403);
 }
 console.log('PASS',product,'saved and reopened',rows.results.length,'reports');
 }
 const list=await ziweiReports(request('/api/ziwei/reports'),env,'/api/ziwei/reports');assert.equal((await list.json() as any).reports.length,8);
 const row=await DB.prepare('SELECT * FROM ziwei_reports LIMIT 1').first<any>();
 await DB.prepare("UPDATE ziwei_chart_snapshots SET chart_json='{}' WHERE id=?").bind(row.snapshot_id).run();
 await DB.prepare("UPDATE ziwei_reports SET status='failed' WHERE id=?").bind(row.id).run();
 assert.equal((await ziweiReports(request('/api/ziwei/reports/'+row.id+'/retry',{}),env,'/api/ziwei/reports/'+row.id+'/retry')).status,502);
 assert.equal((await DB.prepare('SELECT status FROM ziwei_reports WHERE id=?').bind(row.id).first<any>()).status,'failed');
 await DB.prepare('UPDATE ziwei_chart_snapshots SET chart_json=? WHERE id=?').bind(JSON.stringify(chart),row.snapshot_id).run();
 await DB.prepare("UPDATE ziwei_reports SET status='failed' WHERE id=?").bind(row.id).run();
 assert.equal((await ziweiReports(request('/api/ziwei/reports/'+row.id+'/retry',{}),env,'/api/ziwei/reports/'+row.id+'/retry')).status,200);
 await DB.prepare("UPDATE ziwei_reports SET status='processing',lease_until=datetime('now','-5 minutes') WHERE id=?").bind(row.id).run();
 assert.equal((await ziweiReports(request('/api/ziwei/reports/'+row.id+'/retry',{}),env,'/api/ziwei/reports/'+row.id+'/retry')).status,200);
 await DB.prepare("UPDATE ziwei_entitlements SET status='revoked' WHERE id=?").bind(row.entitlement_id).run();
 assert.equal((await ziweiReports(request('/api/ziwei/reports/'+row.id),env,'/api/ziwei/reports/'+row.id)).status,403);
 assert.equal((await ziweiReports(request('/api/ziwei/reports/'+row.id+'/retry',{}),env,'/api/ziwei/reports/'+row.id+'/retry')).status,403);
 await DB.prepare("INSERT INTO orders(id,user_id,item_id,status) VALUES ('legacy','owner','ziwei_full','paid')").run();
 const restored=await ziweiReports(request('/api/ziwei/reports'),env,'/api/ziwei/reports');assert.ok((await restored.json() as any).notices.some((n:any)=>n.id==='legacy'&&n.message.includes('無須再次購買')));
 assert.equal((await createZiweiReport(request('/api/ziwei/reports',{entitlement_id:'missing',report_type:'annual',period_key:'2030'}),env)).status,403);
 for (const column of ['merchant_trade_no TEXT','email TEXT','item_type TEXT','item_name TEXT','amount INTEGER','paid_at TEXT','ecpay_payment_type TEXT','updated_at TEXT']) await DB.prepare('ALTER TABLE orders ADD COLUMN '+column).run();
 const admin=await signJwt({sub:'owner',email:'wadehuang77@gmail.com'},env.JWT_SECRET);
 const checkout=(product:string,period:string)=>createOrder(request('/api/checkout/create',{spread_id:product,ziwei_snapshot_id:'snapshot0',ziwei_period_key:period},admin),env);
 assert.equal((await checkout('ziwei_decade','')).status,400);
 assert.equal((await checkout('ziwei_annual','')).status,400);
 const pair=await Promise.all([checkout('ziwei_annual','2040'),checkout('ziwei_annual','2040')]);
 assert.equal(pair.filter(r=>r.status===200).length,1);
 assert.equal(pair.filter(r=>r.status===400).length,1);
 const adminOrder=await DB.prepare("SELECT * FROM orders WHERE item_id='ziwei_annual' AND picks_payload LIKE '%2040%'").all<any>();assert.equal(adminOrder.results.length,1);
 assert.equal(adminOrder.results[0].status,'paid');
 const created=await DB.prepare("SELECT * FROM ziwei_reports WHERE snapshot_id='snapshot0' AND period_key='2040'").first<any>();assert.equal(created.status,'completed');
 assert.equal((await checkout('ziwei_annual','2040')).status,400);
 console.log('PASS server checkout validation, concurrent order deduplication, existing admin unlock and no repurchase');
 console.log('PASS missing periods, free chart, duplicate notifications, refresh, expired lease, retry, foreign/revoked access, legacy support');
 } finally {await mf.dispose();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
