import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../lib/api';

type God = '哈索爾' | '艾希斯' | '阿努比斯' | '賽特' | '塞赫麥特' | '奧西里斯' | '托特' | '拉' | '巴斯特' | '荷魯斯';
type Option = { text: string; god: God; points?: number };
type Question = { title: string; options: Option[] };

const questions: Question[] = [
  { title: '最近最常出現的感受是？', options: [{ text: '開心不起來，生活好像沒什麼滋味', god: '哈索爾' }, { text: '心裡有一塊空空的，像失去了什麼', god: '艾希斯' }, { text: '對未來很不安，不知道下一步在哪裡', god: '阿努比斯' }, { text: '很累，總是在配合別人', god: '賽特' }] },
  { title: '晚上睡不著時，腦中轉的是什麼？', options: [{ text: '白天受的氣，越想越火', god: '塞赫麥特' }, { text: '一段已經結束的關係或人生階段', god: '奧西里斯' }, { text: '想說的話一直沒說出口', god: '托特' }, { text: '明天會不會好一點？一直等一個轉機', god: '拉' }] },
  { title: '你最想被允許做的一件事是？', options: [{ text: '好好休息，不用向任何人證明自己', god: '巴斯特' }, { text: '看清楚方向，勇敢做一個決定', god: '荷魯斯' }, { text: '大笑一場，輕鬆一點', god: '哈索爾' }, { text: '被好好照顧一次，而不是一直照顧別人', god: '艾希斯' }] },
  { title: '在關係裡，你最常卡住的是？', options: [{ text: '不敢拒絕，委屈都自己吞', god: '賽特' }, { text: '一吵架就爆炸，事後又後悔', god: '塞赫麥特' }, { text: '話到嘴邊，又吞回去', god: '托特' }, { text: '只想躲回自己的空間，誰都不想見', god: '巴斯特' }] },
  { title: '面對變化時，你通常會？', options: [{ text: '害怕未知，想抓住一點確定感', god: '阿努比斯' }, { text: '放不下過去，捨不得翻頁', god: '奧西里斯' }, { text: '受過傷後，不敢再相信自己的判斷', god: '荷魯斯' }, { text: '告訴自己再撐一下，天總會亮', god: '拉' }] },
  { title: '身體最常怎麼提醒你？', options: [{ text: '胸口悶悶的，笑不出來', god: '哈索爾' }, { text: '肩頸緊繃，火氣一直往上衝', god: '塞赫麥特' }, { text: '疲憊，怎麼睡都睡不飽', god: '巴斯特' }, { text: '喉嚨卡卡的，有話說不出來', god: '托特' }] },
  { title: '如果此刻有一句話最打中你，會是？', options: [{ text: '我已經很努力把自己拼回來了。', god: '艾希斯' }, { text: '我不知道前面是什麼，但我得往前走。', god: '阿努比斯' }, { text: '這一次，我想先站在自己這邊。', god: '賽特' }, { text: '結束，不代表我失敗了。', god: '奧西里斯' }] },
  { title: '你希望明天醒來時，自己是什麼狀態？', options: [{ text: '心裡有光，相信自己走得過去', god: '拉', points: 2 }, { text: '眼睛明亮，看得清下一步', god: '荷魯斯', points: 2 }, { text: '心情輕盈，想唱歌、想笑', god: '哈索爾', points: 1 }, { text: '怒氣散了，力量回到自己身上', god: '塞赫麥特', points: 1 }] },
];

