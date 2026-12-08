import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import SeoMetadata from '../components/SeoMetadata';
import { annualChart, calculateZiwei, currentAge, interpretation, type ZiweiChart } from '../lib/ziwei';
import { ziweiApi } from '../lib/api';

const TOPICS = ['工作', '財運', '感情', '家運', '個人強項'] as const;
const FALLBACK: import('../lib/ziwei').ZiweiInput = { calendar: 'solar', date: '', lunarMonth: 1, lunarDay: 1, leapMonth: false, time: '', timezone: 'Asia/Taipei', gender: 'male' };
const BIRTH_YEARS = Array.from({ length: 151 }, (_, i) => 1900 + i);
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const pad = (value: number) => String(value).padStart(2, '0');

export default function ZiweiDoushuPage() {
  const [form, setForm] = useState(FALLBACK); const [chart, setChart] = useState<ZiweiChart | null>(null); const [reports, setReports] = useState<Array<{id:string;snapshot_id:string;report_type:string;period_key:string;status:string;report?: any}>>([]); const [layer, setLayer] = useState<'本命' | '大限' | '流年'>('本命'); const [topic, setTopic] = useState('工作'); const [selected, setSelected] = useState(0); const [year, setYear] = useState(new Date().getFullYear()); const [limitIndex, setLimitIndex] = useState(0); const [error, setError] = useState('');
  const [notices, setNotices] = useState<Array<{id:string;message:string}>>([]);
  const [reportError, setReportError] = useState('');
  const [busy, setBusy] = useState('');
  const refreshReports = async () => {
    try {
      const result = await ziweiApi.reports();
      setReports(previous => result.reports.map(summary => ({
        ...summary,
        report: summary.status === 'completed' ? previous.find(r => r.id === summary.id)?.report : undefined,
      })));
      setNotices(result.notices); setReportError('');
    }
    catch (e) { setReportError(e instanceof Error ? e.message : "無法讀取報告"); }
  };
  useEffect(() => { void refreshReports(); }, []);
  useEffect(() => {
    if (!notices.some(n => n.message === "付款確認中") && !reports.some(r => ['pending','processing'].includes(r.status))) return;
    const timer = window.setTimeout(() => void refreshReports(), 5000);
    return () => window.clearTimeout(timer);
  }, [notices, reports]);
  const openReport = async (id: string, retry = false) => {
    setBusy(id); setReportError('');
    try {
      if (retry) await ziweiApi.retry(id);
      const { report } = await ziweiApi.report(id);
      setReports(previous => previous.map(r => r.id === id ? { ...r, ...report } : r));
      const saved = (await ziweiApi.snapshots()).snapshots.find(s => s.id === report.snapshot_id);
      if (saved) {
        const restored = JSON.parse(saved.chart_json) as ZiweiChart;
        setChart(restored); setForm(restored.input); setSelected(0);
        if (report.report_type === 'annual') { setYear(Number(report.period_key)); setLayer('流年'); }
        else if (report.report_type === 'decade') { setLimitIndex(restored.limits.findIndex(l => l.label === report.period_key)); setLayer('大限'); }
        else setLayer('本命');
      }
    } catch (e) { setReportError(e instanceof Error ? e.message : "生成失敗，請重試"); }
    finally { setBusy(''); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    try {
      const next = calculateZiwei(form); setChart(next); setSelected(0);
      try { const saved = await ziweiApi.saveSnapshot({ input: form, chart: next, rules_version: 'ziwei-v1' }); window.dispatchEvent(new CustomEvent('ziwei-saved', { detail: saved.id })); }
      catch { setReportError("基本排盤已完成；命盤尚未保存，請登入後重新排盤再購買。"); }
    } catch (e) { setError((e as Error).message); }
  };
  const annual = chart ? annualChart(chart, year) : null;
  const displayedPalaces = layer === '流年' && annual ? annual.palaces : chart?.palaces;
  const palaceGrid = displayedPalaces ? [0, 1, 2, 3, 7, 6, 5, 4, 11, 10, 9, 8].map(index => displayedPalaces[index]) : [];
  const selectedPalace = displayedPalaces?.[selected];
  const reading = chart && selectedPalace ? interpretation(chart, selectedPalace, layer, topic) : null;
  const age = chart ? currentAge(chart.solarDate, year) : 0;
  const chartTitle = useMemo(() => chart ? `國曆 ${chart.input.calendar === 'solar' ? chart.input.date : chart.solarDate}｜農曆 ${chart.lunar.year}年${chart.lunar.month}月${chart.lunar.day}日｜出生 ${chart.input.time}｜${chart.yearStem}${chart.yearBranch}年` : '', [chart]);
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-white sm:px-6"><SeoMetadata /><div className="mx-auto max-w-6xl">
    <header className="mb-8"><Link to="/" className="text-sm text-purple-300 hover:text-white">← 返回首頁</Link><p className="mt-6 text-sm uppercase tracking-[0.3em] text-amber-200/80">ZI WEI DOU SHU</p><h1 className="mt-3 font-serif text-4xl text-white sm:text-5xl">紫微斗數</h1><p className="mt-4 max-w-2xl text-lg leading-8 text-purple-100/90">看見人生格局，掌握命運轉折</p><p className="max-w-2xl leading-8 text-purple-100/75">從命盤探索天賦、事業、感情與人生方向</p></header>
    {!chart && <form onSubmit={submit} className="rounded-3xl border border-purple-400/25 bg-purple-950/30 p-6 shadow-2xl sm:p-8"><div className="grid gap-5 md:grid-cols-2"><label>曆法<select className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.calendar} onChange={e => setForm({ ...form, calendar: e.target.value as 'solar' | 'lunar', date: '' })}><option value="solar">國曆</option><option value="lunar">農曆</option></select></label><label>性別<select className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as 'male' | 'female' })}><option value="male">男</option><option value="female">女</option></select></label>{form.calendar === 'solar' ? <><label>國曆年份<select required className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.date.slice(0, 4)} onChange={e => setForm({ ...form, date: `${e.target.value}-${form.date.slice(5, 7) || '01'}-${form.date.slice(8, 10) || '01'}` })}><option value="">請選擇年份</option>{BIRTH_YEARS.map(y => <option key={y} value={y}>{y} 年</option>)}</select></label><label>國曆月份<select required className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.date.slice(5, 7)} onChange={e => setForm({ ...form, date: `${form.date.slice(0, 4) || '1900'}-${e.target.value}-${form.date.slice(8, 10) || '01'}` })}><option value="">請選擇月份</option>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={pad(i + 1)}>{i + 1} 月</option>)}</select></label><label>國曆日期<select required className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.date.slice(8, 10)} onChange={e => setForm({ ...form, date: `${form.date.slice(0, 4) || '1900'}-${form.date.slice(5, 7) || '01'}-${e.target.value}` })}><option value="">請選擇日期</option>{Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={pad(i + 1)}>{i + 1} 日</option>)}</select></label></> : <><label>農曆年份<select required className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.date.slice(0, 4)} onChange={e => setForm({ ...form, date: `${e.target.value}-01-01` })}><option value="">請選擇年份</option>{BIRTH_YEARS.map(y => <option key={y} value={y}>{y} 年</option>)}</select></label><label>農曆月份<select className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.lunarMonth} onChange={e => setForm({ ...form, lunarMonth: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} 月</option>)}</select></label><label>農曆日期<select required className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.lunarDay} onChange={e => setForm({ ...form, lunarDay: Number(e.target.value) })}>{Array.from({ length: 30 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} 日</option>)}</select></label><label className="flex items-center gap-3 pt-8"><input type="checkbox" checked={form.leapMonth} onChange={e => setForm({ ...form, leapMonth: e.target.checked })} />閏月</label></>}
      <fieldset><legend>出生時辰（當地時間）</legend><div className="mt-2 grid grid-cols-2 gap-3"><select required aria-label="出生小時" className="w-full rounded-xl bg-slate-900 p-3" value={form.time.slice(0, 2)} onChange={e => setForm({ ...form, time: `${e.target.value}:${form.time.slice(3, 5) || '00'}` })}><option value="">小時</option>{HOURS.map(h => <option key={h} value={pad(h)}>{h} 時</option>)}</select><select required aria-label="出生分鐘" className="w-full rounded-xl bg-slate-900 p-3" value={form.time.slice(3, 5)} onChange={e => setForm({ ...form, time: `${form.time.slice(0, 2) || '00'}:${e.target.value}` })}><option value="">分鐘</option>{MINUTES.map(m => <option key={m} value={pad(m)}>{m} 分</option>)}</select></div><small className="mt-2 block text-purple-200/60">請先選擇出生小時與分鐘。</small></fieldset><label>出生地／時區<select className="mt-2 w-full rounded-xl bg-slate-900 p-3" value={form.timezone} onChange={e => setForm({ ...form, timezone: e.target.value })}><option>Asia/Taipei</option><option>Asia/Hong_Kong</option><option>Asia/Shanghai</option><option>UTC</option><option>America/Los_Angeles</option><option>America/New_York</option></select></label></div>{error && <p className="mt-5 rounded-xl border border-red-400/40 bg-red-950/30 p-3 text-red-200" role="alert">{error}</p>}<button className="mt-7 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-6 py-3 font-semibold shadow-lg" type="submit">開始排盤</button></form>}
    {chart && <section><div className="mb-5 rounded-2xl border border-white/10 bg-white/5 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-purple-200/70">{chartTitle}｜出生時區 {chart.input.timezone}</p><h2 className="mt-1 text-2xl">命宮：{chart.palaces[chart.lifePalace].name}｜身宮：{chart.palaces[chart.bodyPalace].name}</h2><p className="mt-2 text-sm text-purple-200/70">五行局：{chart.bureau}局｜虛歲 {age}｜大限方向：{chart.limits[0].direction}</p></div><button className="rounded-xl border border-white/20 px-4 py-2 text-sm" onClick={() => setChart(null)}>重新輸入</button></div></div><div className="mb-5 flex flex-wrap gap-2">{(['本命', '大限', '流年'] as const).map(item => <button key={item} className={`rounded-xl px-4 py-2 ${layer === item ? 'bg-violet-500' : 'bg-white/10'}`} onClick={() => setLayer(item)}>{item === '大限' ? '十年大運' : item}</button>)}{layer === '大限' && <select className="rounded-xl bg-white/10 px-3" value={limitIndex} onChange={e => setLimitIndex(Number(e.target.value))}>{chart.limits.map((limit, i) => <option key={i} value={i}>{limit.label}</option>)}</select>}{layer === '流年' && <select className="rounded-xl bg-white/10 px-3" value={year} onChange={e => { setYear(Number(e.target.value)); setSelected(0); }}>{Array.from({ length: 21 }, (_, i) => <option key={i} value={new Date().getFullYear() - 10 + i}>{new Date().getFullYear() - 10 + i} 年</option>)}</select>}{TOPICS.map(item => <button key={item} className={`rounded-xl px-4 py-2 ${topic === item ? 'bg-amber-500 text-slate-950' : 'bg-white/10'}`} onClick={() => setTopic(item)}>{item}</button>)}</div>{layer === '流年' && annual && <p className="mb-4 text-sm text-amber-200">{annual.year} 年：{annual.stem}{annual.branch}年｜流年命宮：{annual.palaces[annual.flowPalace].name}（{annual.branch}）｜{annual.limit ? `對應大限 ${annual.limit.label}` : '尚未起大限'}</p>}<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{palaceGrid.map((palace) => <button key={palace.name} className={`min-h-28 rounded-2xl border p-4 text-left transition ${selected === palace.index ? 'border-amber-300 bg-amber-400/15' : 'border-white/10 bg-white/5 hover:border-violet-300/60'}`} onClick={() => setSelected(palace.index)}><span className="text-sm text-purple-200/70">{palace.name}</span><strong className="mt-2 block text-lg">{palace.branch}</strong><span className="mt-2 block text-sm text-amber-100">{palace.stars.length ? palace.stars.join('、') : '無主星'}</span>{palace.transforms.map(t => <span key={`${t.source}-${t.kind}`} className="mr-1 mt-2 inline-block rounded bg-violet-400/20 px-1.5 py-0.5 text-xs">{t.source}{t.kind}</span>)}</button>)}</div>{reading && <article className="mt-6 rounded-3xl border border-amber-300/20 bg-amber-950/20 p-6"><h3 className="text-2xl">{selectedPalace?.name}｜{layer}｜{topic}</h3><div className="mt-5 grid gap-5 md:grid-cols-2"><div><h4 className="font-semibold text-amber-200">本宮重點</h4><p className="mt-2 leading-7 text-purple-100/80">{reading.focus}</p></div><div><h4 className="font-semibold text-amber-200">三方四正</h4><p className="mt-2 leading-7 text-purple-100/80">{reading.triad}</p></div><div><h4 className="font-semibold text-amber-200">四化提醒</h4><p className="mt-2 leading-7 text-purple-100/80">{reading.reminder}</p></div><div><h4 className="font-semibold text-amber-200">可以嘗試的小行動</h4><p className="mt-2 leading-7 text-purple-100/80">{reading.action}</p></div></div></article>}</section>}
  <section className="mt-8 rounded-3xl border border-amber-300/20 p-6">
    <h2 className="text-2xl text-amber-100">已解鎖解析報告</h2>
    {reportError && <p role="alert">{reportError}</p>}
    {notices.map(n => <p key={n.id}>{n.message}｜訂單 {n.id}</p>)}
    <button type="button" className="mt-3 rounded bg-white/10 p-2" onClick={() => void refreshReports()}>重新讀取報告</button>
    {reports.map(report => <article key={report.id} className="mt-5 rounded-2xl border border-white/10 p-5">
      <h3 className="text-xl text-amber-100">{report.report?.title ?? ({natal_career:"本命事業與財富",natal_relationship:"本命感情與關係",decade:"十年大限深解",annual:"年度流年攻略"}[report.report_type] ?? report.report_type)}</h3>
      <p className="mt-2">命盤 {report.snapshot_id}｜{report.period_key === 'natal' ? '本命' : report.period_key}</p>
      <button type="button" disabled={busy === report.id} className="mt-3 rounded bg-amber-500 p-2 text-slate-950" onClick={() => void openReport(report.id, report.status !== 'completed')}>
        {busy === report.id || ['pending','processing'].includes(report.status) ? "報告生成中" : report.status === 'completed' ? "查看報告" : "生成失敗，請重試"}
      </button>
      {report.report && <><p>出生日期：{report.report.birth_date}</p>{[...(report.report.sections ?? []), ...(report.report.chapters ?? [])].map((section: {heading:string;body:string}) => <div key={section.heading} className="mt-4"><h4 className="font-semibold text-amber-200">{section.heading}</h4><p className="mt-2 whitespace-pre-line leading-7">{section.body}</p></div>)}</>}
    </article>)}
  </section>
  </div></main>;
}
