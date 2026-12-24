import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { MouseEvent } from 'react';
import { ChevronRight, Headphones, HeartHandshake, History, MoonStar, ShieldCheck, Sparkles } from 'lucide-react';
import { getLanguageFromPath, getLocalizedPath, translations } from '../lib/i18n';
import { adminApi } from '../lib/api';
import ChakraHomeCard from '../components/ChakraHomeCard';
import EgyptianMeditationBanner from '../components/EgyptianMeditationBanner';

// ─── Card definitions ────────────────────────────────────────────────────────
const CARDS = [
  {
    id: 'tarot',
    icon: '🔮',
    title: '塔羅牌占卜',
    tagline: '探索宇宙此刻想告訴你的訊息',
    description: '透過塔羅牌解讀感情、事業、財運與人生方向。',
    button: '開始占卜',
    href: '/oracle',
    glow: 'rgba(168,85,247,0.55)',
    glowSolid: '#a855f7',
    borderGlow: 'rgba(168,85,247,0.4)',
  },
  {
    id: 'numerology',
    icon: '✨',
    title: '生命靈數',
    tagline: '解讀你的靈魂藍圖與人生課題',
    description: '輸入生日，探索天賦潛能、流年運勢與靈魂使命。',
    button: '開始分析',
    href: '/numerology',
    glow: 'rgba(99,102,241,0.55)',
    glowSolid: '#6366f1',
    borderGlow: 'rgba(99,102,241,0.4)',
  },
  {
    id: 'humandesign',
    icon: '🧬',
    title: '人類圖',
    tagline: '發現你的天賦能量與人生策略',
    description: '了解你的能量類型、決策方式與最佳人生道路。',
    button: '立即查看',
    href: '/human-design',
    glow: 'rgba(20,184,166,0.55)',
    glowSolid: '#14b8a6',
    borderGlow: 'rgba(20,184,166,0.4)',
  },
  {
    id: 'ziwei-doushu',
    icon: '🔮',
    title: '紫微斗數',
    tagline: '看見人生格局，掌握命運轉折',
    description: '從命盤探索天賦、事業、感情與人生方向',
    button: '立即探索',
    href: '/ziwei-doushu',
    glow: 'rgba(244,114,182,0.55)',
    glowSolid: '#f472b6',
    borderGlow: 'rgba(244,114,182,0.4)',
  },
  {
    id: 'meditation',
    icon: '𓂀',
    title: '《埃及十神冥想｜喚醒靈魂深處的古老智慧》',
    tagline: '走入內在神殿，聆聽古老智慧的指引',
    description: '以古埃及神殿意象、呼吸與聲音冥想，讓心靈慢下來。',
    button: '進入靈魂神殿',
    href: '/meditation',
    glow: 'rgba(134,239,172,0.45)',
    glowSolid: '#65a30d',
    borderGlow: 'rgba(134,239,172,0.35)',
  },
] as const;

type Card = (typeof CARDS)[number];

// ─── Pre-computed stable particle data ───────────────────────────────────────
function makeParticles(n: number, seed: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    x: ((i * (seed + 37) + 11) % 97),
    y: ((i * (seed + 53) + 7) % 93),
    size: ((i * 3 + seed) % 3) + 1,
    dur: ((i * 7 + seed) % 40) / 10 + 3,
    delay: ((i * 11 + seed) % 50) / 10,
    opacity: ((i * 13 + seed) % 6) / 10 + 0.15,
  }));
}

const TAROT_PARTICLES = makeParticles(24, 7);
const NUMER_PARTICLES = makeParticles(24, 17);
const HD_PARTICLES = makeParticles(24, 31);
const stableSvgCoordinate = (value: number) => Math.round(value * 10_000) / 10_000;

const FLOATING_CARDS = [
  { x: 12, y: 8, rot: -18, w: 32, h: 48, opacity: 0.22, delay: 0 },
  { x: 72, y: 4, rot: 12, w: 28, h: 42, opacity: 0.18, delay: 1.2 },
  { x: 55, y: 22, rot: -6, w: 22, h: 34, opacity: 0.14, delay: 2.4 },
  { x: 30, y: 15, rot: 22, w: 18, h: 28, opacity: 0.12, delay: 0.8 },
  { x: 85, y: 30, rot: -30, w: 16, h: 24, opacity: 0.10, delay: 1.8 },
];

const NUMER_DIGITS = [
  { val: '3', x: 8, y: 10, size: 28, op: 0.18, dur: 5, delay: 0 },
  { val: '7', x: 65, y: 6, size: 36, op: 0.22, dur: 4, delay: 1 },
  { val: '1', x: 80, y: 35, size: 24, op: 0.14, dur: 6, delay: 2 },
  { val: '9', x: 20, y: 28, size: 20, op: 0.12, dur: 5.5, delay: 0.5 },
  { val: '∞', x: 45, y: 5, size: 32, op: 0.16, dur: 7, delay: 1.5 },
  { val: '5', x: 88, y: 12, size: 18, op: 0.10, dur: 4.5, delay: 3 },
];

