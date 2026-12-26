import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import {
  canonicalUrl,
  createSitemap,
  prerenderRoutes,
  routeOutputPath,
  siteUrl,
} from '../seo/prerender-routes.mjs';

const appDir = dirname(fileURLToPath(import.meta.url));
const distDir = join(appDir, '..', 'dist');
const pageUrl = canonicalUrl;
const routesByPath = new Map(prerenderRoutes.map((route) => [route.path, route]));
const humanDesignFaqs = JSON.parse(await readFile(join(appDir, '..', 'src', 'data', 'human-design', 'faqs.json'), 'utf8'));
const renderYear = new Date().getFullYear();
const vite = await createServer({
  configFile: join(appDir, '..', 'vite.config.ts'),
  root: join(appDir, '..'),
  resolve: {
    alias: [
      {
        find: /^react-router-dom$/,
        replacement: join(appDir, '..', 'node_modules', 'react-router-dom', 'dist', 'index.mjs'),
      },
      {
        find: /^react-router$/,
        replacement: join(appDir, '..', 'node_modules', 'react-router', 'dist', 'development', 'index.mjs'),
      },
    ],
  },
  ssr: {
    noExternal: ['react-router', 'react-router-dom'],
    resolve: { conditions: ['module', 'import'] },
  },
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true },
  appType: 'custom',
});
const [{ StaticRouter }, { appRoutePaths, default: App }] = await Promise.all([
  vite.ssrLoadModule('react-router-dom'),
  vite.ssrLoadModule('/src/App.tsx'),
]);
const { mayaSeoContent, mayaMemberSeo, mayaSeoStructuredData } = await vite.ssrLoadModule('/src/lib/mayaSeo.ts');
const { numerologyHome, numerologyArticles, numerologyStructuredData } = await vite.ssrLoadModule('/src/lib/numerologySeo.ts');
const { humanDesignEnglishDescription, humanDesignHome, humanDesignStructuredData } = await vite.ssrLoadModule('/src/lib/humanDesignSeo.ts');
const { chakraSeo, chakraStructuredData } = await vite.ssrLoadModule('/src/lib/chakraSeo.ts');
const { blogArticles } = await vite.ssrLoadModule('/src/data/blogArticles.ts');
const normalizeRoutePath = (path) => {
  const normalized = `/${path.replace(/^\/+|\/+$/g, '')}`;
  return normalized === '/' ? '/' : `${normalized}/`;
};
const renderApp = (path) => renderToString(createElement(
  StrictMode,
  null,
  createElement(StaticRouter, { location: normalizeRoutePath(path) }, createElement(App, { renderYear })),
));
const renderedRoot = (path) => `<div id="root" data-prerendered="true" data-prerender-year="${renderYear}">${renderApp(path)}</div>`;
const articleData = JSON.parse(await readFile(join(appDir, '..', 'src', 'data', 'human-design', 'articles.json'), 'utf8'));
const vedicArticleData = JSON.parse(await readFile(join(appDir, '..', 'src', 'data', 'vedic-astrology', 'articles.json'), 'utf8'));
const vedicLandingContent = JSON.parse(await readFile(join(appDir, '..', 'src', 'data', 'vedic-astrology', 'landing.json'), 'utf8'));
const generatedPaths = [];
const pages = [
  ['maya-calendar', mayaSeoContent('zh-TW').title, mayaSeoContent('zh-TW').description, mayaSeoContent('zh-TW').h1, mayaSeoContent('zh-TW').intro.join(' ')],
  ['', '晶域心語｜塔羅、生命靈數、人類圖與印度占星', '晶域心語結合塔羅牌占卜、生命靈數、人類圖與印度占星，提供自我探索工具，協助你整理當下課題、個人天賦與人生方向。', '晶域心語', '晶域心語是一個結合塔羅牌占卜、生命靈數、人類圖與印度占星的自我探索平台，協助使用者理解當下課題、個人天賦、能量特質與人生方向。'],
  ['oracle', '免費塔羅牌占卜｜7套塔羅與神諭卡線上抽牌｜晶域心語', '免費體驗7套線上塔羅與神諭卡，包含偉特塔羅、光行者神諭、獨角獸塔羅、龍族塔羅、埃及神諭、光之訊息與奧修禪卡，探索感情、事業、前世因果與靈魂指引。', '免費塔羅牌占卜：7套塔羅與神諭卡線上抽牌', '晶域心語提供七套塔羅與神諭卡線上抽牌入口，依照你的問題選擇牌卡與牌陣，用於自我覺察、整理當下方向與下一步行動。'],
  ['tarot', '偉特塔羅線上占卜｜單張、三張與凱爾特十字｜晶域心語', '線上體驗偉特塔羅牌占卜，可選擇單張、三張、凱爾特十字及前世因果解鎖陣，探索感情、工作、財運與目前行動方向。', '偉特塔羅', '偉特塔羅以清楚的圖像象徵整理現實處境，適合思考感情發展、工作與事業、財運方向和目前的行動選擇。本網站提供單張、三張、凱爾特十字與前世因果解鎖陣。'],
  ['lightworker', '光行者神諭卡占卜｜探索靈魂使命與內在指引｜晶域心語', '透過光行者神諭卡接收靈魂使命與內在成長指引，使用單張牌及十字交叉使命陣，探索天賦、卡點與下一步方向。', '光行者神諭', '光行者神諭適合在尋找靈魂使命、個人天賦或內在成長方向時使用。你可以選擇單張牌，或使用十字交叉使命陣，從當下的卡點與資源整理下一步方向。'],
  ['unicorns', '獨角獸塔羅線上占卜｜感情療癒與溫柔指引｜晶域心語', '線上抽取獨角獸塔羅與神諭卡，透過單張或三張牌探索感情、人際關係、自我價值及過去、現在與未來的能量變化。', '獨角獸塔羅', '獨角獸塔羅以溫柔、鼓勵的語氣陪伴自我探索，適合整理感情、人際關係與自我價值。單張牌可聚焦當下提醒，三張牌則可觀察過去、現在與未來的能量變化。'],
  ['dragons', '龍族塔羅線上占卜｜關係清理、突破與行動力量｜晶域心語', '透過龍族塔羅單張及三張牌陣，探索關係消耗、能量清理、行動勇氣與突破方向，找回屬於自己的力量。', '龍族塔羅', '龍族塔羅適合面對關係消耗、界線整理與行動上的突破。你可以用單張牌確認當下需要看見的力量，也可以用三張牌整理能量清理、阻礙與行動方向。'],
  ['egyptian-gods', '埃及神諭卡占卜｜前世因果與人生課題解析｜晶域心語', '線上體驗埃及神諭卡，透過單張指引及七張前世因果解鎖陣，探索前世今生的連結、人生課題與靈魂成長方向。', '埃及神諭', '埃及神諭卡適合探索前世今生的連結、反覆出現的人生課題與靈魂成長方向。單張指引適合聚焦一個問題，七張前世因果解鎖陣則用來分層整理相關主題。'],
  ['work-your-light', '光之訊息卡占卜｜宇宙十字與靈魂藍圖指引｜晶域心語', '線上抽取Lightworker光之訊息卡，透過單張牌及宇宙十字牌陣，探索靈魂任務、內在潛能、能量狀態與行動指引。', '光之訊息', 'Lightworker 光之訊息卡適合在整理靈魂任務、內在潛能與能量狀態時使用。單張牌提供聚焦的訊息，宇宙十字牌陣則從多個角度整理靈魂藍圖與行動指引。'],
  ['osho', '奧修禪卡線上占卜｜覺察情緒與內在狀態｜晶域心語', '透過奧修禪卡單張與三張牌陣，覺察目前情緒、內在卡點及生命狀態，從當下意識中找到更清楚的行動方向。', '奧修禪卡', '奧修禪卡把注意力帶回當下，適合覺察目前情緒、內在卡點與生命狀態。單張牌用於即時觀察，三張牌可從過去、現在、未來或身心靈角度整理意識。'],
  ['numerology', numerologyHome.title, numerologyHome.description, numerologyHome.h1, numerologyHome.description],
  ['human-design', humanDesignHome.title, humanDesignHome.description, humanDesignHome.h1, humanDesignHome.description],
  ['vedic-astrology', vedicLandingContent.zhHant.title, vedicLandingContent.zhHant.description, vedicLandingContent.zhHant.h1, vedicLandingContent.zhHant.intro],
  ['meditation', '埃及十神冥想｜哈索爾女神冥想免費試聽｜晶域心語', '跟著哈索爾女神走進古埃及神殿，在引導冥想中感受愛與喜悅，把溫柔留給自己。免費完整試聽哈索爾女神篇，並探索晶域心語的埃及十神冥想系列。', '埃及十神冥想', '以古埃及神話為靈感，透過呼吸、聲音與神殿意象，留一段時間回到自己。先從哈索爾女神冥想開始，練習把給別人的溫柔，也留給自己。'],
  ['ai-meditation', '心境訂製所｜專屬冥想文字與療癒語音｜晶域心語', '寫下你此刻的心情，生成專屬冥想文字與療癒語音，讓忙亂的思緒有一個可以停留的地方。', '心境訂製所｜為你當下的心境，手工訂製一篇靜心之作', '心境訂製所把你的情緒、煩惱與當下需要，整理成專屬冥想文字與療癒語音，陪你慢慢回到自己的節奏。'],
  ['ai-meditation/create', '開始心境訂製｜寫下心情生成專屬冥想｜晶域心語', '寫下此刻的心情，選擇冥想方向與時間，生成專屬冥想文字與療癒語音。', '開始寫下此刻心境', '從日常重置、自我重塑或願景顯化開始，讓心境訂製所為你整理一段適合此刻的冥想。'],
  ['meditation/high-priest', '埃及金字塔冥想｜古埃及神廟引導冥想・免費試聽｜晶域心語', '跟著韋德老師的引導，走進古埃及金字塔與神廟的意象，透過呼吸、聲音與想像，留一段時間靜心與自我覺察。提供 2 段免費試聽與 6 段付費冥想。', '埃及金字塔及古埃及神廟冥想', '走進古埃及神聖空間，進行一場跨越時空的靈魂深層淨化。'],
  ['chakra-test', chakraSeo.title, chakraSeo.description, chakraSeo.h1, chakraSeo.intro],
  ['blog', '晶域心語部落格｜自我探索、冥想與內容實作', '閱讀晶域心語關於自我探索、冥想、命理工具與內容實作的文章，從理解當下開始，整理出更清楚的下一步。', '晶域心語部落格', '整理自我探索、冥想、命理工具與內容實作，陪你把問題整理成更清楚的下一步。'],
];
for (const [slug, article] of Object.entries(numerologyArticles)) {
  pages.push([`numerology/${slug}`, article.title, article.description, article.h1, article.intro]);
}
for (const [slug, article] of Object.entries(articleData)) {
  pages.push([
    `human-design/${slug}`,
    article.title,
    article.description,
    article.h1,
    article.intro,
  ]);
}
for (const article of blogArticles) {
  pages.push([`blog/${article.slug}`, article.title, article.description, article.title, article.description]);
}
const additionalBlogSeo = [
  ['free-online-tarot-oracle-guide', '免費線上塔羅占卜準嗎？7 大牌卡解析與提問技巧，找到人生卡點答案', '免費線上塔羅與神諭卡提問技巧，從自我覺察找到人生方向。'],
  ['human-design-beginners-guide', '人類圖是什麼？3 分鐘看懂你的類型、人生角色與決策權威', '初學者人類圖指南：了解類型、內在權威與人生角色。'],
  ['numerology-life-path-numbers', '生命靈數 1～9 號人完整解析：你的天賦優勢、隱藏課題與流年運勢', '生命靈數 1 到 9 號解析，從天賦與課題開始認識自己。'],
  ['seven-chakras-balance-test', '最近總覺得累、情緒卡住？七脈輪失衡自我檢測與對應水晶調整法', '七脈輪自我覺察指南，了解不同脈輪象徵的狀態與練習方向。'],
  ['vedic-astrology-vs-western', '吠陀占星是什麼？和西洋占星差在哪？看懂你靈魂的業力與大運週期', '比較吠陀占星與西洋占星的計算方式與觀察重點。'],
  ['mayan-calendar-kin-guide', '馬雅曆是什麼？算出你的星系印記，活出順流不焦慮的每一天', '了解 13 月亮曆、圖騰與調性，從馬雅印記整理生活節奏。'],
  ['osho-zen-tarot-self-healing', '奧修禪卡適合問什麼？與一般塔羅牌的差別及自我覺察練習', '認識奧修禪卡與塔羅牌差異，透過每日抽牌進行自我覺察。'],
  ['crystal-guided-meditation-beginners', '睡前靜不下來？5 分鐘水晶引導冥想，快速釋放一整天的雜念與負能量', '水晶與引導冥想入門，提供適合初學者的睡前放鬆建議。'],
  ['overcome-low-period-spiritual-tools', '人生陷入低潮怎麼辦？結合心理覺察與靈性工具的 3 個自我整理步驟', '低潮時的自我整理指南，結合身體照顧、牌卡覺察與靈性工具。'],
  ['spiritual-tools-comparison-guide', '想了解自己該從哪裡開始？塔羅、人類圖、生命靈數、馬雅曆 4 大工具挑選指南', '塔羅、人類圖、生命靈數與馬雅曆比較，幫助身心靈新手選擇工具。'],
  ['ai-course-beginner-16800', 'AI 做課入門版 NT$16,800｜學會把身心靈專業做成線上課程', '用 AI 學會身心靈課程的選題、製作與上架方法。'],
  ['ai-course-coaching-39800', 'AI 做課完整陪跑 NT$39,800｜六週陪你完成課程上架', '六週陪跑完成身心靈課程定位、內容、銷售頁與收費上架。'],
  ['ai-course-done-for-you-59800', 'AI 做課一對一代製 NT$59,800 起｜你只要提供專業', '一對一協助身心靈老師完成課程架構、銷售頁與收費上架。'],
];
for (const [slug, title, description] of additionalBlogSeo) pages.push([`blog/${slug}`, title, description, title, description]);
for (const [slug, article] of Object.entries(vedicArticleData)) {
  pages.push([`vedic-astrology/${slug}`, article.title, article.description, article.h1, article.summary]);
}

