import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, BrainCircuit, Code2, Rocket } from 'lucide-react';
import YouTubePlayer from '../components/YouTubePlayer';
import { codexCourseApi } from '../lib/api';

const features = [
  { icon: BrainCircuit, title: '零程式門檻', text: '用自然語言說出需求，從完全不會寫程式也能開始。' },
  { icon: Code2, title: '模組化指令心法', text: '掌握可複製的指令框架，讓 AI 穩定完成複雜任務。' },
  { icon: Rocket, title: '從零到上線實戰', text: '一步步打造可運作、可展示、可變現的網站與系統。' },
];

const faqs = [
  ['誰適合學 Vibe Coding？', '適合想把專業、創意或工作流程快速做成網站與工具的人，包括中小微企業主、自由工作者、一人公司、行銷與營運人員、講師、內容創作者、學生，以及想提升開發效率的資訊從業人員。'],
  ['學 Vibe Coding 需要懂程式嗎？', '不需要先具備程式背景。課程會從如何清楚描述需求、拆解功能與使用 AI 協作開始；你仍需理解基本邏輯、檢查成果並逐步建立除錯與維護能力。'],
  ['完全沒用過 AI、沒做過線上課，真的跟得上嗎？', '可以。課程以零基礎學習流程設計，從工具操作、需求表達到實際製作逐步練習，並以可完成的小任務累積成果，不要求你一開始就懂專業術語。'],
  ['Vibe Coding 做出來的東西，真的能對外銷售、收款與長期使用嗎？', '可以做出可對外展示與商業化的網站、表單、預約與互動工具；但正式上線仍需檢查權限、資安、金流、資料保存、法規與維運，課程會帶你理解從原型走向穩定服務的關鍵。'],
  ['7 天真的能做出一套可銷售的線上課嗎？結業時會拿到什麼成果？', '7 天的目標是完成一套可銷售的課程雛形與上線基礎，包括課程定位、招生頁、內容架構、報名流程與可展示的網站成果；實際完成度會依你的主題、素材準備與投入時間而不同。'],
  ['除了傳統課程影片，Vibe Coding 還能把專業做成什麼形式？', '你可以把專業做成互動測驗、計算器、預約系統、會員工具、問卷、數位產品、學習地圖、內容資料庫、客戶服務工具或結合 AI 的個人化體驗。'],
  ['學習 Vibe Coding 過程中最容易卡關的地方是什麼？怎麼解決？', '最常見的卡點是需求太模糊、功能一次做太多、錯誤訊息看不懂，以及部署、權限或第三方服務設定。解法是先拆小功能、保留可回復版本、逐步測試，並用清楚的錯誤描述請 AI 協助定位。'],
  ['學完 Vibe Coding 之後，後續維護與擴充會不會很困難？', '只要保留清楚的需求紀錄、檔案結構與版本習慣，後續維護可以持續使用 AI 協助。遇到較大的功能或金流、權限與資安變更時，仍建議分階段測試，必要時請專業開發者檢視。完成課程雛形後，也可以參考 AI 短影音創作班擴大內容曝光，或閱讀 Vibe Coding 實戰部落格。'],
];

const audienceRows = [
  ['中小微企業主與新創團隊', '約 171.6 萬家企業（雇主約 47 萬人）', '25% – 35%', '約 40 – 60 萬人', '台灣中小企業占全體 98.9%，普遍缺乏專職工程師；需要快速建立官網、預約系統、內部表單與低成本驗證新商業模式（MVP）。'],
  ['自由工作者與一人公司', '約 80 萬人（非典型與接案族群）', '40% – 50%', '約 32 – 40 萬人', '含設計師、顧問、講師、身心靈與內容創作者；需獨立打造接案工具、自動化行銷漏斗或數位產品變現，不仰賴外包。'],
  ['企業非技術職能員工', '全國受僱員工約 856.7 萬人（扣除製造與基層勞力，白領約 350 萬人）', '15% – 20%', '約 50 – 70 萬人', '行銷、PM、營運、人資與行政人員；需快速製作活動網頁、數據儀表板、爬蟲或日常重複性工作自動化小工具。'],
  ['國高中與大專院校學生', '國高中生約 113.7 萬人（國中 60.5 萬、高中 53.2 萬），大專生約 100 萬人', '15% – 20%', '約 30 – 40 萬人', '108 課綱學習歷程檔案、科展專題、黑客松競賽，以及跨領域將創意轉化為實際運作的 App 或網頁作品。'],
  ['既有軟體與資訊從業人員', '資訊與軟體相關從業人員約 30 – 40 萬人', '70% – 80%', '約 20 – 30 萬人', '業界已從手寫程式轉向「AI 生成、人工審核」與多代理（Agentic）協作，屬於職場生存與效率倍增的必修技能。'],
];