const HD_NODES = [
  { x: 50, y: 20 }, { x: 50, y: 50 }, { x: 50, y: 80 },
  { x: 25, y: 32 }, { x: 75, y: 32 }, { x: 25, y: 65 }, { x: 75, y: 65 },
  { x: 15, y: 50 }, { x: 85, y: 50 },
];

const STARS = Array.from({ length: 80 }, (_, i) => ({
  id: i,
  w: (((i * 7) % 20) / 10 + 1).toFixed(1),
  top: (((i * 13) % 1000) / 10).toFixed(1),
  left: (((i * 17) % 1000) / 10).toFixed(1),
  opacity: (((i * 11) % 6) / 10 + 0.1).toFixed(2),
  duration: (((i * 3) % 40) / 10 + 2).toFixed(1),
  delay: (((i * 19) % 50) / 10).toFixed(1),
}));

// ─── LandingPage ─────────────────────────────────────────────────────────────
export default function LandingPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    void adminApi.check().then(result => setIsAdmin(result.isAdmin)).catch(() => setIsAdmin(false));
  }, []);
  const visibleCards = isAdmin ? CARDS : CARDS.filter(card => card.id !== 'ziwei-doushu');
  const location = useLocation();
  const language = getLanguageFromPath(location.pathname);
  const copy = translations[language];

  return (
    <div className="min-h-screen bg-[#060310] overflow-x-hidden">
      {/* Ambient blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[700px] h-[700px] rounded-full bg-purple-900/25 blur-[140px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-violet-900/20 blur-[120px]" />
        <div className="absolute top-[40%] left-1/2 w-[500px] h-[500px] -translate-x-1/2 rounded-full bg-indigo-900/15 blur-[120px]" />
      </div>

      {/* Stars */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden>
        {STARS.map((s) => (
          <span key={s.id} className="absolute rounded-full bg-white" style={{
            width: s.w + 'px', height: s.w + 'px',
            top: s.top + '%', left: s.left + '%',
            opacity: Number(s.opacity),
            animation: `twinkle ${s.duration}s ease-in-out infinite`,
            animationDelay: s.delay + 's',
          }} />
        ))}
      </div>

      <main className="relative z-10">
        {/* Public brand introduction required for Google OAuth brand verification. */}
        <section className="hidden px-6 pt-16 pb-4 text-center md:block" aria-labelledby="brand-heading">
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-purple-400/20 bg-purple-950/20 px-6 py-10 shadow-[0_20px_80px_rgba(88,28,135,0.18)] backdrop-blur-sm sm:px-10 sm:py-14">
            <p className="mb-4 text-sm font-medium uppercase tracking-[0.35em] text-amber-200/75">
              {copy.landingBrand}
            </p>
            <h1 id="brand-heading" className="mb-5 font-serif text-4xl font-bold tracking-[0.16em] text-white sm:text-6xl">
              {copy.landingHeading}
            </h1>
            <p className="mx-auto max-w-3xl text-base leading-8 text-purple-100/80 sm:text-lg">
              {copy.landingIntro}
            </p>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-purple-200/80 sm:text-base">
              {copy.landingSupport}
            </p>
          </div>
        </section>

        {/* ── Cards Section ────────────────────────────────────── */}
        <section className="pt-3 pb-4 md:pt-12 md:pb-32">
          <div className="max-w-6xl mx-auto px-6">
            <div className="hidden text-center mb-14 md:block">
              <p className="text-purple-300 text-sm uppercase tracking-[0.3em] font-medium mb-4">{language === 'en' ? 'Soul Exploration Tools' : '靈魂探索工具'}</p>
              <h2 className="text-4xl sm:text-5xl font-bold text-white mb-5 tracking-tight">{copy.exploreTitle}</h2>
              <p className="text-purple-200/80 text-lg max-w-lg mx-auto leading-relaxed">
                {copy.exploreDescription}
              </p>
            </div>
          </div>

          {/* Desktop / Tablet grid */}
          <div className="hidden md:block max-w-6xl mx-auto px-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
              {visibleCards.map((card, i) => (
                <PortalCard
                  key={card.id}
                  card={card}
                  index={i}
                  language={language}
                />
              ))}
            </div>
          </div>

          {language === 'zh-Hant' && <div className="mx-4 mb-4 rounded-3xl border border-purple-300/20 bg-[radial-gradient(circle_at_8%_8%,rgba(167,139,250,.3),transparent_30%),radial-gradient(circle_at_92%_92%,rgba(109,40,217,.2),transparent_28%),linear-gradient(145deg,#160b2b,#080b1a)] px-5 py-6 text-left shadow-[0_18px_50px_rgba(88,28,135,.2)] backdrop-blur-md md:hidden">
            <p className="mb-3 text-xs font-medium tracking-[0.18em] text-amber-200/85">晶域心語 Crystal Field｜AI 靈魂探索平台</p>
            <h2 className="mb-2 font-serif text-[clamp(2rem,9vw,2.625rem)] font-bold leading-tight tracking-tight text-white">看懂你的天賦與人生方向</h2>
            <p className="mb-5 text-sm leading-relaxed text-purple-100/85">輸入生日或直覺抽牌，30 秒免費解鎖專屬命盤與能量指引。</p>
            <Link to={getLocalizedPath('/oracle', language)} className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-violet-500 to-amber-400 px-4 text-sm font-bold text-white shadow-[0_8px_24px_rgba(168,85,247,.28)] transition active:scale-95 focus:outline-none focus:ring-2 focus:ring-amber-200/80">✨ 不知道選哪個？點此測今日指引</Link>
          </div>}
          {language === 'zh-Hant' && <section className="mx-4 mb-3 rounded-3xl border border-blue-200/20 bg-[radial-gradient(circle_at_95%_8%,rgba(56,189,248,.16),transparent_30%),linear-gradient(145deg,#0b1930,#071323)] p-3 md:hidden" aria-label="晶域心語服務入口">
            <p className="mb-3 px-1 text-xs tracking-[0.16em] text-purple-200/80">選擇你有感的探索工具</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {[
                { label: '塔羅牌', sub: '感情與事業現況抽牌解惑', href: '/oracle', Icon: Sparkles, badge: '免費體驗' },
                { label: '生命靈數', sub: '輸入生日秒算天賦與流年', href: '/numerology', Icon: History, badge: '最熱門' },
                { label: '人類圖', sub: '看懂能量類型與決策模式', href: '/human-design', Icon: HeartHandshake },
                { label: '印度占星', sub: '精準星盤解析靈魂課題', href: '/vedic-astrology', Icon: MoonStar },
                { label: '馬雅曆', sub: '查詢星系印記與 52 年週期', href: '/maya-calendar', Icon: ShieldCheck },
                { label: '埃及十神冥想', sub: '10 分鐘古神祇引導音頻', href: '/meditation', Icon: Headphones, badge: '音頻療癒' },
              ].map(({ label, sub, href, Icon, badge }) => (
                <Link key={href} to={getLocalizedPath(href, language)} className="group relative flex min-h-[112px] h-full flex-col justify-between rounded-2xl border border-white/10 bg-slate-950/35 p-3 text-left transition hover:border-purple-400/50 hover:bg-purple-950/30 active:scale-[.98] focus:outline-none focus:ring-2 focus:ring-purple-300/70">
                  {badge && <span className="absolute right-2 top-2 rounded-full bg-purple-400/15 px-2 py-0.5 text-[10px] text-amber-200">{badge}</span>}
                  <Icon className="h-5 w-5 text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,.35)]" aria-hidden="true" />
                  <span><span className="block pr-1 text-base font-semibold text-white">{label}</span><span className="mt-1 block text-xs leading-snug text-slate-300/80">{sub}</span></span>
                  <ChevronRight className="absolute bottom-3 right-3 h-4 w-4 text-purple-200/70 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>}

          {/* English mobile layout remains unchanged. */}
          {language === 'en' && <div className="space-y-6 px-6 md:hidden">
            {visibleCards.map((card, i) => <div key={card.id} className="w-full"><PortalCard card={card} index={i} language={language} /></div>)}
          </div>}

          <div className={language === 'zh-Hant' ? 'mx-auto mt-10 hidden max-w-6xl px-6 sm:mt-14 md:block' : 'mx-auto mt-10 max-w-6xl px-6 sm:mt-14'}>
            <VedicEntryCard language={language} />
          </div>
          <div className={language === 'zh-Hant' ? 'mx-auto mt-7 hidden max-w-6xl px-6 md:block' : 'mx-auto mt-7 max-w-6xl px-6'}>
            <MayaEntryCard language={language} />
          </div>
          {language === 'zh-Hant' && <section className="mx-auto mt-7 max-w-6xl px-6" aria-label="心境訂製所"><div className="flex min-h-[300px] flex-col items-start rounded-3xl border border-amber-200/25 bg-[radial-gradient(circle_at_12%_8%,rgba(255,221,160,.34),transparent_28%),radial-gradient(circle_at_42%_30%,rgba(153,111,220,.34),transparent_42%),linear-gradient(112deg,#5a3f86_0%,#24193d_38%,#0d1326_72%,#090d1a_100%)] px-[8%] py-12 text-left shadow-[0_18px_70px_rgba(14,19,38,.5)] transition duration-500 hover:-translate-y-1 hover:border-amber-100/70 hover:shadow-[0_0_34px_rgba(216,187,120,.28),0_20px_70px_rgba(14,19,38,.6)] sm:min-h-[300px] sm:py-14">
            <p className="mb-4 whitespace-nowrap text-xs font-medium tracking-[.28em] text-[rgba(245,242,235,.72)]">MOOD ATELIER</p>
            <h2 className="whitespace-nowrap font-serif text-[clamp(2.8rem,5vw,4.5rem)] font-bold leading-[1.1] tracking-[.04em] text-[#f5f2eb]">心境訂製所</h2>
            <h3 className="mt-5 whitespace-normal text-[clamp(1.45rem,2.6vw,2.35rem)] font-semibold leading-[1.35] tracking-[.04em] text-[#f5f2eb] sm:whitespace-nowrap">為你當下的心境，手工訂製一篇靜心之作。</h3>
            <p className="mt-4 max-w-[620px] text-[clamp(1rem,1.2vw,1.125rem)] leading-[1.75] text-[rgba(245,242,235,.76)]">寫下你的思緒與煩惱，60 秒化作專屬你的引導詞與療癒音頻，讓全世界只為你一人播放。</p>
            <a href="https://crystalfield101.com/ai-meditation" className="mt-auto inline-flex min-w-56 items-center justify-center rounded-full border border-cyan-200/45 bg-gradient-to-r from-cyan-500 to-indigo-500 px-8 py-3.5 text-sm font-semibold tracking-[.08em] text-white no-underline shadow-[0_8px_24px_rgba(34,211,238,.24)] transition hover:-translate-y-0.5 hover:brightness-110" aria-label="開始寫下此刻心境">開始寫下此刻心境<span className="ml-3" aria-hidden="true">→</span></a>
          </div></section>}
          {language === 'zh-Hant' && <EgyptianMeditationBanner />}
          {language === 'zh-Hant' && <ChakraHomeCard />}
          {language === 'zh-Hant' && <section className="mx-auto mt-12 max-w-6xl px-5 pb-16 sm:px-8"><div className="rounded-3xl border border-cyan-300/15 bg-slate-950/50 p-6 sm:p-8"><h2 className="text-2xl font-semibold text-cyan-50">用 AI 把想法做成內容與課程</h2><p className="mt-3 max-w-3xl leading-7 text-slate-300">先從 <a href="https://wadevibecoding.com/ai-video" className="text-fuchsia-200 underline underline-offset-4">AI 短影音創作班</a> 建立內容曝光，再到 <a href="https://wadevibecoding.com/course" className="text-cyan-200 underline underline-offset-4">AI 做課班</a> 打造可銷售的線上課，並在 <a href="https://wadevibecoding.com/blog" className="text-cyan-200 underline underline-offset-4">Vibe Coding 實戰部落格</a> 持續閱讀實作方法。</p></div></section>}
        </section>
      </main>

    </div>
  );
}

// ─── Portal Card ──────────────────────────────────────────────────────────────
function PortalCard({ card, index, onClick, language }: { card: Card; index: number; onClick?: () => void; language: 'zh-Hant' | 'en' }) {
  const sharedClass = "group relative block min-h-[420px] overflow-hidden rounded-3xl cursor-pointer no-underline sm:min-h-[520px]";
  const copy = translations[language];
  const cardCopy = card.id === 'meditation'
    ? (language === 'en'
      ? { title: 'Egyptian Tenfold Meditation', tagline: 'Awaken ancient wisdom within your soul', description: 'Enter the inner temple through breath, sound, and stillness.', button: 'Enter the Inner Temple' }
      : { title: '《埃及十神冥想｜喚醒靈魂深處的古老智慧》', tagline: '走入內在神殿，聆聽古老智慧的指引', description: '以古埃及神殿意象、呼吸與聲音冥想，讓心靈慢下來。', button: '進入靈魂神殿' })
    : card.id === 'tarot' ? copy.cards.tarot : card.id === 'numerology' ? copy.cards.numerology : card.id === 'ziwei-doushu' ? card : copy.cards.humanDesign;
  const localizedHref = getLocalizedPath(card.href, language);
  const sharedStyle: React.CSSProperties = {
    border: `1px solid ${card.borderGlow}`,
    boxShadow: `0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)`,
    transition: 'transform 0.5s cubic-bezier(.22,.68,0,1.2), box-shadow 0.4s ease',
  };
  const onEnter = (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.transform = 'translateY(-8px) scale(1.015)';
    el.style.boxShadow = `0 32px 80px ${card.glow}, 0 0 0 1px ${card.borderGlow}, inset 0 1px 0 rgba(255,255,255,0.1)`;
  };
  const onLeave = (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.transform = '';
    el.style.boxShadow = `0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)`;
  };

  const inner = (
    <>
      {index === 0 && <TarotArtwork />}
      {index === 1 && <NumerologyArtwork />}
      {index === 2 && <HumanDesignArtwork />}
      {card.id === 'ziwei-doushu' && <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(168,85,247,.22),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(245,158,11,.14),transparent_25%),linear-gradient(145deg,#180b30,#090b1d_68%,#0b1028)]" aria-hidden><div className="absolute right-10 top-14 h-44 w-44 rounded-full border border-amber-300/20 opacity-70" /><div className="absolute right-[5.5rem] top-[4.5rem] h-36 w-36 rounded-full border border-violet-300/15 opacity-70" /></div>}
      {card.id === 'meditation' && <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(201,167,91,.28),transparent_24%),linear-gradient(145deg,#160b2b,#080b1a_65%,#071323)]" aria-hidden><div className="absolute right-10 top-12 text-8xl text-[#d8bb78]/20">𓂀</div><div className="absolute right-20 top-28 h-40 w-40 rounded-full border border-[#d8bb78]/20" /></div>}

      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'linear-gradient(to top, rgba(4,0,18,0.97) 0%, rgba(4,0,18,0.75) 35%, rgba(4,0,18,0.15) 65%, transparent 100%)',
      }} />

      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '40%', height: '100%',
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent)',
          animation: 'shimmerSweep 1.2s ease-in-out',
        }} />
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-7">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-4"
          style={{
            background: 'rgba(255,255,255,0.07)',
            border: `1px solid ${card.borderGlow}`,
            backdropFilter: 'blur(10px)',
            boxShadow: `0 0 16px ${card.glow}`,
          }}>
          <span className="text-base leading-none">{card.icon}</span>
          <span className="text-xs text-white/60 font-medium tracking-widest uppercase">{language === 'en' ? 'Soul Tool' : card.id === 'ziwei-doushu' ? '命理工具' : '靈魂工具'}</span>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: card.glowSolid }} />
        </div>

        <h3 className="text-2xl font-bold text-white tracking-tight mb-1.5 drop-shadow-lg">{cardCopy.title}</h3>

        <p className="text-sm font-semibold mb-3" style={{
          background: 'linear-gradient(90deg, #e2c4ff, #fcd34d)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
        }}>{cardCopy.tagline}</p>

        <p className="text-sm text-white/80 leading-relaxed mb-6">{cardCopy.description}</p>

        <div className="relative inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full text-sm font-semibold text-white overflow-hidden"
          style={{
            background: `linear-gradient(135deg, #5b21b6, ${card.glowSolid} 60%, #d97706)`,
            boxShadow: `0 4px 20px ${card.glow}, 0 0 0 1px rgba(255,255,255,0.08)`,
            transition: 'box-shadow 0.3s ease, transform 0.3s ease',
          }}>
          <span className="relative z-10">{cardCopy.button}</span>
          <svg className="relative z-10 w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" viewBox="0 0 16 16" fill="none">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </>
  );

  return onClick ? (
    <div className={sharedClass} style={sharedStyle} onClick={onClick} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      {inner}
    </div>
  ) : (
    <Link to={localizedHref} className={sharedClass} style={sharedStyle} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      {inner}
    </Link>
  );
}

