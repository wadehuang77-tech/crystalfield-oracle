import { useEffect, useState } from 'react';
import { ArrowRight, BrainCircuit, Code2, Rocket } from 'lucide-react';
import YouTubePlayer from '../components/YouTubePlayer';
import { codexCourseApi } from '../lib/api';

const features = [
  { icon: BrainCircuit, title: '零程式門檻', text: '用自然語言說出需求，從完全不會寫程式也能開始。' },
  { icon: Code2, title: '模組化指令心法', text: '掌握可複製的指令框架，讓 AI 穩定完成複雜任務。' },
  { icon: Rocket, title: '從零到上線實戰', text: '一步步打造可運作、可展示、可變現的網站與系統。' },
];

export default function CodexCoursePage() {
  const [video, setVideo] = useState('');
  useEffect(() => { codexCourseApi.config().then(({ videoUrl }) => setVideo(videoUrl)).catch(() => undefined); }, []);
  return <main className="min-h-screen overflow-hidden bg-[#050816] text-slate-100"><section className="relative px-5 pb-24 pt-20 sm:px-8 sm:pt-32"><div className="mx-auto max-w-6xl"><p className="mb-6 text-sm tracking-[0.35em] text-cyan-300">CODEX PRACTICAL COURSE</p><h1 className="max-w-4xl text-4xl font-semibold leading-tight sm:text-6xl">不寫一行程式！用 OpenAI Codex 打造你的第一個自動化網站與系統</h1><p className="mt-7 max-w-2xl text-lg leading-8 text-slate-300">零基礎也能在 30 分鐘內上手，透過實戰把想法變成作品，開啟自動化與變現的第一步。</p><a href="#register" className="mt-10 inline-flex items-center gap-3 rounded-full bg-cyan-300 px-7 py-4 font-semibold text-slate-950 transition hover:bg-cyan-200">立即加入課程 <ArrowRight size={18} /></a></div></section><section className="border-y border-cyan-300/10 bg-slate-900/40 px-5 py-20 sm:px-8"><div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">{features.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-cyan-300/15 bg-slate-950/60 p-7"><Icon className="mb-6 text-cyan-300" size={30} /><h2 className="text-xl font-semibold text-cyan-50">{title}</h2><p className="mt-3 leading-7 text-slate-400">{text}</p></article>)}</div></section><section className="px-5 py-20 sm:px-8"><div className="mx-auto max-w-4xl"><p className="mb-4 text-sm tracking-[0.28em] text-cyan-300">WATCH THE PREVIEW</p><h2 className="mb-8 text-3xl font-semibold">先看見成果，再開始你的創作</h2><YouTubePlayer value={video} /></div></section><section id="register" className="px-5 pb-24 sm:px-8"><div className="mx-auto max-w-4xl rounded-3xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/15 to-blue-500/10 px-6 py-14 text-center sm:px-12"><h2 className="text-3xl font-semibold">準備好打造你的第一個 AI 系統了嗎？</h2><p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">現在就開始，讓 Codex 成為你最強的創作與自動化夥伴。</p><a href="mailto:hello@wadevibecoding.com?subject=Codex%20課程報名" className="mt-8 inline-flex items-center gap-3 rounded-full bg-cyan-300 px-8 py-4 font-semibold text-slate-950">索取報名資訊 <ArrowRight size={18} /></a></div></section></main>;
}
