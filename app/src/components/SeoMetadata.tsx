import { humanDesignEnglishDescription, humanDesignHome, humanDesignStructuredData, humanDesignArticles as hdContent } from '../lib/humanDesignSeo';
import { numerologyHome, numerologyArticles, numerologyStructuredData, type NumerologySlug } from '../lib/numerologySeo';
import humanDesignFaqs from '../data/human-design/faqs.json';
/* eslint-disable react-refresh/only-export-components */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import humanDesignArticles from '../data/human-design/articles.json';
import vedicArticles from '../data/vedic-astrology/articles.json';
import vedicLandingContent from '../data/vedic-astrology/landing.json';
import { mayaMemberSeo, mayaSeoContent, mayaSeoStructuredData } from '../lib/mayaSeo';
import { chakraSeo, chakraStructuredData } from '../lib/chakraSeo';
import { blogArticles } from '../data/blogArticles';

export type SeoConfig = {
  title: string;
  description: string;
  canonical: string;
  h1: string;
  intro: string;
  articleSection?: string;
};

const BASE_PUBLIC_SEO: Record<string, SeoConfig> = {
  '/maya-calendar': {
    title: mayaSeoContent('zh-TW').title,
    description: mayaSeoContent('zh-TW').description,
    canonical: 'https://www.crystalfield101.com/maya-calendar/',
    h1: mayaSeoContent('zh-TW').h1,
    intro: 'Dreamspell 是現代 13 月亮曆系統，並非傳統馬雅 Tzolk’in 曆法。內容僅供自我探索，不是科學、醫療或未來事件預測。',
  },
  '/': {
    title: '晶域心語｜塔羅、生命靈數、人類圖與印度占星',
    description: '晶域心語結合塔羅牌占卜、生命靈數、人類圖與印度占星，提供自我探索工具，協助你整理當下課題、個人天賦與人生方向。',
    canonical: 'https://www.crystalfield101.com/',
    h1: '晶域心語',
    intro: '晶域心語是一個結合塔羅牌占卜、生命靈數、人類圖與印度占星的自我探索平台，協助使用者理解當下課題、個人天賦、能量特質與人生方向。',
  },
  '/course': {
    title: 'Vibe Coding 課程常見問題：零基礎能學嗎？7 天做出可銷售線上課｜韋德老師',
    description: '想學 Vibe Coding 卻不會寫程式？本篇整理誰適合學 Vibe Coding、零基礎學習流程、金流串接與實戰成果，帶你了解如何用 AI 在 7 天打造可銷售的線上課與互動工具。',
    canonical: 'https://wadevibecoding.com/course/',
    h1: 'Vibe Coding 課程常見問題：零基礎也能打造線上課嗎？',
    intro: '用 Vibe Coding 與 AI 協作，把專業與創意逐步製作成可展示、可銷售與可持續擴充的線上課程和互動工具。',
  },
  '/oracle': {
    title: '免費塔羅牌占卜｜7套塔羅與神諭卡線上抽牌｜晶域心語',
    description: '免費體驗7套線上塔羅與神諭卡，包含偉特塔羅、光行者神諭、獨角獸塔羅、龍族塔羅、埃及神諭、光之訊息與奧修禪卡，探索感情、事業、前世因果與靈魂指引。',
    canonical: 'https://www.crystalfield101.com/oracle/',
    h1: '免費塔羅牌占卜：7套塔羅與神諭卡線上抽牌',
    intro: '晶域心語提供七套塔羅與神諭卡線上抽牌入口，依照你的問題選擇牌卡與牌陣，用於自我覺察、整理當下方向與下一步行動。',
  },
  '/tarot': {
    title: '偉特塔羅線上占卜｜單張、三張與凱爾特十字｜晶域心語',
    description: '線上體驗偉特塔羅牌占卜，可選擇單張、三張、凱爾特十字及前世因果解鎖陣，探索感情、工作、財運與目前行動方向。',
    canonical: 'https://www.crystalfield101.com/tarot/',
    h1: '偉特塔羅',
    intro: '偉特塔羅以清楚的圖像象徵整理現實處境，適合思考感情發展、工作與事業、財運方向和目前的行動選擇。本網站提供單張、三張、凱爾特十字與前世因果解鎖陣。',
  },
  '/lightworker': {
    title: '光行者神諭卡占卜｜探索靈魂使命與內在指引｜晶域心語',
    description: '透過光行者神諭卡接收靈魂使命與內在成長指引，使用單張牌及十字交叉使命陣，探索天賦、卡點與下一步方向。',
    canonical: 'https://www.crystalfield101.com/lightworker/',
    h1: '光行者神諭',
    intro: '光行者神諭適合在尋找靈魂使命、個人天賦或內在成長方向時使用。你可以選擇單張牌，或使用十字交叉使命陣，從當下的卡點與資源整理下一步方向。',
  },
  '/unicorns': {
    title: '獨角獸塔羅線上占卜｜感情療癒與溫柔指引｜晶域心語',
    description: '線上抽取獨角獸塔羅與神諭卡，透過單張或三張牌探索感情、人際關係、自我價值及過去、現在與未來的能量變化。',
    canonical: 'https://www.crystalfield101.com/unicorns/',
    h1: '獨角獸塔羅',
    intro: '獨角獸塔羅以溫柔、鼓勵的語氣陪伴自我探索，適合整理感情、人際關係與自我價值。單張牌可聚焦當下提醒，三張牌則可觀察過去、現在與未來的能量變化。',
  },
  '/dragons': {
    title: '龍族塔羅線上占卜｜關係清理、突破與行動力量｜晶域心語',
    description: '透過龍族塔羅單張及三張牌陣，探索關係消耗、能量清理、行動勇氣與突破方向，找回屬於自己的力量。',
    canonical: 'https://www.crystalfield101.com/dragons/',
    h1: '龍族塔羅',
    intro: '龍族塔羅適合面對關係消耗、界線整理與行動上的突破。你可以用單張牌確認當下需要看見的力量，也可以用三張牌整理能量清理、阻礙與行動方向。',
  },
  '/egyptian-gods': {
    title: '埃及神諭卡占卜｜前世因果與人生課題解析｜晶域心語',
    description: '線上體驗埃及神諭卡，透過單張指引及七張前世因果解鎖陣，探索前世今生的連結、人生課題與靈魂成長方向。',
    canonical: 'https://www.crystalfield101.com/egyptian-gods/',
    h1: '埃及神諭',
    intro: '埃及神諭卡適合探索前世今生的連結、反覆出現的人生課題與靈魂成長方向。單張指引適合聚焦一個問題，七張前世因果解鎖陣則用來分層整理相關主題。',
  },
  '/work-your-light': {
    title: '光之訊息卡占卜｜宇宙十字與靈魂藍圖指引｜晶域心語',
    description: '線上抽取Lightworker光之訊息卡，透過單張牌及宇宙十字牌陣，探索靈魂任務、內在潛能、能量狀態與行動指引。',
    canonical: 'https://www.crystalfield101.com/work-your-light/',
    h1: '光之訊息',
    intro: 'Lightworker 光之訊息卡適合在整理靈魂任務、內在潛能與能量狀態時使用。單張牌提供聚焦的訊息，宇宙十字牌陣則從多個角度整理靈魂藍圖與行動指引。',
  },
  '/osho': {
    title: '奧修禪卡線上占卜｜覺察情緒與內在狀態｜晶域心語',
    description: '透過奧修禪卡單張與三張牌陣，覺察目前情緒、內在卡點及生命狀態，從當下意識中找到更清楚的行動方向。',
    canonical: 'https://www.crystalfield101.com/osho/',
    h1: '奧修禪卡',
    intro: '奧修禪卡把注意力帶回當下，適合覺察目前情緒、內在卡點與生命狀態。單張牌用於即時觀察，三張牌可從過去、現在、未來或身心靈角度整理意識。',
  },
  '/numerology': {
    ...numerologyHome,
    canonical: 'https://www.crystalfield101.com/numerology/',
    intro: '輸入出生日期進行生命靈數計算，了解生日數字、基礎天賦、缺失數字與個人流年，並將數字自我探索與水晶能量建議整合參考。',
  },
  '/human-design': {
    ...humanDesignHome,
    canonical: 'https://www.crystalfield101.com/human-design/',
    intro: '輸入出生年月日、出生時間與出生地點，建立你的人類圖能量藍圖，了解自己的能量類型、策略、內在權威、人生角色與定義。結果適合作為自我覺察與生活實驗的參考，不是對人生的絕對定論。',
  },
  '/vedic-astrology': {
    title: vedicLandingContent.zhHant.title,
    description: vedicLandingContent.zhHant.description,
    canonical: 'https://www.crystalfield101.com/vedic-astrology/',
    h1: vedicLandingContent.zhHant.h1,
    intro: vedicLandingContent.zhHant.intro,
  },
  '/ziwei-doushu': {
    title: '紫微斗數排盤｜本命、十年大運與流年｜晶域心語',
    description: '輸入出生日期、時辰、時區與性別，探索紫微斗數本命、十年大運與流年盤面，作為自我覺察與行動整理的參考。',
    canonical: 'https://www.crystalfield101.com/ziwei-doushu/',
    h1: '紫微斗數｜看見你的生命節奏',
    intro: '用一張結構化命盤，慢慢探索自己的能力、關係與下一步。',
  },
  '/meditation': {
    title: '埃及十神冥想｜哈索爾女神冥想免費試聽｜晶域心語',
    description: '跟著哈索爾女神走進古埃及神殿，在引導冥想中感受愛與喜悅，把溫柔留給自己。免費完整試聽哈索爾女神篇，並探索晶域心語的埃及十神冥想系列。',
    canonical: 'https://www.crystalfield101.com/meditation/',
    h1: '埃及十神冥想',
    intro: '以古埃及神話為靈感，透過呼吸、聲音與神殿意象，留一段時間回到自己。先從哈索爾女神冥想開始，練習把給別人的溫柔，也留給自己。',
  },
  '/blog': {
    title: '晶域心語部落格｜自我探索、冥想與內容實作',
    description: '閱讀晶域心語關於自我探索、冥想、命理工具與內容實作的文章，從理解當下開始，整理出更清楚的下一步。',
    canonical: 'https://www.crystalfield101.com/blog/',
    h1: '晶域心語部落格',
    intro: '整理自我探索、冥想、命理工具與內容實作，陪你把問題整理成更清楚的下一步。',
    articleSection: '晶域心語部落格',
  },
  '/egyptian-meditation': {
    title: '古埃及十神冥想完整版｜10 個引導音頻與身心靈導航電子書｜晶域心語',
    description: '古埃及十神冥想完整版，包含 10 個約 10 分鐘引導音頻、埃及十神身心靈導航電子書與情境選神指南，陪你從呼吸、身體與神話象徵回到自己。',
    canonical: 'https://www.crystalfield101.com/egyptian-meditation/',
    h1: '古埃及十神冥想完整版｜10 個引導音頻 ＋ 埃及十神身心靈導航電子書',
    intro: '當你不知道自己怎麼了，先挑一位神，坐下來十分鐘。用聲音與神話象徵，陪自己整理情緒、界線、失落與下一步。',
    articleSection: '古埃及十神冥想',
  },
  '/meditation/high-priest': {
    title: '埃及金字塔冥想｜古埃及神廟引導冥想・免費試聽｜晶域心語',
    description: '跟著韋德老師的引導，走進古埃及金字塔與神廟的意象，透過呼吸、聲音與想像，留一段時間靜心與自我覺察。提供 2 段免費試聽與 6 段付費冥想。',
    canonical: 'https://www.crystalfield101.com/meditation/high-priest/',
    h1: '埃及金字塔及古埃及神廟冥想',
    intro: '走進古埃及神聖空間，進行一場跨越時空的靈魂深層淨化。',
  },
  '/chakra-test': chakraSeo,
};