// ─── Tarot Artwork ────────────────────────────────────────────────────────────
function TarotArtwork() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 40% 35%, rgba(120,40,200,0.7) 0%, rgba(70,10,130,0.5) 30%, rgba(4,0,18,1) 75%)',
      }} />
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 75% 25%, rgba(245,158,11,0.18) 0%, transparent 55%)',
      }} />
      <div className="absolute" style={{
        top: '6%', right: '12%', width: '80px', height: '80px', borderRadius: '50%',
        background: 'radial-gradient(circle at 38% 38%, #fff8e1, #fcd34d 40%, #f59e0b 70%, #d97706)',
        boxShadow: '0 0 40px rgba(253,211,77,0.55), 0 0 90px rgba(253,211,77,0.2)',
        animation: 'floatUp 7s ease-in-out infinite',
      }} />
      <div className="absolute" style={{
        top: 'calc(6% - 16px)', right: 'calc(12% - 16px)',
        width: '112px', height: '112px', borderRadius: '50%',
        border: '1px solid rgba(253,211,77,0.2)',
        boxShadow: '0 0 20px rgba(253,211,77,0.1)',
        animation: 'floatUp 7s ease-in-out infinite',
      }} />
      <svg className="absolute" style={{ top: '4%', left: '-8%', width: '280px', height: '280px', opacity: 0.12, animation: 'rotateSlow 40s linear infinite', transformOrigin: '140px 140px' }} viewBox="0 0 280 280">
        <circle cx="140" cy="140" r="130" fill="none" stroke="#c084fc" strokeWidth="0.8" />
        <circle cx="140" cy="140" r="100" fill="none" stroke="#c084fc" strokeWidth="0.8" />
        <circle cx="140" cy="140" r="70" fill="none" stroke="#f59e0b" strokeWidth="0.8" />
        <circle cx="140" cy="140" r="40" fill="none" stroke="#f59e0b" strokeWidth="0.8" />
        {[0,45,90,135,180,225,270,315].map((a, i) => {
          const r = Math.PI * a / 180;
          return <line key={i} x1={stableSvgCoordinate(140 + Math.cos(r) * 40)} y1={stableSvgCoordinate(140 + Math.sin(r) * 40)} x2={stableSvgCoordinate(140 + Math.cos(r) * 130)} y2={stableSvgCoordinate(140 + Math.sin(r) * 130)} stroke="#c084fc" strokeWidth="0.6" />;
        })}
      </svg>
      {FLOATING_CARDS.map((c, i) => (
        <div key={i} className="absolute rounded-md" style={{
          left: c.x + '%', top: c.y + '%',
          width: c.w + 'px', height: c.h + 'px',
          border: '1px solid rgba(253,211,77,0.45)',
          background: 'linear-gradient(135deg, rgba(120,40,200,0.3), rgba(245,158,11,0.1))',
          transform: `rotate(${c.rot}deg)`,
          opacity: c.opacity,
          boxShadow: '0 0 8px rgba(253,211,77,0.2)',
          animation: `floatUp ${5 + i * 0.8}s ease-in-out ${c.delay}s infinite`,
        }} />
      ))}
      {TAROT_PARTICLES.map((p) => (
        <div key={p.id} className="absolute rounded-full" style={{
          left: p.x + '%', top: p.y + '%',
          width: p.size + 'px', height: p.size + 'px',
          background: p.id % 3 === 0 ? '#fcd34d' : '#c084fc',
          opacity: p.opacity,
          boxShadow: p.id % 3 === 0 ? '0 0 4px rgba(253,211,77,0.6)' : '0 0 4px rgba(192,132,252,0.6)',
          animation: `twinkle ${p.dur}s ease-in-out ${p.delay}s infinite`,
        }} />
      ))}
    </div>
  );
}