const resultCopy: Record<God, { title: string; description: string; practice: string; audio: string }> = {
  哈索爾: { title: '讓喜悅回來', description: '你不是沒有快樂的能力，而是太久沒有讓自己輕鬆了。', practice: '想一件最近讓你真心笑出來的小事，停留在那個畫面裡呼吸三次。', audio: '哈索爾女神冥想（免費完整試聽）' },
  艾希斯: { title: '在失去之後重新凝聚', description: '你正在經歷某種失去，或一直照顧別人，卻忘了自己也需要被照顧。', practice: '問自己：「此刻的我，哪一部分最需要被照顧？」然後為它做一件小事。', audio: '艾希斯冥想（完整版）' },
  阿努比斯: { title: '陪你走過未知', description: '你站在轉換的門口。未知讓你不安，但你其實已經在路上了。', practice: '把「我不知道怎麼辦」換成「我的下一步是＿＿」，只寫最小的一步。', audio: '阿努比斯冥想（完整版）' },
  賽特: { title: '為自己守住界線', description: '你太習慣配合、忍讓、委屈自己，現在需要把力量拿回來。', practice: '練習說一句：「這次我想先想一想。」', audio: '賽特冥想（完整版）' },
  奧西里斯: { title: '在結束之後重新開始', description: '一段關係、身分或人生階段已經結束，但你的心還停在那裡。', practice: '寫下你正在告別的東西，對它說一句謝謝，再說一句再見。', audio: '奧西里斯冥想（完整版）' },
  荷魯斯: { title: '受傷之後重新看見方向', description: '你受過傷或被否定過，因此不敢再相信自己的眼睛，但方向感正在回來。', practice: '問自己：「如果不怕做錯，我現在最想做的一件事是什麼？」', audio: '荷魯斯冥想（完整版）' },
  托特: { title: '聽見自己真正想說的話', description: '你有很多話沒說出口，或想法太亂，還沒聽見自己真正的聲音。', practice: '拿紙筆寫三分鐘，不停筆、不修飾，圈出最真實的一句。', audio: '托特冥想（完整版）' },
  拉: { title: '在黑夜裡等待天亮', description: '你正在低潮裡靠意志力撐著，需要的不是更用力，而是相信黑夜有它的節奏。', practice: '睡前跟著呼吸，想像自己在船上，什麼都不用做，只等待光。', audio: '拉冥想（完整版）' },
  巴斯特: { title: '安穩地待在自己的空間', description: '你累了，需要一個真正屬於自己的空間。休息不是獎勵，而是必需。', practice: '找一個角落，什麼都不做，待滿五分鐘，像貓一樣。', audio: '巴斯特冥想（完整版）' },
  塞赫麥特: { title: '讓怒氣慢慢平息', description: '怒氣正在提醒你，界線被踩到了；你需要讓它從毀滅轉向守護。', practice: '察覺身體哪裡最緊繃，對著那個地方慢慢呼氣三次。', audio: '塞赫麥特冥想（完整版）' },
};