const HUMAN_DESIGN_ARTICLE_SEO: Record<string, SeoConfig> = Object.fromEntries(
  Object.entries(humanDesignArticles).map(([slug, article]) => [
    `/human-design/${slug}`,
    {
      title: article.title,
      description: article.description,
      canonical: `https://www.crystalfield101.com/human-design/${slug}/`,
      h1: article.h1,
      intro: article.intro,
      articleSection: article.section,
    },
  ]),
);

const VEDIC_ARTICLE_SEO: Record<string, SeoConfig> = Object.fromEntries(
  Object.entries(vedicArticles).map(([slug, article]) => [
    `/vedic-astrology/${slug}`,
    {
      title: article.title,
      description: article.description,
      canonical: `https://www.crystalfield101.com/vedic-astrology/${slug}/`,
      h1: article.h1,
      intro: article.summary,
      articleSection: '印度占星知識專區',
    },
  ]),
);

export const PUBLIC_SEO: Record<string, SeoConfig> = {
  ...BASE_PUBLIC_SEO,
  ...Object.fromEntries(blogArticles.map((article) => [`/blog/${article.slug}`, {
    title: `${article.title}｜Vibe Coding 實戰部落格`, description: article.description,
    canonical: `https://www.crystalfield101.com/blog/${article.slug}/`, h1: article.title, intro: article.description, articleSection: '晶域心語部落格',
  }])),
  ...Object.fromEntries(Object.entries(numerologyArticles).map(([slug, article]) => [`/numerology/${slug}`, {
    title: article.title, description: article.description, h1: article.h1, intro: article.intro,
    canonical: `https://www.crystalfield101.com/numerology/${slug}/`, articleSection: 'Numerology',
  }])),
  ...HUMAN_DESIGN_ARTICLE_SEO,
  ...VEDIC_ARTICLE_SEO,
};