// ─── Numerology Artwork ───────────────────────────────────────────────────────
function NumerologyArtwork() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 55% 30%, rgba(79,70,229,0.75) 0%, rgba(49,10,130,0.5) 35%, rgba(4,0,18,1) 75%)',
      }} />
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 20% 70%, rgba(139,92,246,0.25) 0%, transparent 55%)',
      }} />
      <div className="absolute" style={{
        top: '8%', left: '50%', transform: 'translateX(-50%)',
        width: '90px', height: '90px', borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 30%, rgba(224,220,255,0.9), rgba(99,102,241,0.7) 50%, rgba(49,10,130,0.9))',
        boxShadow: '0 0 50px rgba(99,102,241,0.6), 0 0 100px rgba(99,102,241,0.2)',
        animation: 'pulseGlow 4s ease-in-out infinite',
      }} />
      <svg className="absolute" style={{ top: '3%', left: '5%', width: '260px', height: '260px', opacity: 0.1, animation: 'rotateSlowRev 55s linear infinite', transformOrigin: '130px 130px' }} viewBox="0 0 260 260">
        {[0,60,120,180,240,300].map((a, i) => {
          const r = Math.PI * a / 180;
          return <circle key={i} cx={stableSvgCoordinate(130 + Math.cos(r) * 45)} cy={stableSvgCoordinate(130 + Math.sin(r) * 45)} r={45} fill="none" stroke="#818cf8" strokeWidth="0.8" />;
        })}
        <circle cx="130" cy="130" r="45" fill="none" stroke="#818cf8" strokeWidth="0.8" />
        <circle cx="130" cy="130" r="90" fill="none" stroke="#6366f1" strokeWidth="0.6" />
      </svg>
      {NUMER_DIGITS.map((d, i) => (
        <div key={i} className="absolute font-bold select-none pointer-events-none" style={{
          left: d.x + '%', top: d.y + '%',
          fontSize: d.size + 'px',
          color: i % 2 === 0 ? '#a5b4fc' : '#c084fc',
          opacity: d.op,
          fontFamily: 'serif',
          textShadow: `0 0 12px ${i % 2 === 0 ? 'rgba(165,180,252,0.5)' : 'rgba(192,132,252,0.5)'}`,
          animation: `floatUp ${d.dur}s ease-in-out ${d.delay}s infinite`,
        }}>{d.val}</div>
      ))}
      {NUMER_PARTICLES.map((p) => (
        <div key={p.id} className="absolute rounded-full" style={{
          left: p.x + '%', top: p.y + '%',
          width: p.size + 'px', height: p.size + 'px',
          background: p.id % 2 === 0 ? '#a5b4fc' : '#818cf8',
          opacity: p.opacity,
          boxShadow: '0 0 4px rgba(165,180,252,0.5)',
          animation: `twinkle ${p.dur}s ease-in-out ${p.delay}s infinite`,
        }} />
      ))}
    </div>
  );
}

