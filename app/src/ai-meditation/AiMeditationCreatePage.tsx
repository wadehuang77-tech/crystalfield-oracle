import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { API_BASE } from './api';
import AuthControls from './AuthControls';

const feelings = ['焦慮緊張', '心情低落', '壓力很大', '生氣煩躁', '思緒停不下來', '感到疲憊', '缺乏信心', '想放鬆', '睡不好', '注意力渙散', '人際關係困擾', '感情關係困擾', '正在面對變化', '找不到方向', '需要做決定', '感到孤單', '身體很緊繃', '想找回能量', '需要被陪伴', '其他'];
const goals = ['放鬆身體', '安定情緒', '整理思緒', '找回信心', '練習放下', '睡前放鬆', '順著此刻的需要'];
const dailyResetOptions = ['放鬆冥想', '深度助眠與睡前關機', '晨間清醒與呼吸校準', '情緒急救與焦慮拆彈', '專注力與心流啟動', '正念呼吸與當下校準', '下班切換與能量抽離', '靜心與空間隔絕', '身體掃描與感官歸位', '週末慢下來與無罪惡休息'];
const selfRenewalOptions = ['找回自信與內在力量', '自我慈悲與停止苛責', '界線建立與不愧疚說不', '高敏感與情緒過載清理', '內在小孩療癒與擁抱', '告別比較與嫉妒轉化', '完美主義鬆綁與行動力', '孤獨感安放與自我陪伴', '原諒與放下執著', '真實自我與聲音表達'];
const visionOptions = ['顯化冥想與願景具象化', '財富信念與豐盛校準', '靈感下載與直覺連結', '轉折期告別與新篇章儀式', '未來自己對話', '事業突破與領袖氣場', '理想關係與靈魂頻率吸引', '突破瓶頸與恐懼穿越', '感恩放大與幸運體質', '生命使命與核心價值對齊'];

export default function AiMeditationCreatePage() {
  const nav = useNavigate(); const location = useLocation();
  const theme = new URLSearchParams(location.search).get('theme');
  const quickOptions = theme === 'daily-reset' ? dailyResetOptions : theme === 'self-renewal' ? selfRenewalOptions : theme === 'vision-manifestation' ? visionOptions : feelings.slice(0,10);
  const [selected, setSelected] = useState<string[]>([]); const [note, setNote] = useState('');
  const [goal, setGoal] = useState('順著此刻的需要'); const [duration, setDuration] = useState(5); const [voice, setVoice] = useState<'male'|'female'>('female');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [showUpgrade, setShowUpgrade] = useState(false);
  const submit = async (event: React.FormEvent) => { event.preventDefault(); if (!selected.length && !note.trim()) { setError('請選擇一種感受，或先寫下你此刻的狀態。'); return; } setBusy(true); setError(''); try { const response = await fetch(`${API_BASE}/api/ai-meditation`, { method:'POST', headers:{'Content-Type':'application/json'}, credentials:'include', body:JSON.stringify({ feelings:selected.length ? selected : ['其他'], note, goal, durationMinutes:duration, voice }) }); const result = await response.json(); if (!response.ok) { if (response.status === 401) { const redirect = encodeURIComponent(`${window.location.pathname}${window.location.search}`); window.location.assign(`/login?redirect=${redirect}`); return; } if (result.code === 'QUOTA_EXCEEDED') { setShowUpgrade(true); return; } throw new Error(result.error || '生成失敗'); } nav(`/ai-meditation/session/${result.id}`); } catch (cause) { setError(cause instanceof Error ? cause.message : '生成失敗，請稍後重試。'); } finally { setBusy(false); } };
  const toggle = (item:string) => setSelected(value => value.includes(item) ? value.filter(x => x !== item) : [...value, item]);
  return <main className="checkin-page"><form className="checkin-shell" onSubmit={submit}>
    <header className="checkin-header"><a href="/ai-meditation" className="stillroom-brand"><span className="radiant-mark">✦</span><span>stillroom</span></a><span className="flow-step">01 / 02</span><AuthControls /></header>
    <div className="checkin-rule" />
    <section className="checkin-workspace">
      <div className="checkin-intro"><div><p className="checkin-kicker">DAILY CHECK-IN</p><h1>How are you<br />feeling right now?</h1><p>告訴我你此刻的狀態，我會把它整理成一段適合現在的冥想。</p></div><div className="orbit-art"><span>A MOMENT FOR YOU</span><b>FIG. 01</b><i/><i/><i/></div></div>
      <div className="checkin-panel"><div className="field-group"><div className="field-label"><strong>用你的話說說看</strong><span>一兩句就好</span></div><textarea value={note} onChange={event => setNote(event.target.value)} maxLength={1200} rows={4} placeholder="例如：今天一整天都很忙，腦袋到了晚上還停不下來。" /></div>
        <div className="quick-picks"><p>快速選擇</p><div>{quickOptions.map(item => <button type="button" key={item} aria-pressed={selected.includes(item)} className={selected.includes(item) ? 'mood-chip selected' : 'mood-chip'} onClick={() => toggle(item)}><span>{selected.includes(item) ? '✓' : ''}</span>{item}</button>)}</div></div>
        <details className="more-settings"><summary>更多設定 <span>補充方向、時間與聲音</span></summary><div className="settings-grid"><label>冥想方向<select value={goal} onChange={event => setGoal(event.target.value)}>{goals.map(item => <option key={item}>{item}</option>)}</select></label><label>朗讀聲音<div className="duration-options"><button type="button" className={voice==='female'?'active':''} onClick={()=>setVoice('female')}>柔和女聲</button><button type="button" className={voice==='male'?'active':''} onClick={()=>setVoice('male')}>溫柔男聲</button></div></label><label>留給自己的時間<div className="duration-options">{[3,5,10].map(item => <button type="button" key={item} className={duration===item?'active':''} onClick={()=>setDuration(item)}>{item} 分鐘</button>)}</div></label><div className="all-feelings"><span>更多狀態</span>{feelings.slice(10,20).map(item=><button type="button" key={item} className={selected.includes(item)?'selected':''} onClick={()=>toggle(item)}>{item}</button>)}</div></div></details>
        <div className="checkin-action">{error && <p role="alert">{error}</p>}<button className="generate-button" disabled={busy}>{busy ? '正在整理你的引導…' : '開始我的冥想'}<span>→</span></button><small>不用先想好完美的句子，從現在開始就好。</small></div>
      </div>
    </section>
  </form>{showUpgrade&&<div className="auth-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="upgrade-title"><div className="auth-modal"><button className="auth-modal-close" onClick={()=>setShowUpgrade(false)} aria-label="關閉">×</button><p className="sanctuary-kicker">會員方案</p><h2 id="upgrade-title">本月客製額度已用完</h2><p>升級會員後即可繼續製作專屬的引導詞與療癒音頻。</p><a className="sanctuary-cta" href="/ai-meditation/membership">查看會員方案 →</a></div></div>}</main>;
}