const ENGLISH_PUBLIC_SEO: Record<string, Pick<SeoConfig, 'title' | 'description' | 'h1' | 'intro'>> = {
  '/maya-calendar': {
    title: mayaSeoContent('en').title,
    description: mayaSeoContent('en').description,
    h1: mayaSeoContent('en').h1,
    intro: 'Dreamspell is a modern 13 Moon calendar system, not the traditional Maya Tzolk’in calendar. Its symbolic insights are for self-reflection, not scientific claims, medical advice, or predictions.',
  },
  '/': { title: 'Crystal Field | Tarot, Numerology, Human Design and Vedic Astrology', description: 'Explore tarot readings, numerology, Human Design, and Vedic astrology as tools for reflection and self-discovery.', h1: 'Crystal Field', intro: 'Explore tarot, numerology, Human Design, and Vedic astrology to reflect on your strengths, questions, and next steps.' },
  '/oracle': { title: 'Free Tarot and Oracle Card Readings | Crystal Field', description: 'Explore seven tarot and oracle decks, including Rider-Waite, Lightworker, Unicorn, Dragon, Egyptian, Work Your Light, and Osho Zen Tarot.', h1: 'Free Tarot and Oracle Card Readings', intro: 'Choose a deck and spread to reflect on your question, current circumstances, and possible next steps.' },
  '/privacy': { title: 'Privacy Policy | Crystal Field', description: 'Learn how Crystal Field collects, uses, retains, and protects information when you use our website and services.', h1: 'Crystal Field Privacy Policy', intro: 'This policy explains how we handle information when you use Crystal Field.' },
  '/tarot': { title: 'Online Rider-Waite Tarot Reading | Crystal Field', description: 'Choose a single card, three-card spread, Celtic Cross, or past-life pattern spread for reflection on relationships, work, and life direction.', h1: 'Rider-Waite Tarot', intro: 'Use the imagery and symbolism of Rider-Waite Tarot to reflect on your circumstances and choices.' },
  '/lightworker': { title: 'Lightworker Oracle Reading | Crystal Field', description: 'Explore a single-card reading or Celtic Cross spread to reflect on your gifts, purpose, and direction.', h1: 'Lightworker Oracle', intro: 'Choose a spread and use its prompts to reflect on your purpose and next steps.' },
  '/unicorns': { title: 'Unicorn Oracle Reading | Crystal Field', description: 'Explore a gentle single-card or three-card oracle reading for reflection on relationships, self-worth, and personal growth.', h1: 'Unicorn Oracle', intro: 'Use these cards as gentle prompts for reflecting on relationships, self-worth, and care.' },
  '/dragons': { title: 'Dragon Oracle Reading | Crystal Field', description: 'Use single-card and three-card spreads to reflect on boundaries, difficult patterns, courage, and possible next steps.', h1: 'Dragon Oracle', intro: 'Reflect on boundaries, recurring patterns, and the next step you can choose.' },
  '/egyptian-gods': { title: 'Egyptian Oracle Reading | Crystal Field', description: 'Explore an Egyptian oracle card or seven-card spread inspired by ancient symbols and stories.', h1: 'Egyptian Oracle', intro: 'Use stories and symbols as prompts for reflecting on choices and life themes.' },
  '/work-your-light': { title: 'Work Your Light Oracle Reading | Crystal Field', description: 'Explore a single card or Cosmic Cross spread with prompts for intuition, reflection, and personal growth.', h1: 'Work Your Light', intro: 'Use these cards to reconnect with your own experience and consider what may help you move forward.' },
  '/cosmic-cross': { title: 'Cosmic Cross Tarot Spread | Crystal Field', description: 'Explore an eleven-card spread across several aspects of life and personal reflection.', h1: 'Cosmic Cross Spread', intro: 'Use the Cosmic Cross spread to reflect on several dimensions of your life.' },
  '/osho': { title: 'Osho Zen Tarot Reading | Crystal Field', description: 'Choose a single-card or three-card Osho Zen Tarot spread to reflect on your present state of mind.', h1: 'Osho Zen Tarot', intro: 'Reflect on the present moment, your inner state, and the choices available to you.' },
  '/numerology': { title: 'Free Numerology Reading | Crystal Field', description: 'Enter your birth date to explore your life path number, strengths, missing numbers, personal-year themes, and crystal associations.', h1: 'Free Numerology Reading', intro: 'Explore your numbers as prompts for reflecting on strengths, life themes, and direction.' },
  '/human-design': { title: 'Free Human Design Chart | Crystal Field', description: humanDesignEnglishDescription, h1: 'Free Human Design Chart', intro: 'Use your Human Design chart as a framework for self-reflection, not a fixed prediction.' },
  '/vedic-astrology': {
    title: vedicLandingContent.en.title,
    description: vedicLandingContent.en.description,
    h1: vedicLandingContent.en.h1,
    intro: vedicLandingContent.en.intro,
  },
  '/ziwei-doushu': { title: 'Zi Wei Dou Shu Birth Chart | Crystal Field', description: 'Explore a Zi Wei Dou Shu chart with natal palaces, decade cycles, and annual themes as prompts for self-reflection.', h1: 'Zi Wei Dou Shu', intro: 'Use a structured chart to reflect on strengths, relationships, and possible next steps.' },
};