// ─── Human Design Artwork ─────────────────────────────────────────────────────
function HumanDesignArtwork() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 45% 30%, rgba(6,148,162,0.65) 0%, rgba(5,80,90,0.45) 35%, rgba(4,0,18,1) 75%)',
      }} />
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 80% 70%, rgba(20,184,166,0.2) 0%, transparent 50%)',
      }} />
      <svg className="absolute inset-0 w-full h-full" style={{ opacity: 0.28 }} viewBox="0 0 300 520" preserveAspectRatio="xMidYMid slice">
        {HD_NODES.map((n, i) => (
          <circle key={i}
            cx={n.x * 3} cy={n.y * 5.2}
            r={i < 3 ? 14 : 10}
            fill="none" stroke="#2dd4bf" strokeWidth="1.2"
            style={{ filter: 'drop-shadow(0 0 4px rgba(45,212,191,0.6))' }} />
        ))}
        {[
          [HD_NODES[0], HD_NODES[1]], [HD_NODES[1], HD_NODES[2]],
          [HD_NODES[3], HD_NODES[1]], [HD_NODES[4], HD_NODES[1]],
          [HD_NODES[5], HD_NODES[2]], [HD_NODES[6], HD_NODES[2]],
          [HD_NODES[7], HD_NODES[1]], [HD_NODES[8], HD_NODES[1]],
          [HD_NODES[3], HD_NODES[0]], [HD_NODES[4], HD_NODES[0]],
        ].map(([a, b], i) => (
          <line key={i}
            x1={a.x * 3} y1={a.y * 5.2}
            x2={b.x * 3} y2={b.y * 5.2}
            stroke={i % 2 === 0 ? '#2dd4bf' : '#34d399'}
            strokeWidth="1.5"
            strokeDasharray="200"
            style={{
              animation: `energyFlow ${3 + (i % 3)}s linear ${(i * 0.4)}s infinite`,
            }} />
        ))}
        <polygon points="150,30 270,260 150,490 30,260"
          fill="none" stroke="#14b8a6" strokeWidth="0.8" opacity="0.5" />
      </svg>
      <div className="absolute" style={{
        top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: '140px', height: '140px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(45,212,191,0.18) 0%, transparent 70%)',
        boxShadow: '0 0 60px rgba(20,184,166,0.3)',
        animation: 'pulseGlow 5s ease-in-out infinite',
      }} />
      {HD_PARTICLES.map((p) => (
        <div key={p.id} className="absolute rounded-full" style={{
          left: p.x + '%', top: p.y + '%',
          width: p.size + 'px', height: p.size + 'px',
          background: p.id % 3 === 0 ? '#2dd4bf' : p.id % 3 === 1 ? '#34d399' : '#a78bfa',
          opacity: p.opacity,
          boxShadow: '0 0 4px rgba(45,212,191,0.5)',
          animation: `twinkle ${p.dur}s ease-in-out ${p.delay}s infinite`,
        }} />
      ))}
    </div>
  );
}

