import { TarotWelcome } from '../components/TarotWelcome';
import './OracleDeckSelection.css';
import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  ChevronDown,
  HeartHandshake,
  History,
  MoonStar,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getLanguageFromPath, getLocalizedPath, t, translations } from '../lib/i18n';
import {
  trackDeckSelect,
  trackOracleNeedSelected,
  trackOracleReadingStarted,
  type OracleDeckId,
  type OracleNeedType,
  type OracleSpreadId,
} from '../lib/ga4';
import { tarotEntitlementApi, type TarotEntitlement } from '../lib/api';
import { TarotLoginGate } from '../components/TarotLoginGate';
import { useAuth } from '../contexts/AuthContext';

interface NeedOption {
  id: 'emotion_career' | 'past_life' | 'soul' | 'clearing';
  shortLabel: string;
  title: string;
  description: string;
  questions: string[];
  needType: OracleNeedType;
  deckType: OracleDeckId;
  spreadType: OracleSpreadId;
  destination: string;
  icon: LucideIcon;
  color: 'rose' | 'amber' | 'violet' | 'emerald';
}

const NEED_OPTIONS: NeedOption[] = [
  {
    id: 'emotion_career',
    shortLabel: '情感與工作財運',
    title: '我想了解情感、工作與財運',
    description: '釐清感情關係、工作方向、合作機會與財運發展，幫助你看見目前的狀況及下一步方向。',
    questions: [
      '對方現在怎麼看我？',
      '這段關係未來會如何發展？',
      '目前適合轉職或創業嗎？',
      '這個合作機會值得把握嗎？',
      '我的財運卡在哪裡？',
    ],
    needType: 'career_finance',
    deckType: 'tarot',
    spreadType: 'tarot_three',
    destination: '/tarot?spread=three',
    icon: HeartHandshake,
    color: 'rose',
  },
  {
    id: 'past_life',
    shortLabel: '前世今生',
    title: '我想探索前世與今生的連結',
    description: '探索前世經驗如何影響今生，看見重複出現的關係模式、課題、承諾與尚未完成的功課。',
    questions: [
      '我和某個人前世有什麼關係？',
      '為什麼我總是遇到相同的感情模式？',
      '今生的困境與前世有什麼連結？',
      '我今生需要完成什麼課題？',
      '有哪些前世能量需要放下？',
    ],
    needType: 'past_life',
    deckType: 'egyptian_gods',
    spreadType: 'egyptian_pastlife',
    destination: '/egyptian-gods?spread=pastlife',
    icon: History,
    color: 'amber',
  },
  {
    id: 'soul',
    shortLabel: '靈魂與內在指引',
    title: '我想尋找靈魂與內在指引',
    description: '看見當下的生命課題、內在阻礙與靈魂訊息，找到更符合自己真實方向的選擇。',
    questions: [
      '我現在最需要面對的課題是什麼？',
      '為什麼我一直無法突破目前的困境？',
      '我的內在真正想要的是什麼？',
      '宇宙現在想提醒我什麼？',
      '我的靈魂希望我走向哪個方向？',
    ],
    needType: 'soul_guidance',
    deckType: 'lightworker',
    spreadType: 'celtic_cross',
    destination: '/lightworker/celtic-cross',
    icon: MoonStar,
    color: 'violet',
  },
  {
    id: 'clearing',
    shortLabel: '關係能量清理',
    title: '我想清理關係中的負面能量',
    description: '看見關係中累積的情緒、依附、衝突與能量牽連，找出需要釋放和療癒的地方，幫助自己重新建立健康的界線。',
    questions: [
      '我和對方之間累積了哪些負面能量？',
      '這段關係中，我需要放下什麼？',
      '為什麼我無法走出這段關係？',
      '我們之間是否存在過度依附或能量牽連？',
      '我要如何清理舊關係帶來的情緒影響？',
    ],
    needType: 'relationship',
    deckType: 'dragons',
    spreadType: 'dragons_three',
    destination: '/dragons?spread=three',
    icon: ShieldCheck,
    color: 'emerald',
  },
];