const noindexPaths = new Set([
  '/tarot-single', '/lightworker/celtic-cross', '/work-your-light-single',
  '/cosmic-cross', '/osho/single', '/osho/three', '/auth', '/login', '/register', '/checkout/return',
  '/membership', '/admin', '/admin/settings', '/admin/kpi', '/admin/google-forms',
  '/admin/members', '/admin/tarot-subscriptions', '/admin/vedic-reviews',
]);

const SITE_NAME = '晶域心語';
const SITE_URL = 'https://www.crystalfield101.com';

function getCurrentLanguage(pathname: string): 'zh-Hant' | 'en' {
  return pathname.startsWith('/en') ? 'en' : 'zh-Hant';
}

function buildAlternateCanonicals(pathname: string): Record<'zh-Hant' | 'en', string> {
  const routePath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const normalizedBase = routePath.startsWith('/en') ? routePath.replace(/^\/en(?=\/|$)/, '') || '/' : routePath;
  if (normalizedBase === '/maya-calendar/member') return {
    'zh-Hant': `${SITE_URL}/maya-calendar/member`, en: `${SITE_URL}/en/maya-calendar/member`,
  };
  const zh = `${SITE_URL}${normalizedBase === '/' ? '' : normalizedBase}/`;
  const en = `${SITE_URL}/en${normalizedBase === '/' ? '' : normalizedBase}/`;
  return { 'zh-Hant': zh, en };
}