// ─── Vedic Astrology featured entry ─────────────────────────────────────────
function MayaEntryCard({ language }: { language: 'zh-Hant' | 'en' }) {
  const isEnglish = language === 'en';
  return (
    <Link
      to={getLocalizedPath('/maya-calendar', language)}
      aria-label={isEnglish ? 'Open the Maya Calendar homepage' : '進入瑪雅曆首頁'}
      className="group relative block overflow-hidden rounded-[2rem] border border-cyan-300/35 bg-gradient-to-br from-[#071d29] via-[#10132d] to-[#160828] no-underline shadow-[0_18px_70px_rgba(6,182,212,0.15)] transition duration-500 hover:-translate-y-1 hover:border-cyan-200/65"
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full border border-cyan-200/20 sm:right-8 sm:top-8">
        <div className="absolute inset-7 rounded-full border border-amber-200/25" />
        <div className="absolute inset-14 rounded-full border border-cyan-200/30 bg-cyan-300/10 shadow-[0_0_55px_rgba(34,211,238,0.25)]" />
        <div className="absolute inset-24 rounded-full bg-gradient-to-br from-cyan-100 to-cyan-600" />
      </div>
      <div className="relative z-10 px-7 py-10 sm:px-12 lg:max-w-[72%] lg:px-16">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-cyan-200/80">Dreamspell · {isEnglish ? '13 Moon Calendar' : '13 月亮曆'}</p>
        <h3 className="mt-5 font-serif text-3xl font-bold text-cyan-50 sm:text-5xl">{isEnglish ? 'Maya Calendar' : '瑪雅曆'}</h3>
        <p className="mt-6 font-serif text-2xl font-semibold leading-relaxed text-cyan-50 sm:text-3xl sm:leading-relaxed">
          <span className="block">{isEnglish ? 'Discover your galactic signature' : '解讀你的星系印記'}</span>
          <span className="block text-cyan-200">{isEnglish ? 'Rediscover your own rhythm of life' : '找回自己的生命節奏'}</span>
        </p>
        <p className="mt-3 max-w-2xl text-base leading-8 text-cyan-100/90 sm:text-lg">
          {isEnglish ? 'From your gifts and relationships to your direction in life, begin a journey of self-discovery.' : '從天賦、關係到人生方向，開啟認識自己的旅程。'}
        </p>
        <p className="mt-4 max-w-2xl text-base leading-8 text-cyan-100/75 sm:text-lg">
          {isEnglish ? 'Explore 260 KIN, 20 solar seals and 13 galactic tones through the modern Dreamspell calendar.' : '認識現代 Dreamspell 曆法，探索 260 KIN、20 太陽圖騰與 13 銀河音調。'}
        </p>
        <p className="mt-3 text-sm leading-7 text-cyan-100/60">
          {isEnglish ? "A modern reflection system, distinct from the traditional Maya Tzolk’in calendar." : '現代自我覺察系統，不等同於傳統瑪雅 Tzolk’in 曆法。'}
        </p>
        <span className="mt-7 inline-flex items-center gap-3 rounded-full border border-cyan-200/30 bg-gradient-to-r from-cyan-600 to-indigo-600 px-7 py-3.5 font-semibold text-white transition group-hover:brightness-110">
          {isEnglish ? 'Explore the Maya Calendar' : '進入瑪雅曆首頁'}
          <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
        </span>
      </div>
    </Link>
  );
}

