import { ArrowLeft, Menu, Shield, X } from 'lucide-react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { adminApi } from '../lib/api';
import { getLanguageFromPath, getLocalizedPath, t, translations } from '../lib/i18n';
import { authUrlFor } from '../lib/authLocale';
import LanguageSwitcher from './LanguageSwitcher';

const ACCENTS = {
  orange:  { border: 'rgba(249,115,22,0.30)',  text: '#fb923c' },
  cyan:    { border: 'rgba(6,182,212,0.30)',    text: '#22d3ee' },
  pink:    { border: 'rgba(236,72,153,0.30)',   text: '#f472b6' },
  emerald: { border: 'rgba(16,185,129,0.30)',   text: '#34d399' },
  yellow:  { border: 'rgba(234,179,8,0.30)',    text: '#facc15' },
  violet:  { border: 'rgba(139,92,246,0.30)',   text: '#a78bfa' },
  teal:    { border: 'rgba(20,184,166,0.30)',   text: '#2dd4bf' },
  purple:  { border: 'rgba(168,85,247,0.30)',   text: '#c084fc' },
  blue:    { border: 'rgba(59,130,246,0.30)',   text: '#60a5fa' },
  slate:   { border: 'rgba(148,163,184,0.20)',  text: '#94a3b8' },
} as const;

type Accent = keyof typeof ACCENTS;

const ROUTES: Record<string, { title: string; accent: Accent }> = {
  '/':                           { title: '晶域心語',            accent: 'slate'   },
  '/oracle':                     { title: '塔羅神諭',            accent: 'slate'   },
  '/privacy':                    { title: '隱私權政策',          accent: 'slate'   },
  '/course':                     { title: 'Codex 課程',           accent: 'cyan'    },
  '/tarot':                      { title: '偉特塔羅',            accent: 'orange'  },
  '/tarot-single':               { title: '偉特塔羅 · 單張',     accent: 'orange'  },
  '/lightworker':                { title: '光行者神諭',           accent: 'cyan'    },
  '/lightworker/celtic-cross':   { title: '十字交叉使命陣',       accent: 'cyan'    },
  '/unicorns':                   { title: '獨角獸塔羅',           accent: 'pink'    },
  '/dragons':                    { title: '龍族塔羅',             accent: 'emerald' },
  '/egyptian-gods':              { title: '埃及神諭',             accent: 'yellow'  },
  '/work-your-light':            { title: '光之訊息',             accent: 'violet'  },
  '/work-your-light-single':     { title: '光之訊息 · 深度解說',  accent: 'violet'  },
  '/cosmic-cross':               { title: '宇宙十字陣',           accent: 'orange'  },
  '/osho':                       { title: '奧修禪卡',             accent: 'teal'    },
  '/osho/single':                { title: '奧修禪卡 · 單張',      accent: 'teal'    },
  '/osho/three':                 { title: '奧修禪卡 · 三張',      accent: 'teal'    },
  '/numerology':                 { title: '生命靈數',             accent: 'purple'  },
  '/vedic-astrology':            { title: '印度占星',             accent: 'yellow'  },
  '/checkout/return':            { title: '付款結果',             accent: 'blue'    },
  '/membership':                 { title: '月費會員',             accent: 'slate'   },
  '/admin':                      { title: '管理後台',             accent: 'slate'   },
  '/admin/settings':             { title: '設定',                 accent: 'slate'   },
  '/admin/kpi':                  { title: 'KPI',                  accent: 'slate'   },
  '/admin/members':              { title: '會員資料',             accent: 'slate'   },
  '/admin/vedic-reviews':         { title: '印度占星評價',       accent: 'slate'   },
};

const HIDDEN_ON = new Set(['/auth', '/login', '/register']);

const ORACLE_BACK_ROUTES = new Set([
  '/tarot',
  '/tarot-single',
  '/lightworker',
  '/lightworker/celtic-cross',
  '/unicorns',
  '/dragons',
  '/egyptian-gods',
  '/work-your-light',
  '/work-your-light-single',
  '/cosmic-cross',
  '/osho',
  '/osho/single',
  '/osho/three',
]);

