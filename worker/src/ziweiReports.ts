import { badRequest, forbidden, json, readBody, readSession, unauthorized, type Env } from './utils';
import { grantZiweiOrder, isZiweiAdmin, ziweiPeriodError } from './ziweiPaid';
import { annualChart, decadeChart, flowMonths, interpretation, type ZiweiChart } from '../../app/src/lib/ziwei';

type ReportRow = { id: string; user_id: string; snapshot_id: string; entitlement_id: string; report_type: string; period_key: string; status: string; report_json: string | null; error_code: string | null; updated_at: string };

async function access(env: Env, userId: string, entitlementId: string, type: string, periodKey: string) {
  return env.DB.prepare(`SELECT e.id,e.snapshot_id FROM ziwei_entitlements e JOIN orders o ON o.id=e.order_id WHERE o.status IN ('paid','complimentary') AND e.id=? AND e.user_id=? AND e.scope=? AND e.period_key=? AND e.status='active'`).bind(entitlementId, userId, type, periodKey).first<{ id: string; snapshot_id: string }>();
}

export function reportText(snapshot: { chart_json: string; rules_version?: string }, type: string, periodKey: string) {
  const chart = JSON.parse(snapshot.chart_json) as ZiweiChart;
  const product = type.startsWith('natal_') ? 'ziwei_natal' : 'ziwei_' + type;
  const error = ziweiPeriodError(product, periodKey, chart);
  if (error || chart.palaces?.length !== 12) throw new Error(error || 'INVALID_CHART');
  const annual = type === 'annual' ? annualChart(chart, Number(periodKey)) : null;
  const decade = type === 'decade' ? decadeChart(chart, periodKey) : null;
  const limit = decade?.limit ?? null;
  const palaces = annual?.palaces ?? decade?.palaces ?? chart.palaces;
  const layer = annual ? '流年' : limit ? '大限' : '本命';
  const focus = annual ? annual.flowPalace : limit ? limit.palace : 0;
  const natal = layer === '本命';
  const names = type === 'natal_career' ? ['命宮','遷移','官祿','財帛'] : type === 'natal_relationship' ? ['命宮','夫妻','福德','交友'] : palaces.map(p => p.name);
  const read = (name: string, topic: string) => {
    const palace = palaces.find(p => p.name === name)!;
    const reading = interpretation(chart, palace, layer, topic);
    const starText = palace.stars.length ? palace.stars.join('、') : `空宮，借對宮與三方四正參照（對宮：${palaces[(palace.index + 6) % 12].name}）`;
    return `${palace.name}（${palace.branch}，${starText}）：${reading.focus}${reading.triad}${reading.reminder}${reading.action}`;
  };
  const decadeSections = limit ? (() => {
    const anchor = palaces[limit.palace];
    const opposite = palaces[(limit.palace + 6) % 12];
    const wealth = palaces[(limit.palace + 4) % 12];
    const career = palaces[(limit.palace + 8) % 12];
    const transformations = [anchor, opposite, wealth, career]
      .flatMap(p => p.transforms.filter(t => t.source === '大限').map(t => `${t.kind}落${p.name}（${t.star}）`));
    const transformText = transformations.length ? transformations.join('、') : '本段大運四化依命盤資料呈現於相關宮位';
    const decadeRead = (palace: typeof anchor, topic: string) => {
      const reading = interpretation(chart, palace, '大限', topic);
      const stars = palace.stars.length ? palace.stars.join('、') : `空宮，借對宮${palaces[(palace.index + 6) % 12].name}與三方四正參照`;
      return `${palace.name}（${palace.branch}，${stars}）：${reading.focus}${reading.triad}${reading.reminder}`;
    };
    return [
      { heading: '十年主軸定調', body: `${limit.label}｜大運命宮落本命${anchor.name}（${anchor.branch}）。${decadeRead(anchor, '這十年的主軸與人生階段')}` },
      { heading: '三方四正與大運飛星四化深解', body: [decadeRead(anchor, '大運命宮與核心動力'), decadeRead(opposite, '大運對宮與外在推力'), decadeRead(wealth, '大運財帛與資源流動'), decadeRead(career, '大運官祿與行動承擔'), `大運四化：${transformText}。化忌代表需要校準的用力方式，不是固定結果。`].join('\n') },
      { heading: '順勢策略與盲點提醒', body: `${decadeRead(wealth, '順勢配置資源')}${decadeRead(career, '盲點與壓力管理')}` },
      { heading: '關鍵抉擇與諮詢銜接', body: `這十年的選擇會在${anchor.name}、${opposite.name}與事業／資源之間反覆拉扯。當年度或月份把其中一處放大時，值得再把具體選項、責任分配與時間點拆開檢視，才能把大運方向轉成適合你的行動方案。` },
    ];
  })() : null;
  const annualSections = annual ? (() => {
    const anchor = palaces[annual.flowPalace];
    const opposite = palaces[(annual.flowPalace + 6) % 12];
    const wealth = palaces[(annual.flowPalace + 4) % 12];
    const career = palaces[(annual.flowPalace + 8) % 12];
    const transformations = [anchor, opposite, wealth, career]
      .flatMap(p => p.transforms.filter(t => t.source === '流年').map(t => `${t.kind}落${p.name}（${t.star}）`));
    const transformText = transformations.length ? transformations.join('、') : '本年度四化依命盤資料呈現於相關宮位';
    const annualRead = (palace: typeof anchor, topic: string) => {
      const reading = interpretation(chart, palace, '流年', topic);
      const stars = palace.stars.length ? palace.stars.join('、') : `空宮，借對宮${palaces[(palace.index + 6) % 12].name}與三方四正參照`;
      return `${palace.name}（${palace.branch}，${stars}）：${reading.focus}${reading.triad}${reading.reminder}`;
    };
    const decadeNote = annual.limit?.label ? `今年承接${annual.limit.label}的大運主題` : '今年需回到本命與現行大運脈絡理解';
    return [
      { heading: '年度核心定調（今年的主旋律與疊宮關鍵）', body: `${annual.year} 年｜流年命宮落本命${anchor.name}（${anchor.branch}）。${decadeNote}。${annualRead(anchor, '年度主旋律與疊宮啟動')}` },
      { heading: '三方四正與流年四化拆解（事業、財運與外在局勢）', body: [annualRead(anchor, '年度核心動力'), annualRead(opposite, '外在局勢與流動'), annualRead(wealth, '財運與資源'), annualRead(career, '事業與執行'), `流年四化：${transformText}。化忌是今年需要管理的風險與焦點，不代表注定的結果。`].join('\n') },
      { heading: '今年「該攻」與「該守」的實戰策略', body: `該攻：把時間與資源集中在${career.name}與${wealth.name}形成的實際回路，先做能驗證成果的承諾。\n該守：對${opposite.name}帶來的外部壓力保留調整空間，涉及合約、投資或關係的重大決定，先確認成本、責任與退場條件。` },
      { heading: '時間節點與諮詢前導銜接', body: `年度盤先指出方向與張力；真正的推進或暫停，仍要對照流月節奏、季度觸發與你的現實優先順序。若要安排轉職、合約、投資或關係里程碑，下一步應把具體選項放進月份節奏逐一比對。` },
    ];
  })() : null;
  const sections = natal && (type === 'natal_career' || type === 'natal_relationship')
    ? type === 'natal_career'
      ? [
          { heading: '開場與全盤總結', body: read('命宮', '你的核心性格與人生主軸') },
          { heading: '內在底色與外在互動（命遷與核心性格畫面）', body: [read('命宮', '內在底色'), read('遷移', '外在互動')].join('\n') },
          { heading: '做事節奏、事業與理財邏輯（三合與四化關鍵）', body: [read('官祿', '事業與行動'), read('財帛', '資源與價值變現')].join('\n') },
          { heading: '真正對你有幫助的建議（盲點提醒與落地策略）', body: [read('命宮', '落地策略'), read('官祿', '可執行的選擇')].join('\n') },
        ]
      : [
          { heading: '開場與全盤總結', body: read('命宮', '你的核心性格與關係主軸') },
          { heading: '內在底色與外在互動（命遷與核心性格畫面）', body: [read('命宮', '內在底色'), read('交友', '外在互動')].join('\n') },
          { heading: '做事節奏、事業與理財邏輯（三合與四化關鍵）', body: [read('夫妻', '關係互動'), read('福德', '情緒與內在需求')].join('\n') },
          { heading: '真正對你有幫助的建議（盲點提醒與落地策略）', body: [read('夫妻', '關係策略'), read('福德', '自我照顧')].join('\n') },
        ]
    : annualSections ?? decadeSections ?? names.map(name => {
        const palace = palaces.find(p => p.name === name)!;
        const reading = interpretation(chart, palace, layer, type === 'natal_relationship' ? '關係' : '生活規劃');
        return { heading: palace.name + '（' + palace.branch + '）', body: [reading.focus, reading.triad, reading.reminder, reading.action].join('\n') };
      });
  if (limit || annual) sections.unshift({ heading: '所選期間盤面', body: annual ? annual.year + ' 年｜' + annual.stem + annual.branch + '｜流年命宮落本命' + palaces[focus].name + '｜對應大限：' + (annual.limit?.label ?? '尚未起大限') : limit!.label + '｜' + limit!.direction + '｜大限命宮落本命' + palaces[focus].name + '（' + palaces[focus].branch + '）｜主星：' + palaces[focus].stars.join('、') });
  return { title: type === 'natal_career' ? '事業與財富藍圖' : type === 'natal_relationship' ? '感情與親密關係' : type === 'annual' ? periodKey + ' 年度流年攻略' : periodKey + ' 十年大限深解', period_key: periodKey, rules_version: snapshot.rules_version, birth_date: chart.solarDate, sections,
    chapters: annual ? flowMonths(chart, annual.year).map(m => ({ ...m, heading: m.month + ' 月｜' + m.stem + m.branch, body: m.start + ' 至 ' + m.end + '｜本命' + m.palaceName + '｜' + m.stars.join('、') })) : [],
    period_chart: annual ?? decade ?? { palaces },
  };
}