function VedicEntryCard({ language }: { language: 'zh-Hant' | 'en' }) {
  const isEnglish = language === 'en';
  return (
    <Link
      to={getLocalizedPath('/vedic-astrology', language)}
      aria-label={isEnglish ? 'Open the Vedic Astrology life map' : '進入印度占星靈魂業力人生地圖'}
      className="group relative block min-h-[340px] overflow-hidden rounded-[2rem] border border-amber-300/35 bg-[#10071d] no-underline shadow-[0_18px_70px_rgba(180,83,9,0.18)] transition duration-500 hover:-translate-y-1 hover:border-amber-200/65 hover:shadow-[0_26px_90px_rgba(217,119,6,0.30)] sm:min-h-[320px]"
    >
      <VedicArtwork />
      <div className="absolute inset-0 bg-gradient-to-r from-[#090313]/95 via-[#160828]/82 to-[#301207]/55" />
      <div className="relative z-10 flex min-h-[340px] flex-col justify-center px-7 py-10 sm:min-h-[320px] sm:px-12 lg:max-w-[68%] lg:px-16">
        <div className="flex items-center gap-3 text-sm font-medium uppercase tracking-[0.24em] text-amber-200/75">
          <span className="text-xl" aria-hidden>🪷</span>
          {isEnglish ? 'Vedic Astrology · Soul and Life Patterns' : '印度占星 · 靈魂業力解析'}
        </div>
        <h3 className="mt-5 font-serif text-3xl font-bold text-amber-50 sm:text-5xl">{isEnglish ? 'Vedic Astrology | Your Life Map' : '印度占星｜靈魂業力人生地圖'}</h3>
        <p className="mt-4 max-w-2xl text-base leading-8 text-violet-100/72 sm:text-lg">
          {isEnglish ? 'Explore your birth chart, gifts, relationship patterns, wealth path, current life cycle, and possible turning points ahead.' : '從你的出生星盤，看見今生天賦、感情模式、財富道路，以及正在經歷的人生週期與未來轉折。'}
        </p>
        <div className="mt-7 inline-flex w-fit items-center gap-3 rounded-full border border-amber-200/30 bg-gradient-to-r from-amber-600/80 to-fuchsia-700/75 px-7 py-3.5 font-semibold text-white shadow-[0_0_28px_rgba(245,158,11,0.22)] transition group-hover:scale-[1.03] group-hover:brightness-110">
          {isEnglish ? 'Open My Life Map' : '開啟我的人生地圖'}
          <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </Link>
  );
}