const COLOR_STYLES = {
  rose: {
    idle: 'border-pink-400/25 bg-gradient-to-br from-pink-950/45 via-purple-950/35 to-slate-950/80',
    selected: 'border-pink-300 shadow-[0_0_35px_rgba(244,114,182,0.35)] ring-1 ring-pink-300/60',
    icon: 'border-pink-300/40 bg-pink-400/10 text-pink-200',
    accent: 'text-pink-200',
    button: 'from-pink-500 to-violet-500 shadow-pink-500/25',
  },
  amber: {
    idle: 'border-amber-400/25 bg-gradient-to-br from-amber-950/45 via-yellow-950/30 to-slate-950/80',
    selected: 'border-amber-300 shadow-[0_0_35px_rgba(251,191,36,0.3)] ring-1 ring-amber-300/60',
    icon: 'border-amber-300/40 bg-amber-400/10 text-amber-200',
    accent: 'text-amber-200',
    button: 'from-amber-500 to-orange-500 shadow-amber-500/25',
  },
  violet: {
    idle: 'border-violet-400/25 bg-gradient-to-br from-indigo-950/50 via-violet-950/35 to-slate-950/80',
    selected: 'border-violet-300 shadow-[0_0_35px_rgba(167,139,250,0.35)] ring-1 ring-violet-300/60',
    icon: 'border-violet-300/40 bg-violet-400/10 text-violet-200',
    accent: 'text-violet-200',
    button: 'from-violet-500 to-indigo-500 shadow-violet-500/25',
  },
  emerald: {
    idle: 'border-emerald-400/25 bg-gradient-to-br from-emerald-950/45 via-cyan-950/30 to-slate-950/80',
    selected: 'border-emerald-300 shadow-[0_0_35px_rgba(52,211,153,0.3)] ring-1 ring-emerald-300/60',
    icon: 'border-emerald-300/40 bg-emerald-400/10 text-emerald-200',
    accent: 'text-emerald-200',
    button: 'from-emerald-500 to-cyan-500 shadow-emerald-500/25',
  },
} as const;

const ADVANCED_DECKS: Array<{ id: OracleDeckId; name: string; subtitle: string; path: string }> = [
  { id: 'tarot', name: '偉特塔羅', subtitle: '經典四大元素與大牌指引，釐清現況與轉折', path: '/tarot' },
  { id: 'lightworker', name: '光行者神諭', subtitle: '溫柔高頻訊息，陪伴內在覺察與光體對齊', path: '/lightworker' },
  { id: 'unicorns', name: '獨角獸塔羅', subtitle: '純淨溫和的療癒視角，安撫情緒與心靈指引', path: '/unicorns' },
  { id: 'dragons', name: '龍族塔羅', subtitle: '深沉守護與原始力量，看清課題與突破卡點', path: '/dragons' },
  { id: 'egyptian_gods', name: '埃及神諭', subtitle: '古老神聖象徵與智慧啟示，映照深層抉擇', path: '/egyptian-gods' },
  { id: 'work_your_light', name: 'Lightworker 光之訊息', subtitle: '喚醒內在光芒與使命感，給予清晰行動提醒', path: '/work-your-light' },
  { id: 'osho', name: '奧修禪卡', subtitle: '直指內在心理與情緒盲點，看穿表象執著', path: '/osho' },
];

