export const chakraSeo = {
  title: '脈輪測驗｜探索七大脈輪能量狀態與平衡方向｜晶域心語',
  description: '透過脈輪測驗，初步了解七大脈輪與情緒、表達、關係及行動狀態的連結。完成測驗後查看個人結果與自我覺察建議，探索適合自己的平衡方向。',
  canonical: 'https://www.crystalfield101.com/chakra-test/',
  h1: '脈輪能量檢測',
  intro: '透過 7 道日常情境覺察，了解目前最需要平衡的脈輪，並取得適合自己的自我照顧方向。',
  chakras: [
    ['海底輪', '安全感、身體根基、作息與現實穩定。'],
    ['臍輪', '情感流動、創造力、親密界線與愉悅感。'],
    ['太陽神經叢', '自信、行動力、決策與自我價值。'],
    ['心輪', '愛與接納、情緒釋放、寬恕與人際連結。'],
    ['喉輪', '真實表達、清晰溝通、需求與界線。'],
    ['眉心輪', '直覺洞察、專注清晰、方向與思緒沉澱。'],
    ['頂輪', '內在平靜、信任、放下執念與宏觀視野。'],
  ],
  faq: [
    ['脈輪測驗是在測什麼？', '這是一份 7 題的生活情境自我覺察測驗，依你的回答整理七大脈輪目前需要關注的方向，不是醫療或心理診斷。'],
    ['測驗結果代表什麼？', '結果呈現最需要平衡與次要平衡的脈輪，作為觀察情緒、表達、關係和行動狀態的參考。'],
    ['測驗需要多久？', '測驗共 7 題，通常幾分鐘內即可完成；請依當下真實感受作答。'],
    ['可以重複測驗嗎？', '可以重新測驗。不同時點的回答可能反映不同生活情境，建議把結果視為當下的覺察提示。'],
    ['如何依測驗結果進行日常自我照顧？', '可從規律作息、呼吸、書寫、溫和運動或清楚表達需求開始；若遇到健康或心理困擾，請尋求合格專業人士協助。'],
  ],
} as const;

export function chakraStructuredData() {
  return [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: chakraSeo.title, description: chakraSeo.description, url: chakraSeo.canonical, inLanguage: 'zh-Hant' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: chakraSeo.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) },
  ];
}