function setHreflang(pathname: string, hasEnglishContent: boolean) {
  const variants = buildAlternateCanonicals(pathname);
  Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')).forEach((link) => link.remove());
  if (!hasEnglishContent) return;
  Object.entries({ ...variants, 'x-default': variants['zh-Hant'] }).forEach(([lang, href]) => {
    const link = document.createElement('link');
    link.rel = 'alternate';
    link.href = href;
    link.hreflang = lang;
    document.head.appendChild(link);
  });
}

function setMeta(name: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function setProperty(property: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('property', property);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function removeProperty(property: string) {
  document.head.querySelector(`meta[property="${property}"]`)?.remove();
}

function setCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}

function setJsonLd(data: unknown) {
  let script = document.head.querySelector<HTMLScriptElement>('script[data-seo-jsonld]');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.seoJsonld = 'true';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function buildStructuredData(pathname: string, seo: SeoConfig, language: 'zh-Hant' | 'en') {
  if (language !== 'en' && pathname === '/chakra-test') return chakraStructuredData();
  if (language !== 'en' && pathname === '/numerology') return numerologyStructuredData();
  if (language !== 'en' && pathname.startsWith('/numerology/')) {
    const slug = pathname.slice('/numerology/'.length) as NumerologySlug;
    if (numerologyArticles[slug]) return numerologyStructuredData(slug);
  }
  if (language !== 'en' && pathname === '/human-design') return humanDesignStructuredData();
  if (language !== 'en' && pathname.startsWith('/human-design/')) {
    const slug = pathname.slice('/human-design/'.length);
    if (hdContent[slug]) return humanDesignStructuredData(slug);
  }
  if (pathname === '/maya-calendar') return mayaSeoStructuredData(language === 'en' ? 'en' : 'zh-TW');
  if (pathname === '/meditation') return [
    { '@context': 'https://schema.org', '@type': 'Course', name: '埃及十神冥想｜10分鐘引導式冥想課程', description: seo.description, provider: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL }, instructor: { '@type': 'Person', name: '韋德老師 黃晨維' }, url: seo.canonical, inLanguage: language, image: `${SITE_URL}/20260315_164545.jpg`, offers: { '@type': 'Offer', price: '980', priceCurrency: 'TWD', url: seo.canonical } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: language === 'en' ? 'Home' : '首頁', item: `${SITE_URL}${language === 'en' ? '/en/' : '/'}` },
      { '@type': 'ListItem', position: 2, name: seo.h1, item: seo.canonical },
    ] },
  ];
  if (pathname === '/egyptian-meditation') return [
    { '@context': 'https://schema.org', '@type': 'Product', name: seo.h1, description: seo.description, url: seo.canonical, brand: { '@type': 'Brand', name: SITE_NAME }, offers: { '@type': 'Offer', price: '1480', priceCurrency: 'TWD', availability: 'https://schema.org/InStock', url: 'https://www.crystalfield101.com/meditation/' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: language === 'en' ? 'Home' : '首頁', item: `${SITE_URL}${language === 'en' ? '/en/' : '/'}` },
      { '@type': 'ListItem', position: 2, name: seo.h1, item: seo.canonical },
    ] },
  ];
  if (pathname === '/course' && language !== 'en') {
    const faq = [
      ['誰適合學 Vibe Coding？', '適合想把專業、創意或工作流程快速做成網站與工具的人，包括中小微企業主、自由工作者、一人公司、行銷與營運人員、講師、內容創作者、學生，以及想提升開發效率的資訊從業人員。'],
      ['學 Vibe Coding 需要懂程式嗎？', '不需要先具備程式背景。課程會從如何清楚描述需求、拆解功能與使用 AI 協作開始；你仍需理解基本邏輯、檢查成果並逐步建立除錯與維護能力。'],
      ['完全沒用過 AI、沒做過線上課，真的跟得上嗎？', '可以。課程以零基礎學習流程設計，從工具操作、需求表達到實際製作逐步練習，並以可完成的小任務累積成果，不要求你一開始就懂專業術語。'],
      ['Vibe Coding 做出來的東西，真的能對外銷售、收款與長期使用嗎？', '可以做出可對外展示與商業化的網站、表單、預約與互動工具；但正式上線仍需檢查權限、資安、金流、資料保存、法規與維運，課程會帶你理解從原型走向穩定服務的關鍵。'],
      ['7 天真的能做出一套可銷售的線上課嗎？結業時會拿到什麼成果？', '7 天的目標是完成一套可銷售的課程雛形與上線基礎，包括課程定位、招生頁、內容架構、報名流程與可展示的網站成果；實際完成度會依你的主題、素材準備與投入時間而不同。'],
      ['除了傳統課程影片，Vibe Coding 還能把專業做成什麼形式？', '你可以把專業做成互動測驗、計算器、預約系統、會員工具、問卷、數位產品、學習地圖、內容資料庫、客戶服務工具或結合 AI 的個人化體驗。'],
      ['學習 Vibe Coding 過程中最容易卡關的地方是什麼？怎麼解決？', '最常見的卡點是需求太模糊、功能一次做太多、錯誤訊息看不懂，以及部署、權限或第三方服務設定。解法是先拆小功能、保留可回復版本、逐步測試，並用清楚的錯誤描述請 AI 協助定位。'],
      ['學完 Vibe Coding 之後，後續維護與擴充會不會很困難？', '只要保留清楚的需求紀錄、檔案結構與版本習慣，後續維護可以持續使用 AI 協助。遇到較大的功能或金流、權限與資安變更時，仍建議分階段測試，必要時請專業開發者檢視。'],
    ].map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    return [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: seo.title, description: seo.description, url: seo.canonical, inLanguage: 'zh-Hant' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    ];
  }
  if (pathname.startsWith('/blog/') && language !== 'en') {
    const article = blogArticles.find((item) => `/blog/${item.slug}` === pathname);
    if (article) return [{ '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.description, url: seo.canonical, inLanguage: 'zh-Hant', articleSection: 'Vibe Coding 實戰部落格', author: { '@type': 'Person', name: '韋德老師' }, publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL } }];
  }
  const isVedicLanding = pathname === '/vedic-astrology';
  const breadcrumb = [
    {
      '@type': 'ListItem',
      position: 1,
      name: isVedicLanding ? language === 'en' ? 'Home' : '首頁' : SITE_NAME,
      item: isVedicLanding
        ? `${SITE_URL}${language === 'en' ? '/en/' : '/'}`
        : `${SITE_URL}/oracle/`,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: isVedicLanding ? language === 'en' ? 'Vedic Astrology' : '印度占星' : seo.h1,
      item: seo.canonical,
    },
  ];
  if (pathname === '/numerology') {
    const faq = [
      ['生命靈數怎麼算？', '將出生年月日的每個數字相加，再持續加總至個位數；本系統會保留 11、22、33 等大師數字。'],
      ['生命靈數可以看什麼？', '可以作為觀察天賦與性格、工作與事業方向、感情互動模式、個人流年、缺失數字與水晶能量的自我探索參考。'],
      ['缺失數字代表不好嗎？', '不代表好壞或缺陷，而是出生日期中較少出現的數字主題，可作為性格、學習方向與自我覺察的參考。'],
      ['生命靈數和個人流年有什麼不同？', '生命靈數以出生日期為基礎，個人流年則用來觀察某一年度的主題與能量側重。'],
      ['出生時間不確定也能計算嗎？', '可以；生命靈數計算使用出生日期，不需要出生時間。'],
      ['生命靈數結果會隨時間改變嗎？', '生命靈數本身不會因為時間改變；個人流年與人生經驗則會隨著年度和處境變化。'],
      ['生命靈數分析可以代替專業醫療或心理諮詢嗎？', '不可以。生命靈數適合自我覺察與方向整理，醫療或心理問題請尋求合格專業人士協助。'],
    ].map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    return [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: seo.title, description: seo.description, url: seo.canonical, inLanguage: 'zh-Hant' },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
      { '@context': 'https://schema.org', '@type': 'Person', name: '韋德老師', description: '水晶療癒老師與身心靈系統設計者，擁有十年以上塔羅、水晶療癒及命理實務經驗。' },
    ];
  }
  if (pathname === '/human-design') {
    const faq = humanDesignFaqs.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    return [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: seo.title, description: seo.description, url: seo.canonical, inLanguage: 'zh-Hant' },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
      { '@context': 'https://schema.org', '@type': 'Person', name: '韋德老師', description: '水晶療癒老師與身心靈系統設計者，擁有十年以上塔羅、水晶療癒及命理實務經驗。' },
    ];
  }
  if (isVedicLanding) {
    const faqItems = language === 'en' ? vedicLandingContent.en.faq : vedicLandingContent.zhHant.faq;
    const faq = faqItems.map(([name, text]) => ({
      '@type': 'Question',
      name,
      acceptedAnswer: { '@type': 'Answer', text },
    }));
    return [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: seo.title, description: seo.description, url: seo.canonical, inLanguage: language },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    ];
  }
  if (seo.articleSection) {
    const vedicSlug = pathname.replace('/vedic-astrology/', '');
    const vedicArticle = vedicArticles[vedicSlug as keyof typeof vedicArticles];
    if (vedicArticle) {
      const faq = vedicArticle.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
      return [
        { '@context': 'https://schema.org', '@type': 'Article', headline: seo.h1, description: seo.description, url: seo.canonical, inLanguage: 'zh-Hant', articleSection: seo.articleSection, datePublished: '2026-09-17', dateModified: '2026-09-17', image: `${SITE_URL}/20260315_164545.jpg`, mainEntityOfPage: { '@type': 'WebPage', '@id': seo.canonical }, author: { '@type': 'Person', '@id': `${SITE_URL}/#author`, name: '韋德老師' }, publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/oracle/` }, { '@type': 'ListItem', position: 2, name: '印度占星', item: `${SITE_URL}/vedic-astrology/` }, { '@type': 'ListItem', position: 3, name: seo.h1, item: seo.canonical }] },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
        { '@context': 'https://schema.org', '@type': 'Person', '@id': `${SITE_URL}/#author`, name: '韋德老師', description: '水晶療癒老師與身心靈系統設計者，持續整合印度占星、生命靈數、人類圖、塔羅與水晶能量，協助使用者進行自我探索。' },
      ];
    }
    const slug = pathname.replace('/human-design/', '');
    const article = humanDesignArticles[slug as keyof typeof humanDesignArticles];
    if (article) {
      const faq = article.faq.map(([name, text]) => ({
        '@type': 'Question',
        name,
        acceptedAnswer: { '@type': 'Answer', text },
      }));
      const author = {
        '@type': 'Person',
        '@id': `${SITE_URL}/#author`,
        name: '韋德老師',
        description: '水晶療癒老師與身心靈系統設計者，整合人類圖、生命靈數、塔羅、印度占星與水晶能量。',
      };
      return [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: seo.h1,
          description: seo.description,
          url: seo.canonical,
          inLanguage: 'zh-Hant',
          articleSection: seo.articleSection,
          datePublished: '2026-09-17',
          dateModified: '2026-09-17',
          image: `${SITE_URL}/20260315_164545.jpg`,
          mainEntityOfPage: { '@type': 'WebPage', '@id': seo.canonical },
          author: { '@id': `${SITE_URL}/#author`, '@type': 'Person', name: '韋德老師' },
          publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
        },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
        { '@context': 'https://schema.org', ...author },
      ];
    }
  }
  if (pathname !== '/oracle') {
    return [
      { '@context': 'https://schema.org', '@type': 'WebPage', name: seo.title, description: seo.description, url: seo.canonical, inLanguage: 'zh-Hant' },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb },
    ];
  }
  const items = Object.entries(PUBLIC_SEO).filter(([path]) => path !== '/oracle' && !path.startsWith('/numerology/')).map(([, item], index) => ({
    '@type': 'ListItem', position: index + 1, name: item.h1, url: item.canonical, item: { '@type': 'Thing', name: item.h1, url: item.canonical },
  }));
  const faq = [
    ['線上塔羅牌占卜準確嗎？', '塔羅與神諭卡適合用來整理當下感受與可能方向，不保證固定結果，也不取代專業判斷。'],
    ['塔羅牌可以問哪些問題？', '可以圍繞感情發展、工作與事業、財運方向、人際關係、目前卡點、前世因果、靈魂使命、內在成長與下一步行動提問。'],
    ['同一個問題可以重複占卜嗎？', '建議先讓自己沉澱並觀察現實變化，再在問題或情境有新發展時重新整理。'],
    ['單張牌和三張牌有什麼不同？', '單張牌聚焦一個當下提醒；三張牌可用來觀察時間變化、不同面向或行動脈絡。'],
    ['凱爾特十字牌陣適合什麼問題？', '適合希望從多個角度深入整理複雜處境、影響因素與行動方向的問題。'],
    ['前世因果解鎖陣是什麼？', '這是七張牌的探索牌陣，用來分層觀察前世今生連結與人生課題，作為自我覺察參考。'],
    ['不知道該選哪一組牌怎麼辦？', '可以先從首頁依照問題主題選擇，也可以瀏覽七組牌卡介紹後憑直覺決定。'],
    ['塔羅占卜結果可以代替專業意見嗎？', '不可以；醫療、心理、法律或投資問題請諮詢合格專業人士。'],
    ['塔羅月費方案如何選擇？', '每個帳號跨所有牌組可免費完整占卜 7 次。NT$600/月包含單張與三張牌陣，NT$1,000/月另含前世因果陣，NT$1,500/月可使用全部牌組與牌陣；會員期間內，方案涵蓋的牌陣可無限次占卜。'],
  ].map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
  return [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: seo.title, description: seo.description, url: seo.canonical, inLanguage: 'zh-Hant' },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumb },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: '七套塔羅與神諭卡', itemListElement: items },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    { '@context': 'https://schema.org', '@type': 'Person', name: '韋德老師', description: '水晶療癒老師、身心靈系統設計者，擁有十年以上塔羅、水晶療癒及命理實務經驗。' },
  ];
}