function HomePage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const language = getLanguageFromPath(pathname);
  const copy = (key: string, fallback: string) => language === 'en' ? t(`oraclePage.${key}`, language) : fallback;
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<NeedOption['id'] | null>(null);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const [entitlement, setEntitlement] = useState<TarotEntitlement | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  const pendingRef = useRef<{ option: NeedOption; question: string } | null>(null);
  const startingRef = useRef(false);

  useEffect(() => {
    if (!user) { setEntitlement(null); return; }
    const refreshEntitlement = () => {
      void tarotEntitlementApi.me().then(({ entitlement: value }) => setEntitlement(value)).catch(() => setEntitlement(null));
    };
    refreshEntitlement();
    window.addEventListener('tarot-entitlement-changed', refreshEntitlement);
    return () => window.removeEventListener('tarot-entitlement-changed', refreshEntitlement);
  }, [user]);

  const selectNeed = (option: NeedOption) => {
    if (selectedId === option.id) return;
    setSelectedId(option.id);
    setQuestion('');
    setError('');
    trackOracleNeedSelected(option.needType);
  };

  const beginReading = useCallback(async (option: NeedOption, trimmedQuestion: string) => {
    if (startingRef.current) return;
    startingRef.current = true;
    setIsStarting(true);
    try {
      const access = (await tarotEntitlementApi.me()).entitlement;
      setEntitlement(access);
      setLoginRequired(false);
      pendingRef.current = null;
      trackOracleReadingStarted(option.needType, option.spreadType, option.deckType);
      navigate(getLocalizedPath(option.destination, language));
    } catch (err) {
      const apiError = err as Error & { status?: number };
      if (apiError.status === 401) {
        pendingRef.current = { option, question: trimmedQuestion };
        setLoginRequired(true);
        setError('');
      } else {
        setError(apiError.message || copy('accessError', '塔羅權限確認失敗，請稍後再試'));
      }
    } finally {
      startingRef.current = false;
      setIsStarting(false);
    }
  }, [navigate, user, language]);

  const startReading = async (event: FormEvent, option: NeedOption) => {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) { setError(copy('askQuestion', '請先輸入你想詢問的問題')); return; }
    await beginReading(option, trimmedQuestion);
  };

  useEffect(() => {
    if (!user || !loginRequired || !pendingRef.current) return;
    const pending = pendingRef.current;
    void beginReading(pending.option, pending.question);
  }, [user, loginRequired, beginReading]);

  const handleAdvancedDeckSelect = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const link = target.closest<HTMLElement>('[data-deck-id][data-deck-name]');
    if (!link) return;
    const deckId = link.dataset.deckId as OracleDeckId | undefined;
    const deckName = link.dataset.deckName;
    if (deckId && deckName) trackDeckSelect(deckId, deckName, link.getAttribute('href') ?? '');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3Mub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0ic3RhcnMiIHg9IjAiIHk9IjAiIHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48Y2lyY2xlIGN4PSIxIiBjeT0iMSIgcj0iMSIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjMpIi8+PGNpcmNsZSBjeD0iNTAiIGN5PSI4MCIgcj0iMC41IiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMikiLz48Y2lyY2xlIGN4PSIxMzAiIGN5PSI0MCIgcj0iMS41IiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuNCkiLz48Y2lyY2xlIGN4PSIxODAiIGN5PSIxNjAiIHI9IjAuOCIgZmlsbD0icmdiYSgyNTUsMjU1LDI1NSwwLjMpIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI3N0YXJzKSIvPjwvc3ZnPg==')] opacity-40" />

      <main className="relative mx-auto flex max-w-6xl flex-col items-center px-4 pb-14 pt-7 sm:px-6 sm:pt-12">
        <header className="mb-7 max-w-3xl text-center sm:mb-10">
          <Sparkles className="mx-auto mb-3 h-11 w-11 animate-pulse text-blue-300/80 sm:h-14 sm:w-14" />
          <h1 className="mb-3 font-serif text-3xl tracking-wide text-blue-100 drop-shadow-lg sm:text-5xl">{copy('title', '免費塔羅牌占卜：8套塔羅與神諭卡線上抽牌')}</h1>
          <p className="text-sm leading-relaxed text-blue-200/80 sm:text-lg">
            {copy('intro', '選擇需求、寫下問題，系統會自動為你連結合適的牌卡與牌陣')}
          </p>
        </header>
        <a
          href="https://api.crystalfield101.com/api/meditation/sso/start"
          className="mb-8 block w-full max-w-3xl rounded-3xl border border-violet-300/25 bg-gradient-to-br from-violet-950/60 via-slate-900/70 to-slate-950/80 p-5 text-left transition hover:border-violet-200/60 sm:p-6"
        >
          <p className="text-xs tracking-[0.22em] text-violet-200/75">AI MEDITATION</p>
          <h2 className="mt-2 font-serif text-2xl text-violet-50 sm:text-3xl">為此刻留一段冥想</h2>
          <p className="mt-2 leading-7 text-violet-100/75">寫下你現在的狀態，進入 AI 冥想空間，讓聲音陪你慢慢整理自己。</p>
          <span className="mt-4 inline-block rounded-full bg-violet-300 px-5 py-3 font-semibold text-slate-950">前往 AI 冥想 →</span>
        </a>
        <TarotWelcome />

        <section className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2" aria-label={language === 'en' ? 'Choose a reading topic' : '占卜需求選擇'}>
          {NEED_OPTIONS.map((option, index) => {
            const selected = selectedId === option.id;
            const styles = COLOR_STYLES[option.color];
            const Icon = option.icon;
            const translated = language === 'en' ? translations.en.oraclePage.needs[option.id] : null;

            return (
              <article
                key={option.id}
                className={`overflow-hidden rounded-3xl border backdrop-blur-sm transition duration-300 ${styles.idle} ${selected ? `${styles.selected} scale-[1.01]` : 'hover:-translate-y-0.5 hover:border-blue-300/40'}`}
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-4 p-5 text-left sm:p-6"
                  aria-expanded={selected}
                  aria-controls={`need-content-${option.id}`}
                  onClick={() => selectNeed(option)}
                >
                  <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${styles.icon}`}>
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`mb-1 block text-xs font-bold tracking-[0.22em] ${styles.accent}`}>
                      {language === 'en' ? `${copy('needLabel', 'OPTION')} ${index + 1}` : `選項 ${index + 1}`}
                    </span>
                    <span className="block font-serif text-xl tracking-wide text-white sm:text-2xl">
                      {translated?.shortLabel ?? option.shortLabel}
                    </span>
                  </span>
                  <ChevronDown className={`h-6 w-6 shrink-0 text-blue-200/70 transition-transform duration-300 ${selected ? 'rotate-180' : ''}`} />
                </button>

                {selected && (
                  <div id={`need-content-${option.id}`} className="border-t border-white/10 px-5 pb-6 pt-5 sm:px-6">
                    <h2 className="mb-3 font-serif text-xl text-blue-50 sm:text-2xl">{translated?.title ?? option.title}</h2>
                    <p className="mb-5 leading-7 text-blue-100/80">{translated?.description ?? option.description}</p>

                    <div className="mb-5 rounded-2xl border border-white/10 bg-slate-950/35 p-4">
                      <h3 className={`mb-3 text-sm font-bold tracking-wider ${styles.accent}`}>{copy('questionExamples', '適用問題')}</h3>
                      <ul className="space-y-2 text-sm leading-6 text-blue-100/75 sm:text-base">
                        {(translated?.questions ?? option.questions).map((item) => <li key={item}>・{item}</li>)}
                      </ul>
                    </div>

                    <form onSubmit={(event) => startReading(event, option)}>
                      <label htmlFor={`question-${option.id}`} className="mb-2 block text-sm font-bold text-blue-100">
                        {copy('questionLabel', '你想詢問的問題')}
                      </label>
                      <textarea
                        id={`question-${option.id}`}
                        value={question}
                        onChange={(event) => {
                          setQuestion(event.target.value);
                          if (error) setError('');
                        }}
                        maxLength={300}
                        rows={3}
                        placeholder={copy('questionPlaceholder', '請寫下一個你此刻最想得到指引的問題……')}
                        className="w-full resize-none rounded-2xl border border-blue-300/20 bg-slate-950/65 px-4 py-3 text-base leading-6 text-white outline-none transition placeholder:text-blue-200/35 focus:border-blue-300/60 focus:ring-2 focus:ring-blue-400/20"
                      />
                      {error && <p className="mt-2 text-sm text-rose-300" role="alert">{error}</p>}
                      <button
                        type="submit"
                        disabled={isStarting}
                        className={`mt-4 w-full rounded-2xl bg-gradient-to-r px-5 py-3.5 text-base font-bold tracking-widest text-white shadow-lg transition hover:scale-[1.01] active:scale-[0.99] ${styles.button}`}
                      >
                        {isStarting ? copy('checking', '確認資格中…') : copy('enterSpread', '進入牌陣')}
                      </button>
                    </form>
                    {loginRequired && selectedId === option.id && <div className="mt-5"><TarotLoginGate theme="dark" /></div>}
                  </div>
                )}
              </article>
            );
          })}
        </section>

        <p className="mt-7 text-center text-sm leading-6 text-blue-100/70">
          {!user && (language === 'en' ? 'Try all spreads with 7 shared free readings. Preview 50%; sign in with your account or Google for the rest.' : '免登入，所有牌陣共可免費體驗 7 次，先看 50%；登入晶域心語或 Google 帳號後查看剩餘 50%。')}
          {user && entitlement?.status === 'free_available' && `所有牌陣共用額度，剩餘免費 ${entitlement.free_readings_remaining} 次。`}
          {user && entitlement && ['expired', 'payment_pending', 'payment_failed'].includes(entitlement.status) && copy('browseOnly', '單張牌陣仍可免費占卜；多張牌陣免費額度用完後，請選擇月費方案。')}
          {user && entitlement && ['active', 'canceled_active'].includes(entitlement.status) && `目前會員可使用第 ${entitlement.plan_tier} 級方案所包含的牌陣。`}
        </p>

        <details open className="oracle-deck-selection mt-8 w-full max-w-3xl rounded-2xl border border-blue-300/15 bg-slate-950/35 px-4 py-3 text-blue-100/65">
          <summary className="cursor-pointer select-none py-1 text-center text-sm tracking-wide hover:text-blue-100">
            {copy('advanced', '進階選擇：我想自己選擇牌卡')}
          </summary>
          <div className="oracle-deck-grid mt-4 border-t border-blue-300/10 pt-4" onClick={handleAdvancedDeckSelect}>
            {ADVANCED_DECKS.map((deck, index) => (
              <Link
                key={deck.id}
                to={getLocalizedPath(deck.path, language)}
                data-deck-id={deck.id}
                data-deck-name={language === 'en' ? translations.en.oraclePage.deckNames[index] : deck.name}
                className="oracle-deck-theme"
              >
                <span className="oracle-deck-copy"><strong>{language === 'en' ? translations.en.oraclePage.deckNames[index] : deck.name}</strong><small>{deck.subtitle}</small></span><span className="oracle-deck-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </details>

        <Link to="/oracle/energies" className="mt-6 block w-full max-w-3xl rounded-3xl border border-amber-200/25 bg-gradient-to-br from-[#211533] to-[#11182b] p-6 text-left transition hover:border-amber-200/60"><p className="text-xs tracking-[.25em] text-amber-200/75">第 8 套牌卡・七脈輪全身掃描牌陣</p><h2 className="mt-2 text-2xl font-serif text-amber-50">8脈輪神諭卡・七脈輪全身掃描牌陣</h2><p className="mt-2 leading-7 text-violet-100/75">一次洗牌抽出七張，從海底輪到頂輪閱讀全身能量流動。</p><span className="mt-4 inline-block rounded-full bg-gradient-to-r from-violet-500 to-amber-400 px-5 py-3 font-semibold">開始七脈輪掃描 →</span></Link>

        <section className="mt-12 w-full max-w-5xl space-y-10 text-blue-100/85">
          <div>
            <h2 className="mb-4 font-serif text-2xl text-blue-50 sm:text-3xl">{copy('articleTitle', '晶域心語提供哪7種塔羅與神諭卡？')}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {(language === 'en' ? translations.en.oraclePage.deckDescriptions : [
                ['偉特塔羅', '經典圖像適合整理感情、工作、財運與行動選擇，提供單張、三張、凱爾特十字及前世因果解鎖陣。', '/tarot'],
                ['光行者神諭', '以靈魂使命與內在成長為主題，適合探索天賦、卡點與下一步方向，可選擇單張牌及十字交叉使命陣。', '/lightworker'],
                ['獨角獸塔羅', '以溫柔而鼓勵的訊息陪伴感情療癒、自我價值與人際關係探索，提供單張與三張牌陣。', '/unicorns'],
                ['龍族塔羅', '適合觀察關係清理、能量消耗、突破與行動勇氣，使用單張或三張牌陣整理自己的力量。', '/dragons'],
                ['埃及神諭', '從象徵與神話主題探索前世今生連結、人生課題與靈魂成長，可選擇單張及七張前世因果解鎖陣。', '/egyptian-gods'],
                ['Lightworker光之訊息', '適合整理靈魂任務、內在潛能與能量狀態，提供單張牌及宇宙十字牌陣作為藍圖與行動參考。', '/work-your-light'],
                ['奧修禪卡', '把注意力帶回當下，適合覺察情緒、內在卡點與生命狀態，可使用單張或三張牌陣。', '/osho'],
              ]).map(([name, text, path]) => (
                <article key={path} className="rounded-2xl border border-blue-300/15 bg-slate-950/35 p-5">
                  <h3 className="mb-2 text-lg font-semibold text-blue-50">{name}</h3>
                  <p className="mb-3 text-sm leading-7">{text}</p>
                  <Link className="text-sm font-semibold text-blue-300 underline-offset-4 hover:underline" to={getLocalizedPath(path, language)}>{language === 'en' ? copy('deckLink', 'Explore deck and spreads') : `查看${name}介紹與牌陣`}</Link>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 font-serif text-2xl text-blue-50 sm:text-3xl">{copy('howToChoose', '如何選擇適合自己的牌卡？')}</h2>
            <p className="mb-4 leading-7">{copy('chooseIntro', '以下是依照主題整理的選擇建議，不代表絕對結果；你也可以瀏覽牌卡介紹後，選擇當下最有共鳴的一組：')}</p>
            <ul className="grid gap-2 sm:grid-cols-2 leading-7">
              {(['感情、工作、財運', '靈魂使命與天賦', '溫柔療癒與自我價值', '關係清理與突破', '前世因果與人生課題', '高維指引與靈魂藍圖', '情緒覺察與活在當下']).map((theme, index) => (
                <li key={theme}>{language === 'en' ? translations.en.oraclePage.themes[index] : theme}：<Link className="text-blue-300 underline" to={getLocalizedPath(ADVANCED_DECKS[index].path, language)}>{language === 'en' ? translations.en.oraclePage.deckNames[index] : ADVANCED_DECKS[index].name}</Link></li>
              ))}
            </ul>
          </div>

          <section className="rounded-2xl border border-blue-300/15 bg-slate-950/35 p-5 sm:p-6">
            <h2 className="mb-3 font-serif text-2xl text-blue-50 sm:text-3xl">關於神諭卡指引系統設計者｜韋德老師</h2>
            <p className="leading-7">每一張抽出的牌卡，都是潛意識與宇宙給你的溫柔提示。擁有超過 10 年塔羅與命理實戰經驗、並具備高階水晶治療師與 20 多年內修底蘊的韋德老師，將傳統占卜智慧與能量頻率融入線上抽牌系統中，希望在你需要方向時，隨時為你點亮一盞燈。</p>
            <p className="mt-3 leading-7">（若牌卡訊息觸動了你，想針對個人現況進行更深入的牌陣解讀或能量調理，歡迎預約韋德老師一對一諮詢。）</p>
          </section>

          <div>
            <h2 className="mb-3 font-serif text-2xl text-blue-50 sm:text-3xl">{copy('spreadsTitle', '晶域心語有哪些塔羅牌陣？')}</h2>
            <p className="leading-7">{copy('spreadsBody', '不同牌卡提供不同牌陣：單張牌陣適合聚焦一個提醒；三張牌陣適合觀察時間或多個面向；實際可用牌陣以各牌卡頁面顯示為準。')}</p>
          </div>

          <div>
            <h2 className="mb-3 font-serif text-2xl text-blue-50 sm:text-3xl">{copy('questionsTitle', '線上塔羅占卜可以問什麼？')}</h2>
            <p className="leading-7">{copy('questionsBody', '你可以圍繞感情發展、工作與事業、財運方向、人際關係、目前卡點、前世因果、靈魂使命、內在成長與下一步行動來整理問題。塔羅與神諭卡用於自我覺察與方向整理，不代替醫療、心理、法律或投資專業意見。')}</p>
          </div>

          <div>
            <h2 className="mb-3 font-serif text-2xl text-blue-50 sm:text-3xl">{copy('aboutTitle', '關於韋德老師與晶域心語')}</h2>
            <p className="leading-7">{language === 'en' ? translations.en.oraclePage.aboutBody : '韋德老師擁有十年以上塔羅、水晶療癒及命理實務經驗，是水晶療癒老師與身心靈系統設計者，整合塔羅、生命靈數、人類圖、印度占星與水晶能量，設計晶域心語的自我探索系統。'}{['numerology', 'human-design', 'vedic-astrology'].map((path, index) => <Link key={path} className="mx-1 text-blue-300 underline" to={getLocalizedPath(`/${path}`, language)}>{language === 'en' ? translations.en.oraclePage.services[index] : ['生命靈數', '人類圖', '印度占星'][index]}</Link>)}</p>
          </div>

          <div>
            <h2 className="mb-4 font-serif text-2xl text-blue-50 sm:text-3xl">{copy('faqTitle', '常見問題')}</h2>
            <div className="space-y-3">
              {(language === 'en' ? translations.en.oraclePage.faqs : [
                ['線上塔羅牌占卜準確嗎？', '塔羅與神諭卡適合用來整理當下感受與可能方向，不保證固定結果。'],
                ['塔羅牌可以問哪些問題？', '可以詢問感情、工作、財運、人際關係、目前卡點、前世因果、靈魂使命、內在成長與下一步行動。'],
                ['同一个问题可以重复占卜吗？', '建议先沉淀并观察现实变化，在问题或情境有新发展时再重新整理。'],
                ['单张牌和三张牌有什么不同？', '单张牌聚焦一个当下提醒；三张牌可观察时间变化、不同面向或行动脉络。'],
                ['凯尔特十字牌阵适合什么问题？', '适合希望从多个角度深入整理复杂处境、影响因素与行动方向的问题。'],
                ['前世因果解锁阵是什么？', '这是七张牌的探索牌阵，用来分层观察前世今生连结与人生课题。'],
                ['不知道该选哪一组牌怎么办？', '可依首页主题建议选择，也可以浏览七组牌卡介绍后凭直觉决定。'],
                ['塔羅占卜結果可以代替專業意見嗎？', '不可以；醫療、心理、法律或投資問題請諮詢合格專業人士。'],
                ['塔羅月費方案如何選擇？', '免登入，七種牌組的所有牌陣共可免費體驗 7 次；先顯示 50% 解讀，登入後查看剩餘 50%。NT$600/月包含單張與三張牌陣，NT$1,000/月另含前世因果陣，NT$1,500/月可使用全部牌組與牌陣；會員期間內，方案涵蓋的牌陣可無限次占卜。'],
              ]).map(([questionText, answer]) => (
                <details key={questionText} className="rounded-xl border border-blue-300/15 bg-slate-950/30 px-4 py-3">
                  <summary className="cursor-pointer font-semibold text-blue-50">{questionText}</summary>
                  <p className="mt-2 leading-7">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <footer className="mt-12 text-center text-sm italic text-blue-200/45">
          {copy('closing', '願你的內在智慧，照亮前行的道路')}
        </footer>
      </main>
    </div>
  );
}

export default HomePage;