export default function PageHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut, loading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const language = getLanguageFromPath(location.pathname);
  const copy = translations[language];
  const copyT = (key: string) => t(key, language);

  useEffect(() => {
    if (!user) { setIsAdmin(false); return; }
    adminApi.check().then(({ isAdmin }) => setIsAdmin(isAdmin)).catch(() => {});
  }, [user]);

  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname, location.search]);

  const normalizedPath = location.pathname.replace(/^\/en/, '').replace(/\/+$/, '') || '/';

  if (HIDDEN_ON.has(normalizedPath)) return null;

  const isHome = normalizedPath === '/';
  const route = ROUTES[normalizedPath] ?? { title: '', accent: 'slate' as Accent };
  const translatedTitle = copyT(`routeTitles.${normalizedPath}`);
  const pageTitle = translatedTitle.startsWith('routeTitles.')
    ? (normalizedPath.startsWith('/human-design/') ? copyT('routeTitles./human-design/article')
      : normalizedPath.startsWith('/vedic-astrology/') ? copyT('routeTitles./vedic-astrology/article')
        : route.title)
    : translatedTitle;
  const { border, text } = ACCENTS[route.accent];
  const backTarget = ORACLE_BACK_ROUTES.has(normalizedPath) ? getLocalizedPath('/oracle', language) : getLocalizedPath('/', language);
  const backLabel = ORACLE_BACK_ROUTES.has(normalizedPath) ? copy.tarotHome : copy.home;
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const loginUrl = authUrlFor(location.pathname, 'login', returnTo);
  const signupUrl = authUrlFor(location.pathname, 'signup', returnTo);
  const authReturnState = { returnState: location.state };

  return (
    <header className={isHome && language === 'zh-Hant' ? 'hidden md:block' : undefined} style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: 'rgba(5, 2, 18, 0.90)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderBottom: `1px solid ${border}`,
    }}>
      <div style={{
        maxWidth: 1100,
        margin: '0 auto',
        padding: '0 20px',
        height: 52,
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'center',
        gap: 12,
      }}>

        {/* Left: back button (empty on home) */}
        <div className="flex items-center gap-3 whitespace-nowrap">
          {isHome && <>
            <Link to={getLocalizedPath('/', language)} style={{ color: text, fontSize: 13, fontWeight: 500, padding: '4px 0' }}>{copy.home}</Link>
            <a href="https://api.crystalfield101.com/api/meditation/sso/start" style={{ color: '#c4b5fd', fontSize: 13, fontWeight: 600, padding: '4px 0', whiteSpace: 'nowrap' }}>AI 冥想</a>
            <a href="https://wadevibecoding.com/course" style={{ color: '#67e8f9', fontSize: 13, fontWeight: 600, padding: '4px 0' }}>Codex 課程</a>
            <a href="https://wadevibecoding.com/ai-video" style={{ color: '#f0abfc', fontSize: 13, fontWeight: 600, padding: '4px 0' }}>AI 短影音創作班</a>
            <Link to="/blog" style={{ color: '#a5f3fc', fontSize: 13, fontWeight: 600, padding: '4px 0' }}>Vibe Coding 部落格</Link>
          </>}
          {!isHome && (
            <button
              onClick={() => navigate(backTarget)}
              style={{ color: text, display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0' }}
            >
              <ArrowLeft style={{ width: 14, height: 14 }} strokeWidth={2.2} />
              {backLabel}
            </button>
          )}
          {!isHome && <Link to="/blog" style={{ color: '#a5f3fc', fontSize: 13, fontWeight: 600, padding: '4px 0' }}>部落格</Link>}
          {normalizedPath === '/meditation/high-priest' && (
            <Link
              to="/meditation"
              style={{ color: text, fontSize: 13, fontWeight: 500, padding: '4px 0' }}
            >
              回埃及十神冥想
            </Link>
          )}
          {normalizedPath.startsWith('/maya-calendar/') && (
            <Link to={getLocalizedPath('/maya-calendar/', language)}
              style={{ color: text, fontSize: 13, fontWeight: 500, padding: '4px 0' }}>
              {language === 'en' ? 'Back to Maya' : '回馬雅曆'}
            </Link>
          )}
        </div>

        {/* Center: page title — always truly centered */}
        <div className="hidden sm:flex" style={{ justifyContent: 'center' }}>
          {pageTitle && (
            <span style={{ fontFamily: 'serif', fontSize: 15, letterSpacing: '0.25em', color: text, whiteSpace: 'nowrap' }}>
              {pageTitle}
            </span>
          )}
        </div>

        {/* Right: locale switcher and responsive account actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <LanguageSwitcher />
          {isAdmin && (
            <Link to="/admin" title={copyT('admin')} className="hidden sm:flex" style={{ color: text, opacity: 0.6, alignItems: 'center', flexShrink: 0 }}>
              <Shield style={{ width: 14, height: 14 }} />
            </Link>
          )}
          {user && (
            <Link to={getLocalizedPath('/membership', language)} title={copy.member} className="hidden sm:block" style={{ color: text, opacity: 0.75, fontSize: 11, textDecoration: 'none', flexShrink: 0 }}>
              {language === 'en' ? 'My Account' : copy.member}
            </Link>
          )}
          {!loading && (user ? (
            <div className="hidden sm:flex" style={{
              alignItems: 'center', background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)', borderRadius: 999,
              overflow: 'hidden', flexShrink: 0,
            }}>
              <span style={{ padding: '4px 8px 4px 12px', color: 'rgba(226,232,240,0.70)', fontSize: 11, maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.email?.split('@')[0]}
              </span>
              <button onClick={signOut} style={{ padding: '4px 10px 4px 6px', background: 'none', border: 'none', borderLeft: '1px solid rgba(255,255,255,0.10)', color: 'rgba(226,232,240,0.50)', fontSize: 11, cursor: 'pointer' }}>
                {language === 'en' ? 'Sign Out' : copyT('logout')}
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button onClick={() => navigate(loginUrl, { state: authReturnState })} style={{ padding: '4px 14px', background: `${text}1a`, border: `1px solid ${border}`, borderRadius: 999, color: text, fontSize: 12, fontWeight: 500, cursor: 'pointer', flexShrink: 0 }}>
                {language === 'en' ? 'Sign In' : copyT('login')}
              </button>
              <Link to={signupUrl} state={authReturnState} style={{ color: text, fontSize: 12, fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap', padding: '4px 2px' }}>
                {language === 'en' ? 'Sign Up' : '註冊'}
              </Link>
            </div>
          ))}
          <button type="button" className="inline-flex sm:hidden items-center justify-center rounded-full border border-white/15 p-2 text-slate-100" aria-label={mobileMenuOpen ? (language === 'en' ? 'Close menu' : '關閉選單') : (language === 'en' ? 'Open menu' : '開啟選單')} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>
            {mobileMenuOpen ? <X style={{ width: 18, height: 18 }} /> : <Menu style={{ width: 18, height: 18 }} />}
          </button>
        </div>
        {mobileMenuOpen && (
          <nav className="sm:hidden absolute right-4 top-[52px] z-50 flex min-w-44 flex-col gap-1 rounded-lg border border-white/15 bg-slate-950 p-2 shadow-xl" aria-label={language === 'en' ? 'Account menu' : '帳戶選單'}>
            <a href="https://api.crystalfield101.com/api/meditation/sso/start" onClick={() => setMobileMenuOpen(false)} className="rounded px-3 py-2 text-sm text-violet-200">AI 冥想</a>
            {isAdmin && <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="rounded px-3 py-2 text-sm text-blue-200">{copyT('admin')}</Link>}
            {user ? (
              <>
                <Link to={getLocalizedPath('/membership', language)} onClick={() => setMobileMenuOpen(false)} className="rounded px-3 py-2 text-sm text-blue-200">{language === 'en' ? 'My Account' : copy.member}</Link>
                <button onClick={() => { setMobileMenuOpen(false); void signOut(); }} className="rounded px-3 py-2 text-left text-sm text-blue-200">{language === 'en' ? 'Sign Out' : copyT('logout')}</button>
              </>
            ) : (
              <>
                <Link to={loginUrl} state={authReturnState} onClick={() => setMobileMenuOpen(false)} className="rounded px-3 py-2 text-sm text-blue-200">{language === 'en' ? 'Sign In' : copyT('login')}</Link>
                <Link to={signupUrl} state={authReturnState} onClick={() => setMobileMenuOpen(false)} className="rounded px-3 py-2 text-sm text-blue-200">{language === 'en' ? 'Sign Up' : '註冊'}</Link>
              </>
            )}
          </nav>
        )}

      </div>
    </header>
  );
}