export default function EgyptianMeditationQuiz() {
  const [started, setStarted] = useState(false);
  const [quizReady, setQuizReady] = useState(false);
  const [answers, setAnswers] = useState<God[]>([]);
  const [email, setEmail] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');
  const result = useMemo(() => {
    if (answers.length !== questions.length) return null;
    const scores = new Map<God, number>(); answers.forEach((god, i) => scores.set(god, (scores.get(god) || 0) + (questions[i].options.find((o) => o.god === god)?.points || 2)));
    const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
    return { primary: ranked[0][0], secondary: ranked[1]?.[0] || ranked[0][0] };
  }, [answers]);
  const choose = (god: God) => setAnswers((current) => [...current, god]);
  const unlock = async (event: React.FormEvent) => { event.preventDefault(); const value = email.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setError('請輸入有效的 Email。'); return; } const saved = await publicApi.saveEmail(value, `egyptian_meditation_quiz_${result?.primary || 'unknown'}`); if (saved.success) { localStorage.setItem('egyptian_ebook_unlocked_email', value); window.dispatchEvent(new Event('egyptian-ebook-unlocked')); setUnlocked(true); } else setError(saved.message || '提交失敗，請稍後再試。'); };
  return <section className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-[#c9a75b]/30 bg-[radial-gradient(circle_at_top,rgba(112,79,35,.3),transparent_42%),linear-gradient(145deg,#0d1728,#171225)] p-6 shadow-[0_24px_90px_rgba(0,0,0,.35)] sm:p-10">
    <div className="pointer-events-none absolute -right-20 top-8 text-[15rem] leading-none text-[#d8bb78]/[.035]">𓂀</div>
    <div className="relative mx-auto max-w-3xl text-center"><p className="text-xs tracking-[.35em] text-[#d8bb78]">THE INNER TEMPLE · SELF-AWARENESS QUIZ</p><h2 className="mt-4 font-serif text-3xl leading-tight text-[#fff8e8] sm:text-5xl">你現在卡在哪位神？</h2><p className="mt-3 text-lg text-[#f0d88c]">埃及十神卡點檢測</p><p className="mx-auto mt-5 max-w-2xl leading-7 text-[#d8d1c4]">8 道題，找出你此刻最需要的那一段冥想。憑第一直覺作答，不用想太久。</p><button type="button" onClick={() => setStarted(true)} className="mt-5 inline-flex rounded-xl border border-[#d8bb78]/60 px-5 py-3 text-sm font-semibold text-[#f0d88c] transition hover:bg-[#d8bb78]/10">進入十神檢測入口</button></div>
    {started && !result && <div className="relative mx-auto mt-8 grid max-w-4xl gap-5"><div className="relative"><img src="/egyptian-quiz-hero.jpg" alt="古埃及十神卡點檢測主畫面" className="h-auto w-full rounded-2xl border border-[#c9a75b]/30 shadow-[0_20px_70px_rgba(0,0,0,.35)]" /><button type="button" aria-label="開始檢測" onClick={() => setQuizReady(true)} className="absolute bottom-[8%] left-1/2 h-[13%] w-[34%] -translate-x-1/2 rounded-full bg-transparent" /></div><img src="/egyptian-quiz-gods.jpg" alt="十位神與十種內在狀態" className="h-auto w-full rounded-2xl border border-[#c9a75b]/30 shadow-[0_20px_70px_rgba(0,0,0,.25)]" /><div className="relative"><img src="/egyptian-quiz-process.jpg" alt="卡點檢測流程說明" className="h-auto w-full rounded-2xl border border-[#c9a75b]/30 shadow-[0_20px_70px_rgba(0,0,0,.25)]" /><button type="button" aria-label="開始檢測" onClick={() => setQuizReady(true)} className="absolute left-1/2 top-[57%] h-[14%] w-[30%] -translate-x-1/2 rounded-full bg-transparent" /></div></div>}
    {started && quizReady && !result && <div className="relative mx-auto mt-10 max-w-2xl"><div className="mb-8 flex items-center justify-between text-sm text-[#b8aa92]"><span>INNER TEMPLE</span><span className="text-[#f0d88c]">{answers.length + 1}／8</span></div><div className="mb-9 h-1.5 overflow-hidden rounded-full bg-[#2a3040]"><div className="h-full rounded-full bg-gradient-to-r from-[#d8bb78] to-[#f0d88c] transition-all" style={{ width: `${((answers.length + 1) / 8) * 100}%` }} /></div><h3 className="font-serif text-2xl leading-8 text-[#fff8e8] sm:text-3xl">{questions[answers.length].title}</h3><div className="mt-7 grid gap-3">{questions[answers.length].options.map((option, index) => <button key={option.text} type="button" onClick={() => choose(option.god)} className="group flex items-center gap-4 rounded-2xl border border-[#c9a75b]/25 bg-[#111d31]/90 px-5 py-4 text-left leading-7 text-[#e9dfc9] transition hover:-translate-y-0.5 hover:border-[#f0d88c] hover:bg-[#1b2a40]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d8bb78]/40 text-sm text-[#f0d88c]">{String.fromCharCode(65 + index)}</span><span>{option.text}</span></button>)}</div></div>}
    {result && <div className="mt-8 rounded-2xl border border-[#d8bb78]/35 bg-[#0d1b2d] p-6"><p className="text-sm text-[#d8bb78]">你的主卡點是</p><h3 className="mt-2 font-serif text-3xl text-[#fff8e8]">{result.primary}，副卡點是 {result.secondary}</h3><p className="mt-4 leading-7 text-[#d8d1c4]">{resultCopy[result.primary].description}</p>{!unlocked ? <form onSubmit={unlock} className="mt-6"><p className="mb-3 text-sm text-[#f0d88c]">輸入 Email，解鎖完整解析、今日練習與電子書試閱版。</p><div className="flex flex-col gap-3 sm:flex-row"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="輸入 Email" className="min-h-11 flex-1 rounded-lg border border-[#c9a75b]/40 bg-[#071323] px-4 text-[#fff8e8]" required /><button type="submit" className="rounded-lg bg-[#d8bb78] px-5 font-semibold text-[#101723]">解鎖完整結果</button></div>{error && <p className="mt-2 text-sm text-rose-300">{error}</p>}</form> : <div className="mt-5 space-y-3 leading-7 text-[#d8d1c4]"><p><strong className="text-[#f0d88c]">給你的提醒：</strong>{resultCopy[result.primary].description}</p><p><strong className="text-[#f0d88c]">今天的小練習：</strong>{resultCopy[result.primary].practice}</p><p><strong className="text-[#f0d88c]">推薦音頻：</strong>{resultCopy[result.primary].audio}</p><div className="flex flex-wrap gap-3 pt-2"><Link to="/meditation" className="rounded-lg bg-[#d8bb78] px-5 py-3 font-semibold text-[#101723]">前往冥想頁</Link><button type="button" onClick={() => { setAnswers([]); setStarted(true); setQuizReady(false); setUnlocked(false); }} className="rounded-lg border border-[#c9a75b]/50 px-5 py-3 text-[#f0d88c]">重新檢測</button></div></div>}</div>}
    <p className="mt-6 text-center text-xs text-[#a9a69c]">本檢測為自我覺察與冥想主題推薦，不是心理或醫療診斷。</p>
  </section>;
}
