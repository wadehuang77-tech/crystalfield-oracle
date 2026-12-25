export type RelatedService = 'meditation' | 'vedic' | 'meditation_membership';

export interface RelatedServiceRecommendationInput {
  deckId?: string;
  spreadId?: string;
  cards?: Array<{ name?: string; nameChinese?: string; preview?: { keywords?: string[] } }>;
  question?: string;
  resultText?: string;
}

export interface RelatedServiceRecommendation {
  service: RelatedService;
  title: string;
  description: string;
  cta: string;
  href: string;
  reason: string;
}

const includesAny = (text: string, words: string[]) => words.some(word => text.includes(word));

export function getRelatedServiceRecommendation(input: RelatedServiceRecommendationInput): RelatedServiceRecommendation {
  const text = [
    input.question,
    input.resultText,
    ...(input.cards ?? []).flatMap(card => [card.name, card.nameChinese, ...(card.preview?.keywords ?? [])]),
    input.spreadId,
  ].filter(Boolean).join(' ').toLowerCase();

  if (includesAny(text, ['想持續練習', '需要安定陪伴', '每日陪伴', '穩定習慣', '睡前放鬆', '每天留時間給自己'])) {
    return {
      service: 'meditation_membership',
      title: '每天留幾分鐘給自己',
      description: '如果你想每天留一點時間給自己，可以加入冥想會員，持續使用專屬冥想與音頻內容。',
      cta: '進入冥想會員 →',
      href: '/ai-meditation/membership',
      reason: '你目前似乎需要穩定的練習與安定陪伴。',
    };
  }

  if (includesAny(text, ['人生方向', '天賦', '個性', '性格', '關係模式', '事業', '人生選擇', '長期人生主題'])) {
    return {
      service: 'vedic',
      title: '更深入理解你的人生方向',
      description: '如果你想更深入理解自己的天賦、人生方向與行星週期，可以查看完整印度占星分析。',
      cta: '探索我的人生方向 →',
      href: '/vedic-astrology',
      reason: '你目前的問題較接近人生方向、天賦或關係模式的探索。',
    };
  }

  return {
    service: 'meditation',
    title: '為此刻的心情，訂製一段專屬冥想',
    description: '想把現在的情緒整理得更清楚嗎？心境訂製所會依照你此刻的狀態，生成專屬冥想文字與療癒語音。',
    cta: '開始整理此刻心情 →',
    href: '/ai-meditation/create',
    reason: '先從整理當下的情緒與身體感受開始，會是溫和而直接的下一步。',
  };
}