// ─── Vedic Astrology Artwork ────────────────────────────────────────────────
function VedicArtwork() {
  const points = Array.from({ length: 24 }, (_, index) => ({
    x: (index * 41 + 13) % 100,
    y: (index * 67 + 9) % 62,
    size: 1 + (index % 3),
  }));
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 50% 27%, rgba(180,83,9,0.78) 0%, rgba(91,33,182,0.48) 38%, rgba(4,0,18,1) 76%)',
      }} />
      <div className="absolute right-[8%] top-[8%] h-44 w-44 rounded-full border border-amber-200/25 shadow-[0_0_55px_rgba(251,191,36,0.3)] sm:h-52 sm:w-52" style={{ animation: 'rotateSlow 34s linear infinite' }}>
        <div className="absolute inset-4 rounded-full border border-fuchsia-200/20" />
        <div className="absolute inset-10 rounded-full bg-gradient-to-br from-amber-100 via-amber-400 to-orange-700 shadow-[0_0_30px_rgba(251,191,36,0.48)]" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <span key={angle} className="absolute left-1/2 top-1/2 h-px w-[68px] origin-left bg-amber-100/20" style={{ transform: `rotate(${angle}deg)` }} />
        ))}
      </div>
      <svg className="absolute right-[2%] top-[1%] h-64 w-64 opacity-20 sm:h-72 sm:w-72" viewBox="0 0 240 240" style={{ animation: 'rotateSlowRev 55s linear infinite' }}>
        <circle cx="120" cy="120" r="108" fill="none" stroke="#fde68a" strokeWidth="1" />
        <circle cx="120" cy="120" r="82" fill="none" stroke="#e879f9" strokeWidth="0.8" />
        <polygon points="120,12 214,174 26,174" fill="none" stroke="#fde68a" strokeWidth="0.8" />
        <polygon points="120,228 214,66 26,66" fill="none" stroke="#e879f9" strokeWidth="0.8" />
      </svg>
      {points.map((point, index) => <span key={index} className="absolute rounded-full bg-amber-100" style={{ left: `${point.x}%`, top: `${point.y}%`, width: point.size, height: point.size, opacity: 0.18 + (index % 4) * 0.12, animation: `twinkle ${3 + (index % 5)}s ease-in-out infinite` }} />)}
    </div>
  );
}