const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const escapeJson = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
const alternateLinks = (path) => {
  const route = routesByPath.get(path);
  if (route?.alternatePath === undefined) return '';
  const chinesePath = route.language === 'zh-Hant' ? route.path : route.alternatePath;
  const englishPath = route.language === 'en' ? route.path : route.alternatePath;
  return [
    `<link rel="alternate" hreflang="zh-Hant" href="${pageUrl(chinesePath)}" />`,
    `<link rel="alternate" hreflang="en" href="${pageUrl(englishPath)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${pageUrl(chinesePath)}" />`,
  ].join('\n    ');
};
const mainNavigation = (language) => {
  const links = language === 'en'
    ? [
        ['Oracle cards', 'oracle'],
        ['Numerology', 'numerology'],
        ['Human Design', 'human-design'],
        ['Vedic astrology', 'vedic-astrology'],
      ]
    : [
        ['塔羅與神諭卡', 'oracle'],
        ['生命靈數', 'numerology'],
        ['人類圖', 'human-design'],
        ['印度占星', 'vedic-astrology'],
      ];
  return `<nav aria-label="${language === 'en' ? 'Main navigation' : '主要導覽'}"><ul>${links.map(([label, path]) => `<li><a href="${pageUrl(language === 'en' ? `en/${path}` : path)}">${label}</a></li>`).join('')}</ul></nav>`;
};