export default function SeoMetadata() {
  const { pathname, search } = useLocation();
  const language = getCurrentLanguage(pathname);

  useEffect(() => {
    const routePath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const normalizedBase = routePath.startsWith('/en') ? routePath.replace(/^\/en(?=\/|$)/, '') || '/' : routePath;
    const seo = PUBLIC_SEO[normalizedBase] ?? PUBLIC_SEO[routePath];
    const isMayaMember = normalizedBase === '/maya-calendar/member';
    const memberSeo = isMayaMember ? mayaMemberSeo(language === 'en' ? 'en' : 'zh-TW') : null;
    const englishContentExists = isMayaMember || Boolean(ENGLISH_PUBLIC_SEO[normalizedBase]);
    const englishSeo = language === 'en' ? ENGLISH_PUBLIC_SEO[normalizedBase] : undefined;
    const title = memberSeo?.title ?? englishSeo?.title ?? seo?.title ?? (language === 'en' ? 'Crystal Field' : SITE_NAME);
    const description = memberSeo?.description ?? englishSeo?.description ?? seo?.description ?? (language === 'en' ? 'Crystal Field offers tarot, oracle cards, and self-discovery services.' : '晶域心語提供塔羅、神諭卡與自我探索服務。');
    const canonicalVariants = buildAlternateCanonicals(pathname);
    const canonical = canonicalVariants[language];
    const hasVedicResult = routePath === '/vedic-astrology' && Boolean(sessionStorage.getItem('cf_vedic_chart_session'));
    const robots = isMayaMember || noindexPaths.has(routePath) || Boolean(search) || hasVedicResult || (language === 'en' && !englishSeo)
      ? 'noindex, follow'
      : seo || englishContentExists ? 'index, follow' : 'noindex, follow';
    document.title = title;
    setMeta('description', description);
    setMeta('robots', robots);
    setProperty('og:type', seo?.articleSection ? 'article' : 'website');
    setProperty('og:locale', language === 'en' ? 'en_US' : 'zh_TW');
    setProperty('og:site_name', language === 'en' ? 'Crystal Field' : SITE_NAME);
    setProperty('og:title', title);
    const mayaSocial = routePath === '/human-design' && language !== 'en' ? {
      ogDescription: humanDesignHome.description,
      image: `${SITE_URL}/images/human-design-cover.jpg`,
    } : routePath === '/maya-calendar' ? mayaSeoContent(language === 'en' ? 'en' : 'zh-TW') : null;
    setProperty('og:description', mayaSocial?.ogDescription ?? description);
    setProperty('og:url', canonical);
    setProperty('og:image', mayaSocial?.image ?? `${SITE_URL}/20260315_164545.jpg`);
    if (mayaSocial) {
      setProperty('og:image:type', 'image/jpeg');
      setProperty('og:image:width', '1200');
      setProperty('og:image:height', '630');
      setProperty('og:image:alt', routePath === '/human-design' ? '晶域心語人類圖：探索你的類型、內在權威與人生角色' : language === 'en' ? 'Maya Calendar — discover your galactic signature' : '瑪雅曆：解讀你的星系印記，找回自己的生命節奏');
    } else {
      ['og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt'].forEach(removeProperty);
    }
    if (normalizedBase.startsWith('/numerology/') && seo?.articleSection) {
      setProperty('article:section', 'Numerology');
      setProperty('article:modified_time', numerologyArticles[normalizedBase.slice('/numerology/'.length) as NumerologySlug].updated);
      removeProperty('article:author');
      removeProperty('article:published_time');
    } else if (normalizedBase.startsWith('/human-design/') && seo?.articleSection) {
      setProperty('article:section', seo.articleSection);
      removeProperty('article:author');
      removeProperty('article:published_time');
      const updated = language !== 'en' ? hdContent[normalizedBase.slice('/human-design/'.length)]?.updated : undefined;
      if (updated) setProperty('article:modified_time', updated);
      else removeProperty('article:modified_time');
    } else if (seo?.articleSection) {
      setProperty('article:section', seo.articleSection);
      setProperty('article:author', '韋德老師');
      setProperty('article:published_time', '2026-09-17');
      setProperty('article:modified_time', '2026-09-17');
    } else {
      removeProperty('article:section');
      removeProperty('article:author');
      removeProperty('article:published_time');
      removeProperty('article:modified_time');
    }
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', mayaSocial?.ogDescription ?? description);
    setMeta('twitter:image', mayaSocial?.image ?? `${SITE_URL}/20260315_164545.jpg`);
    if (normalizedBase === '/numerology' && language !== 'en') {
      setProperty('og:image:alt', '晶域心語：生命靈數計算與自我探索');
      setMeta('twitter:image:alt', '晶域心語：生命靈數計算與自我探索');
    } else {
      document.querySelector('meta[name="twitter:image:alt"]')?.remove();
    }
    setCanonical(canonical);
    setHreflang(pathname, englishContentExists && !isMayaMember);
    if (seo && !search) setJsonLd(buildStructuredData(normalizedBase, englishSeo ? { ...seo, ...englishSeo, canonical } : seo, language));
    else document.head.querySelector('script[data-seo-jsonld]')?.remove();
  }, [pathname, search, language]);

  return null;
}