async function generate(env: Env, row: ReportRow) {
  const snapshot = await env.DB.prepare('SELECT chart_json,rules_version FROM ziwei_chart_snapshots WHERE id=? AND user_id=?').bind(row.snapshot_id, row.user_id).first<{ chart_json: string; rules_version: string }>();
  if (!snapshot) throw new Error('SNAPSHOT_NOT_FOUND');
  const report = reportText(snapshot, row.report_type, row.period_key);
  await env.DB.prepare("UPDATE ziwei_reports SET status='completed',report_json=?,error_code=NULL,lease_until=NULL,updated_at=datetime('now') WHERE id=? AND status='processing'").bind(JSON.stringify(report), row.id).run();
}

export async function generateReportsForOrder(env: Env, order: { id: string; user_id: string | null; item_id: string }): Promise<void> {
  if (!order.user_id || !order.item_id.startsWith('ziwei_')) return;
  const paid = await env.DB.prepare("SELECT id FROM orders WHERE id=? AND user_id=? AND status IN ('paid','complimentary')").bind(order.id, order.user_id).first();
  if (!paid) return;
  const rows = await env.DB.prepare('SELECT id,snapshot_id,scope,period_key FROM ziwei_entitlements WHERE order_id=? AND user_id=? AND status=\'active\'').bind(order.id, order.user_id).all<{ id: string; snapshot_id: string; scope: string; period_key: string }>();
  for (const grant of rows.results) {
    const existing = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE user_id=? AND snapshot_id=? AND report_type=? AND period_key=?').bind(order.user_id, grant.snapshot_id, grant.scope, grant.period_key).first<ReportRow>();
    if (existing?.status === 'completed') continue;
    const id = existing?.id ?? crypto.randomUUID();
    await env.DB.prepare('INSERT OR IGNORE INTO ziwei_reports(id,user_id,snapshot_id,entitlement_id,report_type,period_key) VALUES (?,?,?,?,?,?)').bind(id, order.user_id, grant.snapshot_id, grant.id, grant.scope, grant.period_key).run();
    const row = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE id=? AND user_id=?').bind(id, order.user_id).first<ReportRow>();
    if (!row) continue;
    const claim = await env.DB.prepare("UPDATE ziwei_reports SET status='processing',lease_until=datetime('now','+2 minutes'),updated_at=datetime('now') WHERE id=? AND (status IN ('pending','failed') OR (status='processing' AND (lease_until IS NULL OR lease_until < datetime('now')))) RETURNING id").bind(row.id).first();
    if (claim) { try { await generate(env, { ...row, status: 'processing' }); } catch { await env.DB.prepare("UPDATE ziwei_reports SET status='failed',error_code='GENERATION_FAILED',lease_until=NULL,updated_at=datetime('now') WHERE id=?").bind(row.id).run(); } }
  }
}

