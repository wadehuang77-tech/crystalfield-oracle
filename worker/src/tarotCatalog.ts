export const TAROT_SUBSCRIPTION = {
  id: 'tarot_monthly_600',
  name: '塔羅全館月費會員',
  amount: 600,
  billingType: 'recurring',
  periodType: 'M',
  frequency: 1,
} as const;

export const TAROT_SUBSCRIPTION_PLANS = {
  tarot_three_monthly_600: {
    id: 'tarot_three_monthly_600',
    name: '塔羅三張牌陣月費會員',
    amount: 600,
    tier: 1,
  },
  tarot_pastlife_monthly_1000: {
    id: 'tarot_pastlife_monthly_1000',
    name: '塔羅前世因果月費會員',
    amount: 1000,
    tier: 2,
  },
  tarot_all_monthly_1500: {
    id: 'tarot_all_monthly_1500',
    name: '塔羅全牌陣月費會員',
    amount: 1500,
    tier: 3,
  },
} as const;

export type TarotSubscriptionPlanId = keyof typeof TAROT_SUBSCRIPTION_PLANS | typeof TAROT_SUBSCRIPTION.id;
export const TAROT_SUBSCRIPTION_PLAN_IDS = [TAROT_SUBSCRIPTION.id, ...Object.keys(TAROT_SUBSCRIPTION_PLANS)] as const;

// 冥想會員沿用主站 subscriptions／綠界定期定額資料流。
export const MEDITATION_SUBSCRIPTION_PLANS = {
  meditation_general_299: { id: 'meditation_general_299', name: '心境訂製所｜一般會員', amount: 299, tier: 'general' },
  meditation_premium_599: { id: 'meditation_premium_599', name: '心境訂製所｜高級會員', amount: 599, tier: 'premium' },
  meditation_vip_799: { id: 'meditation_vip_799', name: '心境訂製所｜VIP 會員', amount: 799, tier: 'vip' },
} as const;

export function meditationSubscriptionPlan(id: string) {
  return MEDITATION_SUBSCRIPTION_PLANS[id as keyof typeof MEDITATION_SUBSCRIPTION_PLANS];
}

export function isMembershipSubscriptionPlan(id: string): boolean {
  return isTarotSubscriptionPlan(id) || !!meditationSubscriptionPlan(id);
}

export function tarotSubscriptionPlan(id: string) {
  if (id === TAROT_SUBSCRIPTION.id) return { ...TAROT_SUBSCRIPTION, tier: 3 as const };
  return TAROT_SUBSCRIPTION_PLANS[id as keyof typeof TAROT_SUBSCRIPTION_PLANS];
}

export function isTarotSubscriptionPlan(id: string): boolean {
  return id === TAROT_SUBSCRIPTION.id || id in TAROT_SUBSCRIPTION_PLANS;
}

export function tarotTierForSpread(spreadId: string): number {
  const spread = TAROT_SPREADS[spreadId];
  if (!spread) return Number.POSITIVE_INFINITY;
  if (spread.card_count === 1 || spread.card_count === 3) return 1;
  if (spread.id === 'tarot_pastlife' || spread.id === 'egyptian_pastlife') return 2;
  return 3;
}

export interface TarotSpreadDef {
  id: string;
  name: string;
  deck_id: string;
  card_count: number;
  free?: boolean;
}

export const TAROT_DECK_CATALOG = [
  {
    id: 'tarot',
    name: '偉特塔羅',
    spreads: [
      { id: 'tarot_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'tarot_three', name: '三張牌陣', card_count: 3 },
      { id: 'tarot_celtic', name: '凱爾特十字陣', card_count: 10 },
      { id: 'tarot_pastlife', name: '前世因果解鎖陣', card_count: 7 },
    ],
  },
  {
    id: 'osho',
    name: '奧修禪卡',
    spreads: [
      { id: 'osho_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'osho_three', name: '三張牌陣', card_count: 3 },
    ],
  },
  {
    id: 'lightworker',
    name: '光行者神諭',
    spreads: [
      { id: 'lightworker_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'celtic_cross', name: '十字交叉使命陣', card_count: 10 },
    ],
  },
  {
    id: 'unicorns',
    name: '獨角獸塔羅',
    spreads: [
      { id: 'unicorns_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'unicorns_three', name: '三張牌陣', card_count: 3 },
    ],
  },
  {
    id: 'egyptian_gods',
    name: '埃及神諭',
    spreads: [
      { id: 'egyptian_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'egyptian_pastlife', name: '前世因果解鎖陣', card_count: 7 },
    ],
  },
  {
    id: 'work_your_light',
    name: 'Lightworker 光之訊息',
    spreads: [
      { id: 'work_your_light_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'cosmic_cross', name: '宇宙十字牌陣', card_count: 11 },
    ],
  },
  {
    id: 'dragons',
    name: '龍族塔羅',
    spreads: [
      { id: 'dragons_single', name: '單張牌陣', card_count: 1, free: true },
      { id: 'dragons_three', name: '三張牌陣', card_count: 3 },
    ],
  },
] as const;

export const TAROT_SPREADS: Record<string, TarotSpreadDef> = Object.fromEntries(
  TAROT_DECK_CATALOG.flatMap((deck) => deck.spreads.map((spread) => [
    spread.id,
    { ...spread, deck_id: deck.id },
  ])),
);