const template = await readFile(join(distDir, 'index.html'), 'utf8');
const chinesePagesByPath = new Map(pages.map((page) => [page[0], page]));
const chineseRoutes = prerenderRoutes.filter((route) => route.language === 'zh-Hant');
if (chinesePagesByPath.size !== chineseRoutes.length) {
  throw new Error(`Chinese SEO metadata count does not match route manifest.`);
}
for (const route of chineseRoutes) {
  const page = chinesePagesByPath.get(route.path);
  if (!page) throw new Error(`Missing Chinese SEO metadata for route "${route.path}".`);
  const [path, title, description, h1, intro] = page;
  const canonical = pageUrl(path);
  const articleSlug = path.startsWith('human-design/') ? path.slice('human-design/'.length) : '';
  const article = articleData[articleSlug];
  const vedicSlug = path.startsWith('vedic-astrology/') ? path.slice('vedic-astrology/'.length) : '';
  const vedicArticle = vedicArticleData[vedicSlug];
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, inLanguage: 'zh-Hant' },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: path === 'vedic-astrology' ? '首頁' : '晶域心語',
        item: pageUrl(path === 'vedic-astrology' ? '' : 'oracle'),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: path === 'vedic-astrology' ? '印度占星' : h1,
        item: canonical,
      },
    ] },
  ];
  if (path === 'maya-calendar') jsonLd.splice(0, jsonLd.length, ...mayaSeoStructuredData('zh-TW'));
  if (path === 'numerology') {
    const faq = [
      ['生命靈數怎麼算？', '將出生年月日的每個數字相加，再持續加總至個位數；本系統會保留 11、22、33 等大師數字。'],
      ['生命靈數可以看什麼？', '可以作為觀察天賦與性格、工作與事業方向、感情互動模式、個人流年、缺失數字與水晶能量的自我探索參考。'],
      ['缺失數字代表不好嗎？', '不代表好壞或缺陷，而是出生日期中較少出現的數字主題，可作為性格、學習方向與自我覺察的參考。'],
      ['生命靈數和個人流年有什麼不同？', '生命靈數以出生日期為基礎，個人流年則用來觀察某一年度的主題與能量側重。'],
      ['出生時間不確定也能計算嗎？', '可以；生命靈數計算使用出生日期，不需要出生時間。'],
      ['生命靈數結果會隨時間改變嗎？', '生命靈數本身不會因為時間改變；個人流年與人生經驗則會隨著年度和處境變化。'],
      ['生命靈數分析可以代替專業醫療或心理諮詢嗎？', '不可以。生命靈數適合自我覺察與方向整理，醫療或心理問題請尋求合格專業人士協助。'],
    ].map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    jsonLd.push(
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    );
  }
  if (path === 'human-design') {
    const faq = humanDesignFaqs.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    jsonLd.push(
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    );
  }
  if (path === 'vedic-astrology') {
    const faq = vedicLandingContent.zhHant.faq.map(([name, text]) => ({
      '@type': 'Question',
      name,
      acceptedAnswer: { '@type': 'Answer', text },
    }));
    jsonLd.push(
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    );
  }
  if (path === 'meditation') {
    jsonLd.splice(0, jsonLd.length,
      { '@context': 'https://schema.org', '@type': 'Course', name: '埃及十神冥想｜10分鐘引導式冥想課程', description, provider: { '@type': 'Organization', name: '晶域心語', url: siteUrl }, instructor: { '@type': 'Person', name: '韋德老師 黃晨維' }, url: canonical, inLanguage: 'zh-Hant', image: `${siteUrl}/20260315_164545.jpg`, offers: { '@type': 'Offer', price: '980', priceCurrency: 'TWD', url: canonical } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '首頁', item: pageUrl('') }, { '@type': 'ListItem', position: 2, name: h1, item: canonical }] },
    );
  }
  if (path === 'meditation/high-priest') {
    jsonLd.splice(0, jsonLd.length,
      { '@context': 'https://schema.org', '@type': 'Course', name: h1, description, provider: { '@type': 'Organization', name: '晶域心語', url: siteUrl }, instructor: { '@type': 'Person', name: '韋德老師 黃晨維' }, url: canonical, inLanguage: 'zh-Hant', image: `${siteUrl}/20260315_164545.jpg` },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '首頁', item: pageUrl('') }, { '@type': 'ListItem', position: 2, name: '埃及十神冥想', item: pageUrl('meditation') }, { '@type': 'ListItem', position: 3, name: h1, item: canonical }] },
    );
  }
  if (vedicArticle) {
    const faq = vedicArticle.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    jsonLd.push(
      { '@context': 'https://schema.org', '@type': 'Article', headline: h1, description, url: canonical, inLanguage: 'zh-Hant', articleSection: '印度占星知識專區', mainEntityOfPage: { '@type': 'WebPage', '@id': canonical } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '晶域心語', item: pageUrl('oracle') }, { '@type': 'ListItem', position: 2, name: '印度占星', item: pageUrl('vedic-astrology') }, { '@type': 'ListItem', position: 3, name: h1, item: canonical }] },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    );
  }
  if (article) {
    const faq = article.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
    jsonLd.push(
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: h1,
        description,
        url: canonical,
        inLanguage: 'zh-Hant',
        articleSection: article.section,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq },
    );
  }
  const numerologyArticle = path.startsWith('numerology/') ? numerologyArticles[path.slice('numerology/'.length)] : null;
  if (path === 'numerology' || numerologyArticle) {
    jsonLd.splice(0, jsonLd.length, ...numerologyStructuredData(numerologyArticle ? path.slice('numerology/'.length) : undefined));
  }
  if (path === 'human-design' || article) {
    jsonLd.splice(0, jsonLd.length, ...humanDesignStructuredData(article ? articleSlug : undefined));
  }
  if (path === 'chakra-test') jsonLd.splice(0, jsonLd.length, ...chakraStructuredData());
  const ogType = article || vedicArticle || numerologyArticle ? 'article' : 'website';
  const articleTags = article || vedicArticle
    ? `<meta property="article:section" content="${escapeHtml(article?.section || '印度占星知識專區')}" />`
    : '';
  const mayaSocial = path === 'human-design' ? {
    ogDescription: humanDesignHome.description,
    image: `${siteUrl}/images/human-design-cover.jpg`,
  } : path === 'maya-calendar' ? mayaSeoContent('zh-TW') : path === 'en/maya-calendar' ? mayaSeoContent('en') : null;
  const head = `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${canonical}" />
    ${alternateLinks(path)}
    <meta property="og:type" content="${ogType}" />
    <meta property="og:locale" content="zh_TW" />
    <meta property="og:site_name" content="晶域心語" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(mayaSocial?.ogDescription ?? description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${mayaSocial?.image ?? `${siteUrl}/20260315_164545.jpg`}" />
    ${mayaSocial ? `<meta property="og:image:type" content="image/jpeg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="${path === 'human-design' ? '晶域心語人類圖：探索你的類型、內在權威與人生角色' : 'Maya Calendar - Dreamspell galactic signature'}" />` : ''}
    ${articleTags}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(mayaSocial?.ogDescription ?? description)}" />
    <meta name="twitter:image" content="${mayaSocial?.image ?? `${siteUrl}/20260315_164545.jpg`}" />
    ${path === 'numerology' ? '<meta property="og:image:alt" content="晶域心語：生命靈數計算與自我探索" /><meta name="twitter:image:alt" content="晶域心語：生命靈數計算與自我探索" />' : ''}
    <script type="application/ld+json" data-seo-jsonld>${escapeJson(jsonLd)}</script>`;
  const numerologyContent = path === 'numerology'
    ? `<section><h2>什麼是生命靈數？</h2><p>生命靈數是以出生日期中的數字進行整理的自我探索工具，可以從數字象徵觀察個人傾向、天賦與需要練習的方向。它不是對人生的固定預測。</p><h2>如何計算生命靈數？</h2><p>例如生日為 1990 年 12 月 31 日，可將 1+9+9+0+1+2+3+1 相加，得到 26，再將 2+6 相加得到 8。本系統會保留 11、22、33 等大師數字。</p><h2>什麼是缺失數字？</h2><p>缺失數字是出生日期中沒有出現的 1 到 9 數字，可作為性格、學習方向與自我覺察的參考。</p><h2>生命靈數常見問題</h2><details><summary>生命靈數怎麼算？</summary><p>將出生年月日的每個數字相加，再持續加總至個位數；本系統會保留 11、22、33 等大師數字。</p></details><details><summary>生命靈數可以看什麼？</summary><p>可以作為觀察天賦、工作、感情、個人流年、缺失數字與水晶能量的自我探索參考。</p></details><details><summary>生命靈數分析可以代替專業醫療或心理諮詢嗎？</summary><p>不可以；醫療或心理問題請尋求合格專業人士協助。</p></details><p><a href="${siteUrl}/oracle">探索塔羅與神諭卡</a> · <a href="${siteUrl}/human-design">深入探索人類圖</a> · <a href="${siteUrl}/vedic-astrology">查看印度占星分析</a></p></section>`
    : path === 'human-design'
      ? `<section><h2>什麼是人類圖？</h2><p>人類圖是一套用於自我觀察的系統，可以從出生資料產生個人能量圖，探索能量類型、策略、內在權威、人生角色、定義與能量中心。它適合作為自我探索與生活實驗工具，不取代專業諮詢。</p><h2>人類圖的5種能量類型</h2><h3>生產者 Generator</h3><p>觀察生命力與回應，等待身體對人事物的真實回應。</p><h3>顯示生產者 Manifesting Generator</h3><p>觀察多元興趣與快速節奏，先回應再行動並允許修正。</p><h3>投射者 Projector</h3><p>探索洞察與引導，重要方向可等待正確邀請。</p><h3>顯示者 Manifestor</h3><p>觀察啟動力，行動前告知相關的人以減少阻力。</p><h3>反映者 Reflector</h3><p>觀察環境與週期，給重要決定足夠時間。</p><h2>人類圖常見問題</h2><details><summary>人類圖是什麼？</summary><p>人類圖適合作為自我覺察與生活實驗的參考。</p></details><details><summary>人類圖分析可以代替醫療或心理諮詢嗎？</summary><p>不可以；醫療或心理問題請尋求合格專業人士協助。</p></details></section>`
      : '';
  const articleContent = article
    ? `<article><nav aria-label="麵包屑"><a href="${siteUrl}/human-design">人類圖</a> / ${escapeHtml(article.section)}</nav><header><p>${escapeHtml(article.section)}・閱讀指南</p><h1>${escapeHtml(article.h1)}</h1><p>${escapeHtml(article.intro)}</p><p>作者：韋德老師｜供自我覺察與生活實驗參考</p><p>更新日期：2026 年 9 月 17 日</p></header><nav aria-label="文章目錄"><h2>文章目錄</h2><ol>${article.sections.map((section, index) => `<li><a href="#section-${index + 1}">${escapeHtml(section.heading)}</a></li>`).join('')}<li><a href="#article-faq">常見問題</a></li></ol></nav>${article.sections.map((section, index) => `<section id="section-${index + 1}"><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</section>`).join('')}<section id="article-faq"><h2>常見問題</h2>${article.faq.map(([question, answer]) => `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join('')}</section><section><h2>把閱讀變成一次生活實驗</h2><p>了解概念後，輸入自己的出生資料建立人類圖，從類型、內在權威和人生角色開始觀察。請保留判斷空間，讓結果服務於你的生活，而不是限制你的選擇。</p><p><a href="${siteUrl}/human-design">免費計算我的人類圖</a></p></section><aside>人類圖適合作為自我探索與生活實驗的參考，不代表科學、醫療或心理診斷，也不能取代醫療、心理、法律、財務或其他專業意見。請結合自己的真實經驗及現實情況進行判斷。</aside><nav aria-label="延伸閱讀"><h2>延伸閱讀</h2>${article.related.map(([label, href]) => `<a href="${siteUrl}${href}">${escapeHtml(label)}</a> `).join('')}</nav></article>`
    : vedicArticle
      ? `<article><nav aria-label="麵包屑"><a href="${siteUrl}/vedic-astrology">印度占星</a> / ${escapeHtml(vedicArticle.h1)}</nav><header><p>印度占星・閱讀指南</p><h1>${escapeHtml(vedicArticle.h1)}</h1><p>${escapeHtml(vedicArticle.summary)}</p><p>作者：韋德老師｜供自我覺察與生活實驗參考</p><p>發布日期：2026 年 9 月 17 日｜修改日期：2026 年 9 月 17 日</p></header><nav aria-label="文章目錄"><h2>文章目錄</h2><ol>${vedicArticle.sections.map((section, index) => `<li><a href="#section-${index + 1}">${escapeHtml(section.heading)}</a></li>`).join('')}<li><a href="#article-faq">常見問題</a></li></ol></nav>${vedicArticle.sections.map((section, index) => `<section id="section-${index + 1}"><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</section>`).join('')}<section id="article-faq"><h2>常見問題</h2>${vedicArticle.faq.map(([question, answer]) => `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join('')}</section><section><h2>免費查看我的印度占星命盤</h2><p>輸入出生年月日、準確出生時間與地點，查看上升、行星、月宿與大運，探索前世業力、人生使命、感情、事業及未來趨勢。</p><p><a href="${siteUrl}/vedic-astrology">免費查看我的印度占星命盤</a></p></section><section><h2>關於作者</h2><p>韋德老師擁有十年以上塔羅、水晶療癒及命理實務經驗，是水晶療癒老師與身心靈系統設計者，持續整合印度占星、生命靈數、人類圖、塔羅與水晶能量，協助使用者進行自我探索。</p></section><aside>印度占星適合作為自我探索與生命週期整理的參考，不代表科學、醫療或心理診斷，也不能取代醫療、心理、法律、財務或其他專業意見。占星內容不保證特定事件一定發生，請結合真實情況及專業資訊進行判斷。</aside><nav aria-label="延伸閱讀"><h2>延伸閱讀</h2>${vedicArticle.related.map(([label, href]) => `<a href="${siteUrl}${href}">${escapeHtml(label)}</a> `).join('')}</nav></article>`
      : '';
  const truthfulArticleContent = articleContent
    .replace(/<p>(?:作者：|更新日期：|發布日期：)[\s\S]*?<\/p>/g, '')
    .replace(/<section><h2>關於作者<\/h2>[\s\S]*?<\/section>/g, '');
  const vedicContent = `<section><h2>什麼是印度占星？</h2><p>印度占星也常稱為吠陀占星或 Vedic Astrology，透過出生日期、時間與地點建立星盤，作為生命週期整理與自我探索工具，不是科學證實的預測。</p><h2>印度占星和西洋占星有什麼不同？</h2><p>兩者在黃道系統、星座位置與判讀方式上可能不同；印度占星常重視月宿 Nakshatra、羅喉與計都、大運週期，以及 D9、D10 分盤。</p><h2>計算印度占星需要哪些出生資料？</h2><p>需要出生年月日、儘量準確的出生時間，以及出生城市或地點。出生時間可能影響上升、宮位與分盤；不應自行捏造時間。</p><h2>印度占星命盤可以看什麼？</h2><p>可從上升、太陽、月亮、行星、月宿 Nakshatra、羅喉與計都、大運，以及 D1 本命盤、D9 九分盤、D10 十分盤等方向觀察。</p><h2>9 大印度占星深度解析</h2><h3>前世業力與今生課題</h3><p>以前世業力作為象徵語言，整理反覆模式與今生課題，不將前世視為已證實的歷史事實。</p><h3>羅喉／計都靈魂軸線</h3><p>觀察熟悉慣性與成長方向，仍需放回完整星盤理解。</p><h3>愛情、財富與事業方向</h3><p>整理關係、金錢與職涯主題，不保證特定結果。</p><h3>D9、D10 與未來 3～5 年大運時間軸</h3><p>分盤與週期需要可靠出生時間，並結合 D1 本命盤與當下行運觀察。</p><h2>什麼是羅喉與計都？</h2><p>計都可作為熟悉模式與過去慣性的象徵，羅喉可作為今生成長方向的象徵；兩者不能脫離完整星盤判讀。</p><h2>什麼是印度占星大運？</h2><p>大運與次週期用來整理人生階段主題，不代表事件必然發生。</p><h2>什麼是 D9 九分盤與 D10 十分盤？</h2><p>D9 可觀察婚姻與成熟度，D10 可觀察職涯與專業發展，兩者都應與 D1 一起判讀。</p><h2>為什麼選擇晶域心語印度占星？</h2><p>由韋德老師建立，整合印度占星、生命靈數、人類圖、塔羅與水晶能量，以生活化語言整理星盤資訊。</p><h2>印度占星常見問題</h2>${[['印度占星是什麼？','印度占星是以出生資料建立星盤、整理生命週期的文化性占星系統。'],['印度占星和西洋占星有什麼不同？','兩者在黃道系統、星座位置與判讀方式上可能不同。'],['印度占星需要哪些出生資料？','需要出生年月日、儘量準確的出生時間，以及出生城市或地點。'],['不知道準確出生時間可以計算嗎？','可以先整理可確認資料，但結果應保留不確定性，不要自行捏造出生時間。'],['什麼是羅喉與計都？','兩者是星盤中的象徵，需要放在完整星盤中觀察。'],['什麼是印度占星大運？','大運整理不同人生階段的主題，次週期提供更細時間層次。'],['什麼是月宿 Nakshatra？','月宿是觀察月亮位置與生命節奏的參考系統。'],['D9 九分盤可以看什麼？','D9 可觀察婚姻、承諾、價值與生命成熟度。'],['D10 十分盤可以看什麼？','D10 可觀察職涯、社會角色、責任與專業發展。'],['印度占星可以看前世嗎？','前世業力是占星象徵與自我探索語言，不是已證實的歷史事實。'],['印度占星可以預測未來嗎？','可整理週期與可能主題，但不能保證特定事件發生。'],['晶域心語有哪些印度占星內容可以免費查看？','入口會建立星盤並提供免費指引，完整內容依現有解鎖設定顯示。'],['我的出生資料會被公開嗎？','出生資料不會放入公開 SEO 內容或 Sitemap，保存與分享依登入、授權及隱私政策處理。'],['印度占星可以代替醫療、心理、法律或財務建議嗎？','不可以，相關專業問題請尋求合格專業人士協助。']].map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<p><a href="${siteUrl}/numerology">查看生命靈數分析</a> · <a href="${siteUrl}/human-design">免費計算人類圖</a> · <a href="${siteUrl}/oracle">體驗塔羅與神諭卡</a></p></section>`;
  const highPriestContent = path === 'meditation/high-priest'
    ? `<section><h2>認識埃及金字塔與古埃及神廟冥想</h2><p>這系列引導式冥想以古埃及金字塔、神廟殿堂與法老密室為想像場景。跟著韋德老師的聲音放慢呼吸，留意不同場景帶給你的感受。第一次接觸，可以先挑一段免費音頻，感受自己是否喜歡這樣的引導節奏。</p><h2>常見問題</h2><h3>埃及金字塔冥想是什麼？</h3><p>這是一種以古埃及金字塔與神廟為意象的引導式冥想。你可以跟著語音想像場景，留意自己的呼吸與當下感受。</p><h3>冥想初學者可以聽嗎？</h3><p>可以。找一個安靜的地方坐下，把音量調到舒服的程度，跟著語音慢慢練習。需要休息時，可以隨時暫停。</p><h3>可以先免費試聽嗎？</h3><p>可以先聽本頁的兩段免費音頻。六段付費冥想的內容與解鎖方式請見本頁說明。</p><h3>這系列和埃及十神冥想有什麼差別？</h3><p>這系列以金字塔與神廟等空間為引導場景。<a href="${siteUrl}/meditation">埃及十神冥想</a>則從不同神祇的故事與象徵切入。</p><nav aria-label="相關探索"><a href="${siteUrl}/numerology">生命靈數</a> · <a href="${siteUrl}/human-design">人類圖</a> · <a href="${siteUrl}/vedic-astrology">印度占星</a> · <a href="${siteUrl}/maya-calendar">馬雅曆</a></nav></section>`
    : '';
  const meditationContent = path === 'meditation'
    ? `<section><h2>什麼是埃及十神冥想？</h2><p>這是一套以資料庫中現有埃及神祇主題為靈感的引導式冥想，透過聲音、呼吸與象徵意象，陪你安靜觀察內在感受。</p><h2>埃及神祇冥想可以帶來哪些內在探索？</h2><p>每個主題提供不同的象徵入口，適合整理情緒、覺察生活節奏與思考下一步；內容用於自我探索，不宣稱治療效果。</p><h2>免費試聽｜開始你的冥想旅程</h2><p>頁面提供目前已發布的三個免費試聽音頻。無須登入即可開始播放，完整課程依網站現有會員與授權規則提供。</p><h2>認識埃及十神與各自的象徵力量</h2><p>付費套裝區會列出目前資料庫中的十個主題名稱與介紹，讓你先了解課程範圍，再決定是否購買。</p><h2>如何開始引導式冥想？</h2><p>請選擇安靜環境，依自己的節奏聆聽；使用耳機、保持舒適坐姿，並在需要時暫停休息。</p><h2>常見問題 FAQ</h2><details><summary>埃及十神冥想是什麼？</summary><p>它是以埃及神祇象徵為靈感的聲音引導式自我探索課程。</p></details><details><summary>沒有冥想經驗也可以參加嗎？</summary><p>可以，免費試聽適合初學者依自己的步調開始。</p></details><details><summary>埃及十神冥想有免費試聽嗎？</summary><p>目前頁面提供三個已發布的免費試聽音頻。</p></details><details><summary>每次冥想需要準備什麼？</summary><p>準備安靜環境與舒適耳機，依身體狀態安排聆聽時間。</p></details><details><summary>購買後如何收聽完整課程？</summary><p>登入並完成既有付款流程後，依授權狀態在冥想頁面收聽完整十個音頻。</p></details></section>`
    : '';
  const egyptianMeditationContent = path === 'egyptian-meditation'
    ? `<section><h2>古埃及十神冥想是什麼？</h2><p>古埃及十神冥想完整版以古埃及神話與神祇象徵為靈感，透過引導音頻、呼吸與身體覺察，陪你整理當下的情緒、界線、失落與人生下一步。神祇在這裡是自我探索的象徵入口，不需要特定信仰，也不是醫療或心理治療。</p><h2>完整版包含哪些內容？</h2><ul><li>10 個古埃及十神冥想引導音頻：拉、艾西斯、哈索爾、瑪特、塞赫邁特、荷魯斯、托特、阿努比斯、賽特與歐西里斯。</li><li>《古埃及十神：身心靈導航之書》電子書，整理神話、能量狀態、影子面與日常微練習。</li><li>情境選神指南，依照當下狀態找到適合開始的冥想入口。</li></ul><h2>十位神，十個內在探索入口</h2><p>哈索爾陪你重新感受喜悅，艾西斯陪你在失去後重新凝聚；阿努比斯陪你走過未知，賽特提醒你為自己守住界線；奧西里斯象徵在結束後重新開始。拉、荷魯斯、托特、瑪特與塞赫邁特，則分別提供關於等待、方向、表達、平衡與力量的象徵視角。</p><h2>怎麼使用十神冥想？</h2><p>你可以每天聆聽一支音頻、閱讀一章電子書，十天完成一段完整旅程；也可以依照情境選神指南，挑選最接近當下狀態的一位神。請在安靜且安全的環境聆聽，開車、騎車或需要專心時不要使用冥想音頻。</p><h2>常見問題</h2><details><summary>沒有冥想經驗可以使用嗎？</summary><p>可以。每支引導音頻會從呼吸與身體感受開始，請依自己的步調練習。</p></details><details><summary>一定要相信古埃及神明嗎？</summary><p>不需要。你可以把神祇視為神話象徵、內在鏡子或一段安靜的自我覺察時間。</p></details><details><summary>可以重複聆聽嗎？</summary><p>依網站現有會員與授權規則，購買後登入會員即可反覆收聽完整內容。</p></details><details><summary>冥想可以取代醫療或心理協助嗎？</summary><p>不可以。本內容是日常陪伴與自我探索工具；若有持續低落、失眠或其他身心困擾，請尋求合格醫師或心理師協助。</p></details><p><a href="${siteUrl}/meditation">先試聽哈索爾女神冥想</a> · <a href="${siteUrl}/meditation/">回到埃及十神冥想入口</a></p></section>`
    : '';
  const chakraContent = path === 'chakra-test'
    ? `<section><h2>什麼是脈輪測驗？</h2><p>這是一份 7 題生活情境測驗，從安全感、情感、行動、關係、表達、洞察與內在平靜等面向，協助你整理當下最需要關注的能量中心。內容定位為自我覺察，不是醫療、心理診斷，也不保證改變運勢。</p><h2>七大脈輪簡介</h2>${chakraSeo.chakras.map(([name, text]) => `<h3>${name}</h3><p>${text}</p>`).join('')}<h2>測驗流程與結果閱讀</h2><p>依序回答 7 題，每題選擇最接近當下狀態的程度。完成後，系統會顯示目前最需要平衡與次要平衡的脈輪，並提供日常自我照顧方向；登入後可查看完整結果。</p><h2>適合哪些自我探索情境？</h2><p>當你想整理近期的情緒、關係、溝通、專注力或生活節奏時，可以把脈輪測驗當作一個溫和的觀察入口。結果請和實際生活感受一起參考。</p><h2>常見問題</h2>${chakraSeo.faq.map(([question, answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join('')}<p><a href="${siteUrl}/chakra-test/">開始脈輪測驗</a> · <a href="${siteUrl}/numerology/">探索生命靈數</a> · <a href="${siteUrl}/meditation/">體驗冥想</a> · <a href="${siteUrl}/custom-bracelet/">查看客製水晶手鍊</a></p></section>`
    : '';
  const content = path === 'numerology' ? numerologyContent : path === 'human-design' ? `<section><h2>什麼是人類圖？</h2><p>人類圖是一套用於自我觀察的系統，可以從出生資料產生個人能量圖，探索能量類型、策略、內在權威、人生角色、定義與能量中心。它適合作為自我探索與生活實驗工具，不取代專業諮詢。</p><h2>人類圖的5種能量類型</h2><h3>生產者 Generator</h3><p>觀察生命力與回應，等待身體對人事物的真實回應。</p><h3>顯示生產者 Manifesting Generator</h3><p>觀察多元興趣與快速節奏，先回應再行動並允許修正。</p><h3>投射者 Projector</h3><p>探索洞察與引導，重要方向可等待正確邀請。</p><h3>顯示者 Manifestor</h3><p>觀察啟動力，行動前告知相關的人以減少阻力。</p><h3>反映者 Reflector</h3><p>觀察環境與週期，給重要決定足夠時間。</p></section>` : path === 'vedic-astrology' ? vedicContent : path === 'meditation' ? meditationContent : path === 'egyptian-meditation' ? egyptianMeditationContent : path === 'chakra-test' ? chakraContent : highPriestContent || truthfulArticleContent;
  const homeContent = path === ''
    ? '<p>首頁與服務介紹皆可免登入瀏覽；使用會員專屬或需要保存個人結果的功能時，才會請你登入帳戶。</p>'
    : '';
  const body = `<main id="seo-prerendered" lang="zh-Hant">${article || vedicArticle || path === 'chakra-test' ? '' : `<h1>${escapeHtml(h1)}</h1><p>${escapeHtml(intro)}</p>`}${homeContent}${content}${mainNavigation('zh-Hant')}<p><a href="${pageUrl(vedicArticle ? 'vedic-astrology' : 'oracle')}">${vedicArticle ? '回到印度占星首頁' : '回到塔羅與神諭卡首頁'}</a></p></main>`;
  const cleanTemplate = template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*\/>/g, '')
    .replace(/<meta property="og:(title|description)"[^>]*>/g, '');
  const output = cleanTemplate
    .replace('</head>', `${head}\n  </head>`)
    .replace('<div id="root"></div>', renderedRoot(`/${path}`))
    .replace(/href="(https:\/\/www\.crystalfield101\.com\/[^"#?]*[^/"#?])"/g, 'href="$1/"');
  const target = join(distDir, routeOutputPath(path));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, output);
  generatedPaths.push(path);
}

const englishPages = [
  ['maya-calendar', mayaSeoContent('en').title, mayaSeoContent('en').description, mayaSeoContent('en').h1, mayaSeoContent('en').intro.join(' ')],
  ['', 'Crystal Field | Tarot, Numerology, Human Design and Vedic Astrology', 'Explore tarot readings, numerology, Human Design, and Vedic astrology as tools for reflection and self-discovery.', 'Crystal Field', 'Crystal Field is a self-discovery platform that blends tarot readings, numerology, Human Design, and Vedic astrology to help you understand your current life lessons, gifts, energy patterns, and life direction.'],
  ['oracle', 'Free Tarot and Oracle Card Readings | Crystal Field', 'Explore seven tarot and oracle decks, choose a spread, and reflect on your question and possible next steps.', 'Free Tarot and Oracle Card Readings', 'Choose a topic, write down your question, and explore a deck and spread selected for reflection.'],
  ['tarot', 'Online Rider-Waite Tarot Reading | Crystal Field', 'Choose a single card, three-card spread, Celtic Cross, or past-life pattern spread for reflection on relationships, work, and life direction.', 'Rider-Waite Tarot', 'Use Rider-Waite imagery and symbolism to reflect on your circumstances and choices.'],
  ['lightworker', 'Lightworker Oracle Reading | Crystal Field', 'Explore a single-card reading or Celtic Cross spread to reflect on your gifts, purpose, and direction.', 'Lightworker Oracle', 'Choose a spread and use its prompts to reflect on your purpose and next steps.'],
  ['unicorns', 'Unicorn Oracle Reading | Crystal Field', 'Explore a gentle single-card or three-card oracle reading for reflection on relationships, self-worth, and personal growth.', 'Unicorn Oracle', 'Use these cards as gentle prompts for reflecting on relationships, self-worth, and care.'],
  ['dragons', 'Dragon Oracle Reading | Crystal Field', 'Use single-card and three-card spreads to reflect on boundaries, difficult patterns, courage, and possible next steps.', 'Dragon Oracle', 'Reflect on boundaries, recurring patterns, and the next step you can choose.'],
  ['egyptian-gods', 'Egyptian Oracle Reading | Crystal Field', 'Explore an Egyptian oracle card or seven-card spread inspired by ancient symbols and stories.', 'Egyptian Oracle', 'Use stories and symbols as prompts for reflecting on choices and life themes.'],
  ['work-your-light', 'Work Your Light Oracle Reading | Crystal Field', 'Explore a single card or Cosmic Cross spread with prompts for intuition, reflection, and personal growth.', 'Work Your Light', 'Use these cards to reconnect with your experience and consider what may help you move forward.'],
  ['osho', 'Osho Zen Tarot Reading | Crystal Field', 'Choose a single-card or three-card Osho Zen Tarot spread to reflect on your present state of mind.', 'Osho Zen Tarot', 'Reflect on the present moment, your inner state, and the choices available to you.'],
  ['numerology', 'Free Numerology Reading | Crystal Field', 'Enter your birth date to explore your life path number, strengths, missing numbers, personal-year themes, and crystal associations.', 'Free Numerology Reading', 'Explore your numbers as prompts for reflecting on strengths, life themes, and direction.'],
  ['human-design', 'Free Human Design Chart | Crystal Field', humanDesignEnglishDescription, 'Free Human Design Chart', 'Use your Human Design chart as a framework for self-reflection, not a fixed prediction.'],
  ['vedic-astrology', vedicLandingContent.en.title, vedicLandingContent.en.description, vedicLandingContent.en.h1, vedicLandingContent.en.intro],
  ['meditation', 'Egyptian Gods Guided Meditation | Free Preview | Crystalfield101', 'Explore guided meditations inspired by ancient Egyptian deities. Discover symbolic themes of balance, renewal and self-reflection. Listen to free previews.', 'Egyptian Gods Guided Meditation | Explore Ancient Inner Wisdom', 'Explore guided meditations inspired by ancient Egyptian deities through sound, breath and self-reflection.'],
  ['ai-meditation', 'Mood Atelier | Personalized Meditation Text and Healing Audio | Crystal Field', 'Write down how you feel and create personalized meditation text and healing audio for a quieter moment.', 'Mood Atelier | A meditation crafted for how you feel right now', 'Mood Atelier turns your thoughts and emotions into personalized meditation text and healing audio, helping you return to your own rhythm.'],
];

const englishPagesBySlug = new Map(englishPages.map((page) => [page[0], page]));
const englishRoutes = prerenderRoutes.filter((route) => route.language === 'en');
if (englishPagesBySlug.size !== englishRoutes.length) {
  throw new Error(`English SEO metadata count does not match route manifest.`);
}
for (const route of englishRoutes) {
  const path = route.path;
  const slug = path === 'en' ? '' : path.slice('en/'.length);
  const page = englishPagesBySlug.get(slug);
  if (!page) throw new Error(`Missing English SEO metadata for route "${path}".`);
  const [, title, description, h1, intro] = page;
  const canonical = pageUrl(path);
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, inLanguage: 'en' },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: path === 'en/vedic-astrology' ? 'Home' : 'Crystal Field',
        item: pageUrl(path === 'en/vedic-astrology' ? 'en' : 'en/oracle'),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: path === 'en/vedic-astrology' ? 'Vedic Astrology' : h1,
        item: canonical,
      },
    ] },
  ];
  if (path === 'en/maya-calendar') jsonLd.splice(0, jsonLd.length, ...mayaSeoStructuredData('en'));
  if (path === 'en/vedic-astrology') {
    const faq = vedicLandingContent.en.faq.map(([name, text]) => ({
      '@type': 'Question',
      name,
      acceptedAnswer: { '@type': 'Answer', text },
    }));
    jsonLd.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq });
  }
  if (path === 'en/meditation') {
    jsonLd.splice(0, jsonLd.length,
      { '@context': 'https://schema.org', '@type': 'Course', name: h1, description, provider: { '@type': 'Organization', name: 'Crystal Field', url: siteUrl }, url: canonical, inLanguage: 'en', image: `${siteUrl}/20260315_164545.jpg` },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: pageUrl('en') }, { '@type': 'ListItem', position: 2, name: h1, item: canonical }] },
    );
  }
  const mayaSocial = path === 'maya-calendar' ? mayaSeoContent('zh-TW') : path === 'en/maya-calendar' ? mayaSeoContent('en') : null;
  const head = `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${canonical}" />
    ${alternateLinks(path)}
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:site_name" content="Crystal Field" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(mayaSocial?.ogDescription ?? description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${mayaSocial?.image ?? `${siteUrl}/20260315_164545.jpg`}" />
    ${mayaSocial ? `<meta property="og:image:type" content="image/jpeg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="Maya Calendar - Dreamspell galactic signature" />` : ''}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(mayaSocial?.ogDescription ?? description)}" />
    <meta name="twitter:image" content="${mayaSocial?.image ?? `${siteUrl}/20260315_164545.jpg`}" />
    <script type="application/ld+json" data-seo-jsonld>${escapeJson(jsonLd)}</script>`;
  const homeContent = slug === ''
    ? '<p>The homepage and service introductions are open to browse without login. Sign-in is only needed for member features and saving personal results.</p>'
    : '';
  const meditationEnglishContent = slug === 'meditation'
    ? '<section><h2>What is Egyptian Gods Guided Meditation?</h2><p>Explore guided audio inspired by ancient Egyptian symbols as a gentle self-reflection practice.</p><h2>Free preview</h2><p>Three currently published tracks are available as free previews. Full access follows the existing member and purchase rules.</p><h2>How to begin</h2><p>Choose a quiet place, use comfortable headphones, and listen at your own pace.</p><h2>FAQ</h2><details><summary>Can beginners join?</summary><p>Yes. The free previews are suitable for people starting a meditation practice.</p></details></section>'
    : '';
  const body = `<main id="seo-prerendered" lang="en"><h1>${escapeHtml(h1)}</h1><p>${escapeHtml(intro)}</p>${homeContent}${meditationEnglishContent}${mainNavigation('en')}</main>`;
  const cleanTemplate = template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*\/>/g, '')
    .replace(/<meta property="og:(title|description)"[^>]*>/g, '')
    .replace(/<html lang="[^"]*"/, '<html lang="en"');
  const output = cleanTemplate
    .replace('</head>', `${head}\n  </head>`)
    .replace('<div id="root"></div>', renderedRoot(`/${path}`));
  const target = join(distDir, routeOutputPath(path));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, output);
  generatedPaths.push(path);
}

const expectedPaths = prerenderRoutes.map((route) => route.path).sort();
const actualPaths = generatedPaths.sort();
if (new Set(actualPaths).size !== actualPaths.length
    || JSON.stringify(actualPaths) !== JSON.stringify(expectedPaths)) {
  throw new Error(
    `Prerender route manifest mismatch: expected=${JSON.stringify(expectedPaths)}, actual=${JSON.stringify(actualPaths)}`,
  );
}
await writeFile(join(distDir, 'sitemap.xml'), createSitemap(), 'utf8');
const appShell = template.replace(
  '</head>',
  '<meta name="robots" content="noindex, nofollow" />\n  </head>',
);
await writeFile(join(distDir, 'app-shell.html'), appShell, 'utf8');
// Cloudflare Pages _redirects targets the extensionless shell path.
// Keep a matching file so client-side routes such as /login resolve in production.
await writeFile(join(distDir, 'app-shell'), appShell, 'utf8');
for (const route of ['login', 'register']) {
  await mkdir(join(distDir, route), { recursive: true });
  await writeFile(join(distDir, route, 'index.html'), appShell, 'utf8');
}
const mayaMemberShells = new Map();
for (const [locale, route, shell] of [
  ['zh-TW', '/maya-calendar/member', '/maya-member-shell'],
  ['en', '/en/maya-calendar/member', '/maya-member-shell-en'],
]) {
  const meta = mayaMemberSeo(locale);
  const canonical = `${siteUrl}${route}`;
  const head = `
    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}" />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="${locale === 'en' ? 'en_US' : 'zh_TW'}" />
    <meta property="og:site_name" content="${locale === 'en' ? 'Crystal Field' : '晶域心語'}" />
    <meta property="og:title" content="${escapeHtml(meta.title)}" />
    <meta property="og:description" content="${escapeHtml(meta.description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${siteUrl}/20260315_164545.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(meta.title)}" />
    <meta name="twitter:description" content="${escapeHtml(meta.description)}" />
    <meta name="twitter:image" content="${siteUrl}/20260315_164545.jpg" />`;
  const output = template.replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*\/>/g, '')
    .replace(/<meta property="og:(title|description)"[^>]*>/g, '')
    .replace(/<html lang="[^"]*"/, `<html lang="${locale === 'en' ? 'en' : 'zh-Hant'}"`)
    .replace('</head>', `${head}\n</head>`)
    .replace('<div id="root"></div>', renderedRoot(route));
  await writeFile(join(distDir, `${shell.slice(1)}.html`), output, 'utf8');
  mayaMemberShells.set(route, shell);
}
const clientOnlyRoutes = [...new Set(appRoutePaths)]
  .filter((path) => path !== '/' && !prerenderRoutes.some((route) => `/${route.path}` === path))
  .sort();
await writeFile(
  join(distDir, '_redirects'),
  `${clientOnlyRoutes.flatMap((path) => [
    `${path} ${mayaMemberShells.get(path) ?? '/app-shell.html'} 200`,
    `${path}/ ${mayaMemberShells.get(path) ?? '/app-shell.html'} 200`,
  ]).join('\n')}\n`,
  'utf8',
);
const notFoundHead = [
  '<title>找不到這個頁面 | Crystal Field 101</title>',
  '<meta name="robots" content="noindex, nofollow" />',
].join('\n    ');
const notFoundTemplate = template
  .replace(/<title>[\s\S]*?<\/title>/, '')
  .replace(/<meta name="description"[^>]*\/>/g, '')
  .replace(/<meta property="og:(title|description)"[^>]*>/g, '')
  .replace('</head>', `${notFoundHead}\n  </head>`)
  .replace(
    '<div id="root"></div>',
    '<main class="mx-auto w-full max-w-3xl px-6 py-20 text-center text-white"><p class="mb-3 text-sm uppercase tracking-[0.3em] text-white/60">404</p><h1 class="mb-5 text-3xl font-semibold">找不到這個頁面</h1><p class="mb-8 text-white/75">The page you requested could not be found.</p><nav class="flex justify-center gap-6"><a class="underline underline-offset-4" href="/">返回首頁</a><a class="underline underline-offset-4" href="/en/">English home</a></nav></main>',
  )
  .replace(/\s*<script type="module" crossorigin src="[^"]+"><\/script>/, '');
await writeFile(join(distDir, '404.html'), notFoundTemplate, 'utf8');
await vite.close();