export async function ziweiReports(req: Request, env: Env, path: string): Promise<Response> {
  const user = await readSession(req, env, true);
  if (!user) return unauthorized(req, env, '請先登入');
  if (req.method === 'GET' && path === '/api/ziwei/reports') {
    const orders = await env.DB.prepare("SELECT id,user_id,item_id,picks_payload,status FROM orders WHERE user_id=? AND item_id IN ('ziwei_natal','ziwei_decade','ziwei_annual','ziwei_full') ORDER BY created_at DESC").bind(user.id).all<{ id: string; user_id: string; item_id: string; picks_payload: string | null; status: string }>();
    const notices: Array<{ id: string; message: string }> = [];
    for (const order of orders.results) {
      if (order.status === 'pending') { notices.push({ id: order.id, message: "付款確認中" }); continue; }
      if (!['paid','complimentary'].includes(order.status)) continue;
      try {
        await grantZiweiOrder(env, order);
        const grants = await env.DB.prepare("SELECT id FROM ziwei_entitlements WHERE order_id=? AND user_id=? AND status='active'").bind(order.id, user.id).first();
        if (!grants) { notices.push({ id: order.id, message: "已付款：命盤或期間資料不完整，請提供訂單編號聯絡客服補綁，無須再次購買。" }); continue; }
        await generateReportsForOrder(env, order);
      } catch { notices.push({ id: order.id, message: "生成失敗，請重試" }); }
    }
    const rows = await env.DB.prepare("SELECT r.id,r.snapshot_id,r.report_type,r.period_key,r.status,r.error_code,r.updated_at FROM ziwei_reports r JOIN ziwei_entitlements e ON e.id=r.entitlement_id JOIN orders o ON o.id=e.order_id WHERE r.user_id=? AND e.user_id=r.user_id AND e.snapshot_id=r.snapshot_id AND e.scope=r.report_type AND e.period_key=r.period_key AND e.status='active' AND o.status IN ('paid','complimentary') ORDER BY r.updated_at DESC").bind(user.id).all();
    return json(req, env, { reports: rows.results, notices });
  }
  const match = path.match(/^\/api\/ziwei\/reports\/([A-Za-z0-9_-]{1,80})(\/retry)?$/);
  if (!match) return badRequest(req, env, '報告路徑無效');
  const id = match[1];
  const row = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE id=? AND user_id=?').bind(id, user.id).first<ReportRow>();
  if (!row) return forbidden(req, env, '無法取得此報告');
  const permission = await access(env, user.id, row.entitlement_id, row.report_type, row.period_key);
  if (!permission || permission.snapshot_id !== row.snapshot_id) return forbidden(req, env, "報告授權已失效");
  if (req.method === 'GET') return json(req, env, { report: { ...row, report: row.report_json ? JSON.parse(row.report_json) : null } });
  if (req.method !== 'POST' || !match[2]) return badRequest(req, env, '報告操作無效');
  const claim = await env.DB.prepare("UPDATE ziwei_reports SET status='processing',error_code=NULL,lease_until=datetime('now','+2 minutes'),updated_at=datetime('now') WHERE id=? AND user_id=? AND (status IN ('pending','failed') OR (status='processing' AND (lease_until IS NULL OR lease_until < datetime('now')))) RETURNING id").bind(id, user.id).first();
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
    grant = await env.DB.prepare("SELECT id,snapshot_id FROM ziwei_entitlements WHERE user_id=? AND snapshot_id=? AND scope=? AND period_key=? AND status='active'").bind(user.id, snapshot.id, type, period).first<{id:string;snapshot_id:string}>();
  }
  if (!grant) return forbidden(req, env, '尚未取得此報告授權');
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT OR IGNORE INTO ziwei_reports(id,user_id,snapshot_id,entitlement_id,report_type,period_key) VALUES (?,?,?,?,?,?)').bind(id, user.id, grant.snapshot_id, grant.id, type, period).run();
  const row = await env.DB.prepare('SELECT * FROM ziwei_reports WHERE user_id=? AND snapshot_id=? AND report_type=? AND period_key=?').bind(user.id, grant.snapshot_id, type, period).first<ReportRow>();
  if (!row) return badRequest(req, env, '報告建立失敗');
  const claim = await env.DB.prepare("UPDATE ziwei_reports SET status='processing',lease_until=datetime('now','+2 minutes') WHERE id=? AND (status IN ('pending','failed') OR (status='processing' AND (lease_until IS NULL OR lease_until < datetime('now')))) RETURNING id").bind(row.id).first();
  if (claim) { try { await generate(env, { ...row, status: 'processing' }); } catch { await env.DB.prepare("UPDATE ziwei_reports SET status='failed',error_code='GENERATION_FAILED' WHERE id=?").bind(row.id).run(); } }
  const current = await env.DB.prepare('SELECT status FROM ziwei_reports WHERE id=?').bind(row.id).first<{status:string}>();
  return json(req, env, { id: row.id, status: current?.status ?? row.status }, { status: 201 });
}