export default function CodexCoursePage() {
  const [video, setVideo] = useState('');
  const [openFaqs, setOpenFaqs] = useState<number[]>([0, 1]);
  useEffect(() => { codexCourseApi.config().then(({ videoUrl }) => setVideo(videoUrl)).catch(() => undefined); }, []);
  const toggleFaq = (index: number) => setOpenFaqs((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]);
  return <main className="min-h-screen overflow-hidden bg-[#050816] text-slate-100"><section className="relative px-5 pb-24 pt-20 sm:px-8 sm:pt-32"><div className="mx-auto max-w-6xl"><p className="mb-6 text-sm tracking-[0.35em] text-cyan-300">CODEX PRACTICAL COURSE</p><h1 className="max-w-4xl text-4xl font-semibold leading-tight sm:text-6xl">不寫一行程式！用 OpenAI Codex 打造你的第一個自動化網站與系統</h1><p className="mt-7 max-w-2xl text-lg leading-8 text-slate-300">零基礎也能在 30 分鐘內上手，透過實戰把想法變成作品，開啟自動化與變現的第一步。</p><a href="#register" className="mt-10 inline-flex items-center gap-3 rounded-full bg-cyan-300 px-7 py-4 font-semibold text-slate-950 transition hover:bg-cyan-200">立即加入課程 <ArrowRight size={18} /></a></div></section><section className="border-y border-cyan-300/10 bg-slate-900/40 px-5 py-20 sm:px-8"><div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">{features.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-cyan-300/15 bg-slate-950/60 p-7"><Icon className="mb-6 text-cyan-300" size={30} /><h2 className="text-xl font-semibold text-cyan-50">{title}</h2><p className="mt-3 leading-7 text-slate-400">{text}</p></article>)}</div></section><section className="px-5 py-20 sm:px-8"><div className="mx-auto max-w-4xl"><p className="mb-4 text-sm tracking-[0.28em] text-cyan-300">WATCH THE PREVIEW</p><h2 className="mb-8 text-3xl font-semibold">先看見成果，再開始你的創作</h2><YouTubePlayer value={video} /></div></section><section className="px-5 pb-24 sm:px-8"><div className="mx-auto max-w-4xl"><h2 className="text-3xl font-semibold text-cyan-50">Vibe Coding 課程常見問題：零基礎也能打造線上課嗎？</h2><div className="mt-8 space-y-3">{faqs.map(([question, answer], index) => { const isOpen = openFaqs.includes(index); return <article key={question} className="overflow-hidden rounded-2xl border border-cyan-300/15 bg-slate-950/60"><button type="button" onClick={() => toggleFaq(index)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left"><h3 className="text-base font-semibold text-cyan-50 sm:text-lg">{question}</h3><ArrowDown size={18} className={`shrink-0 text-cyan-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} /></button><div className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="overflow-hidden"><p className="border-t border-cyan-300/10 px-5 py-5 leading-7 text-slate-300">{answer}</p></div></div></article>; })}</div></div></section><section id="register" className="px-5 pb-24 sm:px-8"><div className="mx-auto max-w-4xl rounded-3xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/15 to-blue-500/10 px-6 py-14 text-center sm:px-12"><h2 className="text-3xl font-semibold">準備好打造你的第一個 AI 系統了嗎？</h2><p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">現在就開始，讓 Codex 成為你最強的創作與自動化夥伴。</p><a href="mailto:hello@wadevibecoding.com?subject=Codex%20課程報名" className="mt-8 inline-flex items-center gap-3 rounded-full bg-cyan-300 px-8 py-4 font-semibold text-slate-950">索取報名資訊 <ArrowRight size={18} /></a></div></section><section className="px-5 pb-24 sm:px-8"><div className="mx-auto max-w-6xl"><h2 className="text-3xl font-semibold text-cyan-50">誰適合學 Vibe Coding？</h2><p className="mt-4 leading-7 text-slate-300">台灣 Vibe Coding 潛在受眾估算表</p><div className="mt-8 overflow-x-auto rounded-2xl border border-cyan-300/15"><table className="min-w-[1000px] w-full text-left text-sm"><thead className="bg-cyan-300/10 text-cyan-50"><tr>{['目標族群','台灣總體母數','高度需求比例推估','預估學習人數','核心痛點與應用場景'].map((heading) => <th key={heading} className="px-4 py-4 font-semibold">{heading}</th>)}</tr></thead><tbody>{audienceRows.map((row) => <tr key={row[0]} className="border-t border-cyan-300/10 align-top"><th className="px-4 py-4 font-semibold text-cyan-100">{row[0]}</th>{row.slice(1).map((cell) => <td key={cell} className="px-4 py-4 leading-6 text-slate-300">{cell}</td>)}</tr>)}</tbody></table></div></div></section></main>;
}
