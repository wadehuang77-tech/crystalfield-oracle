import { trackBeginCheckout, trackUnlockClick } from './ga4';
import type { AnnualTransitState,VedicAnnualConfig, VedicAnnualPreview } from './vedicAnnual';

export const vedicAnnualApi = {
  report: (id:string,language:string,signal?:AbortSignal) => req<import('./vedicAnnual').AnnualReportState>(`/api/vedic-astrology/annual/reports/${encodeURIComponent(id)}`,{query:{language},signal}),
  generate: (id:string,language:string) => req<import('./vedicAnnual').AnnualReportState>(`/api/vedic-astrology/annual/reports/${encodeURIComponent(id)}/generate`,{method:'POST',query:{language},body:{}}),
  checkout: (id:string,language:string) => req<{already_paid?:boolean;order_id?:string;amount?:number;ecpay?:{endpoint:string;fields:Record<string,string>}}>(`/api/vedic-astrology/annual/reports/${encodeURIComponent(id)}/checkout`,{method:'POST',query:{language},body:{}}),
  transits: (id:string,language:string,signal?:AbortSignal) => req<AnnualTransitState>(`/api/vedic-astrology/annual/transits/${encodeURIComponent(id)}`,{query:{language},signal}),
  collectTransits: (id:string,language:string) => req<AnnualTransitState>(`/api/vedic-astrology/annual/transits/${encodeURIComponent(id)}`,{method:'POST',query:{language},body:{}}),
  config: () => req<VedicAnnualConfig>('/api/vedic-astrology/annual/config'),
  charts: (signal?:AbortSignal) => req<{charts:Array<{id:string;birth:{date:string;time:string;location:string;timezone:string};provider:string;createdAt:string}>}>('/api/vedic-astrology/annual/charts',{signal}),
  claim: (chart_id:string,chart_token:string) => req<{chartId:string}>('/api/vedic-astrology/annual/claim-chart',{method:'POST',body:{chart_id,chart_token}}),
  prepare: (chart_id:string,year:number,language:string) => req<VedicAnnualPreview>('/api/vedic-astrology/annual/previews',{method:'POST',query:{language},body:{chart_id,year}}),
  previews: (language:string,signal?:AbortSignal) => req<{previews:VedicAnnualPreview[]}>('/api/vedic-astrology/annual/previews',{query:{language},signal}),
  preview: (id:string,language:string,signal?:AbortSignal) => req<VedicAnnualPreview>(`/api/vedic-astrology/annual/previews/${encodeURIComponent(id)}`,{query:{language},signal}),
};

export const affiliateApi = {
  capture: (code: string) => req(`/api/affiliate/click/${encodeURIComponent(code)}`),
  me: () => req<{ application: any; code: string | null; link: string | null; summary: any; commissions: any[] }>('/api/affiliate/me'),
  apply: (body: { display_name: string; contact_email: string; remittance_data: string; consent: boolean }) => req('/api/affiliate/apply', { method: 'POST', body }),
  admin: () => req<{ applications: any[]; commissions: any[]; settlements: any[] }>('/api/admin/affiliates'),
  review: (id: string, status: string, reason?: string) => req('/api/admin/affiliates/' + encodeURIComponent(id), { method: 'POST', body: { status, reason } }),
  pay: (id: string, body: { amount: number; paid_at: string; method: string; note?: string }) => req('/api/admin/affiliates/settlements/' + encodeURIComponent(id) + '/pay', { method: 'POST', body }),
};
import { getCheckoutLocaleFromPath } from './i18n';
import type { MayaDaily, MayaLocale, MayaProductCode, MayaProfile, MayaReport, MayaReportEntry, MayaFeatures } from './maya';
import type { MayaCheckoutForm } from './mayaCheckout';
import { MAYA_ANNUAL_PRODUCT, type AnnualSnapshot, type AnnualState } from './mayaAnnual';

export const mayaAnnualApi = {
  adminReport: (birth_date:string,start_year:number,locale:MayaLocale) => req<{order_id:string}>('/api/maya/annual/admin-report',{method:'POST',query:{locale},body:{birth_date,start_year}}),
  config: () => req<{enabled:boolean;payment:boolean;adminFree?:boolean}>('/api/maya/annual/config'),
  orders: (locale:MayaLocale,signal?:AbortSignal) => req<{orders:Array<{orderId:string;snapshot:AnnualSnapshot;status:string}>}>('/api/maya/annual/orders',{query:{locale},signal}),
  checkout: (birth_date:string,start_year:number,locale:MayaLocale,idempotency_key:string) => req<MayaCheckoutForm | {order_id:string;already_paid:true}>('/api/maya/checkout',{method:'POST',query:{locale},body:{product_code:MAYA_ANNUAL_PRODUCT.code,birth_date,start_year,locale,idempotency_key}}),
  report: (order:string,locale:MayaLocale,signal?:AbortSignal) => req<AnnualState>(`/api/maya/annual/reports/${encodeURIComponent(order)}`,{query:{locale},signal}),
  step: (order:string,locale:MayaLocale,signal?:AbortSignal) => req<AnnualState>(`/api/maya/annual/reports/${encodeURIComponent(order)}`,{method:'POST',query:{locale},body:{},signal}),
};
import type { VersionedLifeBlueprintReport } from './mayaLifeBlueprintStorage';
import { MAYA_PRO_PRODUCT, type MayaProReport } from './mayaPro';
import { MAYA_RELATIONSHIP_PRODUCT, type RelationshipReport, type RelationshipType } from './mayaRelationship';

export const mayaRelationshipApi = {
  config: (locale: MayaLocale, signal?: AbortSignal) => req<{ product: typeof MAYA_RELATIONSHIP_PRODUCT; payment: boolean; reportAvailable: boolean }>('/api/maya/relationship/config', { query: { locale }, signal }),
  entitlements: (locale: MayaLocale, signal?: AbortSignal) => req<{ entitlements: Array<{ id: string; order_id?: string; product_code: string; source?: string }> }>('/api/maya/relationship/entitlements', { query: { locale }, signal }),
};

export const mayaProApi = {
  config: (signal?: AbortSignal) => req<{ enabled: boolean; mode: 'local_mock_only' | 'production_entitlement'; payment: boolean; liveAi: boolean }>('/api/maya/pro/config', { signal }),
  entitlements: (locale: MayaLocale, signal?: AbortSignal) => req<{ entitlements: Array<{ id: string; order_id?: string; product_code: string; source?: string }> }>('/api/maya/pro/entitlements', { query: { locale }, signal }),
  reports: (locale: MayaLocale, signal?: AbortSignal) => req<{ reports: Array<{ id: string; status: string }> }>('/api/maya/pro/reports', { query: { locale }, signal }),
  report: (id: string, locale: MayaLocale, signal?: AbortSignal) => req<{ id: string; status: string; report: MayaProReport | null }>(`/api/maya/pro/reports/${encodeURIComponent(id)}`, { query: { locale }, signal }),
  createReport: (profile_id: string, entitlement_id: string, locale: MayaLocale) => req<{ id: string; status: string }>('/api/maya/pro/reports', {
    method: 'POST', query: { locale }, body: { product_code: MAYA_PRO_PRODUCT.code, profile_id, entitlement_id, locale },
  }),
};

export interface PremiumReportResult {
  id: string; status: 'processing' | 'completed' | 'blocked'; report: MayaProReport | RelationshipReport | null;
  completedSections: number; totalSections: number; reason: string | null;
}
export const mayaPremiumApi = {
  reports: (kind: 'pro' | 'relationship', locale: MayaLocale, signal?: AbortSignal) =>
    req<{ reports: Array<{ id: string; status: string }> }>(`/api/maya/${kind}/reports`, { query: { locale }, signal }),
  report: (kind: 'pro' | 'relationship', id: string, locale: MayaLocale, signal?: AbortSignal) =>
    req<PremiumReportResult>(`/api/maya/${kind}/reports/${encodeURIComponent(id)}`, { query: { locale }, signal }),
  create: (kind: 'pro' | 'relationship', body: { profile_id: string; entitlement_id: string; locale: MayaLocale;
    product_code: string; relationship_profile_id?: string; relationship_type?: RelationshipType; consent?: boolean }, signal?: AbortSignal) =>
    req<PremiumReportResult>(`/api/maya/${kind}/reports`, { method: 'POST', query: { locale: body.locale }, body, signal }),
  advance: (kind: 'pro' | 'relationship', id: string, locale: MayaLocale, signal?: AbortSignal) =>
    req<PremiumReportResult>(`/api/maya/${kind}/reports/${encodeURIComponent(id)}/advance`, {
      method: 'POST', query: { locale }, body: {}, signal, timeoutMs: 75000,
    }),
};

const BASE = import.meta.env.VITE_API_BASE
  || (import.meta.env.PROD ? 'https://api.crystalfield101.com' : '');
export const API_BASE = BASE;

export const mayaApi = {
  adminReport: (body: { locale: MayaLocale; product_code: MayaProductCode; profile_id: string; relationship_profile_id?: string; idempotency_key: string }) =>
    req<{ id: string; status: string; report: MayaReport | null }>('/api/maya/admin-reports', { method: 'POST', query: { locale: body.locale }, body }),
  adminPreview: (body: { locale: MayaLocale; product_code: MayaProductCode; profile_id: string; relationship_profile_id?: string }) =>
    req<{ mode: 'admin_mock_preview'; persisted: false; report: MayaReport }>('/api/maya/admin-preview', { method: 'POST', query: { locale: body.locale }, body }),
  config: (signal?: AbortSignal) => req<MayaFeatures>('/api/maya/config', { signal }),
  checkoutConfig: (locale: MayaLocale, signal?: AbortSignal) =>
    req<{ enabled: boolean; mode: 'sandbox' | 'production' }>('/api/maya/checkout/config', { query: { locale }, signal }),
  checkout: (product_code: MayaProductCode | typeof MAYA_PRO_PRODUCT.code | typeof MAYA_RELATIONSHIP_PRODUCT.code, locale: MayaLocale, idempotency_key: string) =>
    req<MayaCheckoutForm>('/api/maya/checkout', { method: 'POST', query: { locale }, body: { product_code, locale, idempotency_key } }),
  checkoutStatus: (id: string, locale: MayaLocale, signal?: AbortSignal) =>
    req<{ order_id: string; product_code: MayaProductCode | typeof MAYA_PRO_PRODUCT.code | typeof MAYA_RELATIONSHIP_PRODUCT.code; locale: MayaLocale; status: string; amount: number }>(`/api/maya/checkout/${encodeURIComponent(id)}`, { query: { locale }, signal }),
  calculate: (birth_date: string, locale: MayaLocale, role: 'personal' | 'relationship' = 'personal') =>
    req<{ profile: MayaProfile }>('/api/maya/calculate', { method: 'POST', query: { locale }, body: { birth_date, locale, role } }),
  profiles: (locale: MayaLocale, signal?: AbortSignal) =>
    req<{ profiles: MayaProfile[] }>('/api/maya/profile', { query: { locale }, signal }),
  daily: (locale: MayaLocale, signal?: AbortSignal) =>
    req<{ daily: MayaDaily }>('/api/maya/daily', { query: { locale }, signal }),
  premium: (locale: MayaLocale) => req('/api/maya/daily/premium', { query: { locale } }),
  reports: (locale: MayaLocale, signal?: AbortSignal) =>
    req<{ reports: MayaReportEntry[] }>('/api/maya/reports', { query: { locale }, signal }),
  entitlements: (locale: MayaLocale, signal?: AbortSignal) =>
    req<{ entitlements: Array<{ id: string; order_id?: string; product_code: MayaProductCode; status: string }> }>('/api/maya/entitlements', { query: { locale }, signal }),
  createReport: (body: { locale: MayaLocale; product_code: MayaProductCode; profile_id: string; relationship_profile_id?: string; entitlement_id: string; idempotency_key: string }) =>
    req<{ id: string; status: string; report: MayaReport | null }>('/api/maya/reports', { method: 'POST', query: { locale: body.locale }, body }),
  report: (id: string, locale: MayaLocale, signal?: AbortSignal) =>
    req<{ id: string; status: string; report: VersionedLifeBlueprintReport | null }>(`/api/maya/reports/${encodeURIComponent(id)}`, { query: { locale }, signal }),
  deleteData: (locale: MayaLocale) => req<{ deleted: boolean }>('/api/maya/profile', { method: 'DELETE', query: { locale } }),
};

function activeContentLanguage(): 'zh-Hant' | 'en' {
  return typeof window !== 'undefined' && /^\/en(?:\/|$)/.test(window.location.pathname) ? 'en' : 'zh-Hant';
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

async function req<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, query, timeoutMs, signal } = opts;

  let url = `${BASE}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const controller = timeoutMs || signal ? new AbortController() : null;
  const abort = () => controller?.abort(signal?.reason);
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timeoutId = controller && timeoutMs
    ? window.setTimeout(() => controller.abort(), timeoutMs)
    : 0;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: controller?.signal,
    });
  } catch (err) {
    if (controller?.signal.aborted && !signal?.aborted) {
      throw new Error('請求逾時，請稍後再試');
    }
    throw err;
  } finally {
    if (timeoutId) window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abort);
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message = (typeof data === 'object' && data && 'error' in data)
      ? String((data as { error: unknown }).error)
      : `HTTP ${res.status}`;
    const retryAfter = res.headers.get('Retry-After');
    const displayMessage = res.status === 429 && retryAfter
      ? `${message}（請約 ${Math.ceil(Number(retryAfter) / 60)} 分鐘後再試）`
      : message;
    const err = new Error(displayMessage) as Error & { status: number; body: unknown };
    err.status = res.status;
    err.body = data;
    throw err;
  }

  return data as T;
}

export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
  pictureUrl?: string | null;
  tarotUsageCount?: number;
}

export interface Profile {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  age: number | null;
  gender: string | null;
  occupation: string | null;
  healing_interest: string | null;
  purchased_spreads: string[];
  membership?: MembershipSubscription | null;
  hasActiveTarotSubscription: boolean;
  tarotEntitlement: TarotEntitlement;
  created_at: string;
  updated_at: string;
}

export interface MembershipSubscription {
  id: string;
  item_id: string;
  plan_code: string;
  amount: number;
  currency: string;
  billing_type: 'recurring';
  period_type: string;
  frequency: number;
  exec_times: number;
  status: 'pending' | 'active' | 'cancelling' | 'cancelled' | 'ended' | 'payment_failed';
  is_active: boolean;
  cancel_at_period_end: boolean;
  total_success_times: number;
  total_success_amount: number;
  current_period_started_at: string | null;
  current_period_ends_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  started_at: string | null;
  last_payment_at: string | null;
  next_billing_at: string | null;
  first_paid_at: string | null;
  last_paid_at: string | null;
  cancel_requested_at: string | null;
  cancelled_at: string | null;
  completed_at: string | null;
  ended_at: string | null;
  last_charge_status: string | null;
  last_error_message: string | null;
  card_last4: string | null;
  card_first6: string | null;
  merchant_trade_no: string;
  ecpay_trade_no: string | null;
  latest_payment_status: string | null;
  last_synced_at: string | null;
}

export interface AdminRow {
  id: string;
  email: string;
  created_at: string;
}

export interface GuestEmail {
  id: string;
  email: string;
  source: string;
  created_at: string;
  status?: string;
}

export type TarotEntitlementStatus = 'login_required' | 'free_available' | 'active'
  | 'canceled_active' | 'expired' | 'payment_pending' | 'payment_failed';

export interface TarotEntitlement {
  status: TarotEntitlementStatus;
  has_access: boolean;
  plan_id: string | null;
  plan_tier: number;
  free_readings_used: number;
  free_readings_remaining: number;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  trial_used_at: string | null;
  subscription_started_at: string | null;
  current_period_end: string | null;
  access_until: string | null;
  payment_status: string | null;
  last_payment_at: string | null;
}

export interface AdminTarotPayment {
  id: string;
  billing_cycle: number;
  amount: number;
  status: string;
  paid_at: string | null;
  merchant_trade_no: string | null;
  ecpay_trade_no: string | null;
}

export interface AdminTarotSubscription {
  id: string;
  user_id: string;
  name: string | null;
  email: string | null;
  plan_code: string;
  status: string;
  amount: number;
  free_readings_used: number;
  free_readings_remaining: number;
  started_at: string | null;
  last_payment_at: string | null;
  next_billing_at: string | null;
  current_period_end: string | null;
  cancelled_at: string | null;
  merchant_trade_no: string;
  ecpay_trade_no: string | null;
  payments: AdminTarotPayment[];
  trial_started_at: string | null;
  trial_ends_at: string | null;
  trial_used_at: string | null;
  subscription_started_at: string | null;
  access_until: string | null;
  payment_status: string | null;
  created_at: string;
}

export interface GoogleFormAdmin {
  id: string;
  name: string;
  url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  display_name?: string | null;
  picture_url?: string | null;
  tarot_usage_count?: number;
  deleted_at: string | null;
}

export interface ButtonLinkSetting {
  button_key: string;
  label: string;
  google_form_id: string | null;
  selected_form: {
    id: string;
    name: string | null;
    url: string | null;
    is_active: boolean;
    deleted_at: string | null;
  } | null;
  warning: string | null;
  updated_at: string | null;
}

export interface PublicButtonLink {
  button_key: string;
  available: boolean;
  form: {
    id: string;
    name: string | null;
    url: string | null;
  } | null;
  label: string | null;
}

export const authApi = {
  signUp: (body: {
    name: string;
    email: string;
    phone: string;
    password: string;
    age?: number;
    gender?: string;
    occupation?: string;
    healing_interest?: string;
  }) => req<{ user: SessionUser }>('/api/auth/signup', { method: 'POST', body }),

  signIn: (email: string, password: string) =>
    req<{ user: SessionUser }>('/api/auth/signin', { method: 'POST', body: { email, password } }),

  googleConfig: () =>
    req<{ client_id: string | null; csrf_token: string }>('/api/auth/google/config'),
  facebookConfig: () => req<{enabled:boolean;app_id:string|null;version:string|null;csrf_token:string|null}>('/api/auth/facebook/config'),
  signInWithFacebook: (access_token:string,csrf_token:string) => req<{authenticated:true;user:SessionUser}>('/api/auth/facebook',{method:'POST',body:{access_token,csrf_token}}),

  signInWithGoogle: (credential: string, csrf_token: string) =>
    req<{ authenticated: true; user: SessionUser }>('/api/auth/google', {
      method: 'POST',
      body: { credential, csrf_token },
    }),

  signOut: () => req<{ ok: true }>('/api/auth/signout', { method: 'POST' }),

  me: () => req<{ authenticated: boolean; user: SessionUser | null }>('/api/auth/me', { timeoutMs: 10_000 }),

  requestPasswordReset: (email: string) =>
    req<{ ok: true }>('/api/auth/request-password-reset', {
      method: 'POST',
      body: { email },
    }),

  verifyResetCode: (email: string, code: string) =>
    req<{ reset_token: string }>('/api/auth/verify-reset-code', {
      method: 'POST',
      body: { email, code },
    }),

  resetPassword: (reset_token: string, password: string) =>
    req<{ ok: true }>('/api/auth/reset-password', {
      method: 'POST',
      body: { reset_token, password },
    }),
};

export const profileApi = {
  me: () => req<{ profile: Profile | null }>('/api/profile/me'),
};

export const membershipApi = {
  me: () => req<{ membership: MembershipSubscription | null }>('/api/membership/me'),
  refresh: () => req<{ membership: MembershipSubscription | null }>('/api/membership/refresh', { method: 'POST' }),
  cancel: () => req<{ membership: MembershipSubscription | null }>('/api/membership/cancel', { method: 'POST' }),
};

export interface EcpayForm {
  endpoint: string;
  fields: Record<string, string>;
}

export interface GuestOrderAccess {
  guest_email?: string;
  order_token?: string;
  context_id?: string;
  context_token?: string;
}

export interface OrderPick {
  card_key: string;
  position: number;
  reversed?: boolean;
}

export interface Order {
  id: string;
  merchant_trade_no: string;
  item_type: string;
  item_id: string;
  item_name: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  ecpay_payment_type: string | null;
  created_at: string;
  paid_at: string | null;
  picks: OrderPick[] | null;
}

export const checkoutApi = {
  createOrder: async (spread_id: string, picks?: OrderPick[], guest?: GuestOrderAccess, ziwei?: { ziwei_snapshot_id: string; ziwei_period_key: string }, returnTo?: string) => {
    trackUnlockClick(spread_id);
    const result = await req<{ order_id: string; merchant_trade_no: string; item_name: string; amount: number; ecpay: EcpayForm | null; admin_unlocked?: boolean; order_token?: string | null }>(
      '/api/checkout/create-order',
      {
        method: 'POST',
        body: {
          spread_id,
          picks,
          ...guest,
          ...ziwei,
          locale: getCheckoutLocaleFromPath(window.location.pathname),
          return_to: returnTo ?? `${window.location.pathname}${window.location.search}${window.location.hash}`,
        },
      },
    );
    if (!result.admin_unlocked) {
      trackBeginCheckout(spread_id, result.merchant_trade_no, result.amount, result.item_name);
    }
    return result;
  },

  getOrder: (orderId: string, orderToken?: string | null) =>
    req<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}`, {
      query: orderToken ? { order_token: orderToken } : {},
    }),

  catalog: () =>
    req<{ catalog: Record<string, { id: string; name: string; amount: number }> }>(
      '/api/checkout/catalog',
    ),
};

export interface BundleCredits {
  three_card: number;
  ten_card:   number;
  pastlife:   number;
}

export const bundleApi = {
  getCredits: () =>
    req<{ credits: BundleCredits | null }>('/api/bundle-credits'),

  consume: (category: 'three_card' | 'ten_card' | 'pastlife') =>
    req<{ ok: boolean; remaining: number; error?: string }>(
      '/api/bundle-credits/consume',
      { method: 'POST', body: { category } },
    ),

  unlockSpread: (
    spread_id: string,
    picks: OrderPick[],
    reading_id: string,
  ) => req<{
    spread_id: string;
    cards: UnlockedCard[];
    category: 'three_card' | 'ten_card' | 'pastlife';
    remaining: number;
    already_consumed: boolean;
  }>('/api/cards/bundle-unlock-spread', {
    method: 'POST',
    body: { spread_id, picks, reading_id },
  }),
};

export const tarotEntitlementApi = {
  me: () => req<{ entitlement: TarotEntitlement }>('/api/tarot/entitlement'),
  startTrial: () => req<{ entitlement: TarotEntitlement; trial_created: boolean }>(
    '/api/tarot/trial/start', { method: 'POST' },
  ),
};

export const chakraEnergyApi = {
  draw: (reading_id: string) => req<{ reading_id: string; reading_access: 'partial' | 'full'; free_readings_remaining: number; entitlement_status: string }>('/api/cards/free-unlock-energy-scan', { method: 'POST', body: { reading_id } }),
};

export interface VedicChartData {
  presentation?: {
    ascendantLongitude: number;
    moonNakshatra: { name: string | null; pada: number | null };
    planets: VedicPosition[];
    houses: Record<string, { sign: string; lord: string }>;
    d9: { ascendant: string; positions: VedicPosition[] } | null;
    d10: { ascendant: string; positions: VedicPosition[] } | null;
    dasha: { mahaDasha: string; antarDasha: string | null };
  };
  ayanamsa: 'LAHIRI';
  lagna: string;
  sunSign: string;
  moonSign: string;
  moonNakshatra: string;
  planets: Record<string, string>;
  mahaDasha: string;
  antarDasha: string | null;
  dashaTimeline: Array<{
    lord: string;
    start: string;
    end: string;
    subPeriods: Array<{ lord: string; start: string; end: string }>;
  }>;
  housePlacements: Record<string, number>;
  houseLords: Record<string, string>;
  karmaAspects: Array<{
    source: 'Rahu' | 'Ketu';
    target: string;
    relationship: 'conjunction' | 'opposition';
  }>;
  timezone: string;
  timezoneOffset: string;
}

export interface VedicFreeResults {
  archetype: { title: string; body: string };
  talents: { title: string; items: string[]; body: string };
  currentCycle: { title: string; body: string };
  challenge: { title: string; body: string };
  nextYear: { title: string; body: string; lockedPrompts: string[] };
}

export interface VedicReport {
  formatVersion?: number;
  title: string;
  introduction: string;
  consultationQuestion?: string;
  sections: Array<{
    heading: string;
    consultation: string;
    evidence: Array<{ factor: string; value: string; relevance: string }>;
    timeline?: Array<{
      id: string;
      mahaDasha: string;
      antarDasha: string;
      startDate: string;
      endDate: string;
      displayLabel: string;
      analysisStartDate?: string;
      analysisEndDate?: string;
      interpretation: {
        consultation: string;
        evidence: Array<{ factor: string; value: string; relevance: string }>;
      };
    }>;
  }>;
  closing: string;
}

export interface VedicReportGenerationStatus {
  section: number;
  heading: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  error?: string;
}

export interface VedicReportResponse {
  progressive?: VedicReportProgress;
  scope: string;
  report?: VedicReport;
  cached: boolean;
  transientFallback?: boolean;
  retryable?: boolean;
  generation?: VedicReportGenerationStatus[];
}

export interface VedicPosition {
  name: string;
  sign: string;
  longitude: number;
  signDegree: number;
  house?: number;
  nakshatra?: { name: string; pada?: number };
  retrograde?: boolean;
}

export interface VedicReportProgress {
  title?: string;
  introduction?: string;
  closing?: string;
  legacy?: boolean;
  reportId?: string;
  chartId?: string;
  language: 'zh-Hant' | 'en';
  reportStatus: 'pending' | 'generating' | 'completed' | 'partial_failed' | 'failed';
  totalSections: number;
  completedSections: number;
  needsStart?: boolean;
  safeErrorCode?: string;
  sections: Array<{
    key: string;
    title: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    content?: VedicReport['sections'][number];
    generatedAt?: string;
    safeErrorCode?: string;
    retryable: boolean;
    attempts?: number;
    latencyMs?: number;
  }>;
}

export interface VedicReview {
  id: string;
  rating: number;
  accuracyRating: string;
  mostResonantSections: string[];
  reviewContent: string;
  allowPublic: boolean;
  displayName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  user?: string;
}

export interface VedicReviewStats {
  total: number;
  averageRating: number;
  fiveStarPercent: number;
  highAccuracyPercent: number;
  resonance: Array<{ section: string; count: number }>;
}

export interface VedicChartResponse {
  chart_id: string;
  chart_token: string;
  chart: VedicChartData;
  free_results: VedicFreeResults | null;
  expires_at: string;
  calculation: { provider: 'prokerala'; ayanamsa: 'Lahiri' };
}

export const vedicAstrologyApi = {
  getBasicReading: (body: { chart_id: string; order_id?: string; chart_token?: string; reading_kind?: 'paid' }) =>
    req<{ chart_id: string; results: VedicFreeResults }>('/api/vedic-astrology/basic-reading', {
      method: 'POST', body: { ...body, language: activeContentLanguage() },
    }),
  getReportProgress: (id: string, language: 'zh-Hant' | 'en', signal?: AbortSignal) =>
    req<VedicReportProgress>(`/api/vedic-astrology/reports/${encodeURIComponent(id)}/status`, { query: { language }, signal }),
  findReportProgress: (orderId: string, language: 'zh-Hant' | 'en', signal?: AbortSignal) =>
    req<VedicReportProgress>('/api/vedic-astrology/reports/status', { query: { order_id: orderId, language }, signal }),
  retrySection: (id: string, section: number, language: 'zh-Hant' | 'en') =>
    req<VedicReportProgress>(`/api/vedic-astrology/reports/${encodeURIComponent(id)}/sections/${section}/retry`, {
      method: 'POST', body: { language },
    }),
  createChart: (body: { birth_date: string; birth_time: string; birth_place: string; consent: boolean }) =>
    req<VedicChartResponse>('/api/vedic-astrology/charts', {
      method: 'POST', body: { ...body, language: activeContentLanguage() }, timeoutMs: 75000,
    }),

  getPaidReport: (body: { chart_id?: string; chart_token?: string; order_id: string; order_token: string }, signal?: AbortSignal) =>
    req<VedicReportResponse>('/api/vedic-astrology/reports', {
      method: 'POST', body: { ...body, language: activeContentLanguage() }, timeoutMs: 300000, signal,
    }),
  getReview: (body: { order_id: string; order_token: string }) =>
    req<{ review: VedicReview | null }>('/api/vedic-astrology/reviews/current', { method: 'POST', body }),
  saveReview: (body: { order_id: string; order_token: string; rating: number; accuracy_rating: string; most_resonant_sections: string[]; review_content: string; allow_public: boolean }) =>
    req<{ review: VedicReview }>('/api/vedic-astrology/reviews', { method: 'POST', body }),
  publicReviews: () => req<{ reviews: VedicReview[] }>('/api/vedic-astrology/reviews/public'),
};

export type ReviewSource = 'tarot' | 'numerology' | 'human-design' | 'maya' | 'vedic';
export interface PublicReview { id: string; source: ReviewSource; referenceId: string; rating: number; reviewContent: string; allowPublic: boolean; displayName: string; status: 'pending' | 'approved' | 'rejected'; createdAt: string; updatedAt: string; }
export const publicReviewsApi = {
  list: (source: ReviewSource) => req<{ reviews: PublicReview[] }>(`/api/reviews/public/${source}`),
  submit: (body: { source: ReviewSource; reference_id: string; rating: number; review_content: string; allow_public: boolean }) => req<{ review: PublicReview | null }>('/api/reviews', { method: 'POST', body }),
};
export const adminReviewsApi = {
  list: () => req<{ reviews: PublicReview[] }>('/api/admin/reviews'),
  update: (id: string, status: 'approved' | 'rejected' | 'pending') => req<{ ok: true }>(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
};

export const publicApi = {
  saveEmail: (email: string, source: string) =>
    req<{ success: boolean; message?: string }>('/api/save-email', {
      method: 'POST',
      body: { email, source },
    }),

  track: (event_type: 'page_view' | 'email_submit' | 'pay_success' | 'ebook_download_epub' | 'ebook_download_pdf', meta: Record<string, unknown> = {}) =>
    req<{ ok: true }>('/api/track', { method: 'POST', body: { event_type, meta } }).catch(() => {
    }),

  conversionEvent: (event_type: string, event_data: Record<string, unknown> = {}, email?: string | null) =>
    req<{ ok: true }>('/api/conversion-events', {
      method: 'POST',
      body: { event_type, event_data, email: email ?? null },
    }).catch(() => {}),

  buttonLink: (buttonKey: string) =>
    req<PublicButtonLink>(`/api/button-links/${encodeURIComponent(buttonKey)}`),
};

export interface PublicShareCard {
  name: string;
  position?: string;
}

export interface CreateShareResultInput {
  deck_id: string;
  deck_name: string;
  spread_name: string;
  cards: PublicShareCard[];
  summary: string;
  image_base64: string;
}

export const shareApi = {
  create: (body: CreateShareResultInput) =>
    req<{ id: string; url: string; expires_at: string }>('/api/share-results', {
      method: 'POST',
      body,
      timeoutMs: 30000,
    }),

  cardImageUrl: (deckId: string, cardKey: string) =>
    `${BASE}/api/share-card-image?deck_id=${encodeURIComponent(deckId)}&card_key=${encodeURIComponent(cardKey)}`,
};

export interface NumerologyShareProof {
  order_id: string;
  order_token: string;
}

export type NumerologyShareGroup = 'profile' | 'missing' | 'grid' | 'oracle' | 'forecast' | 'bracelet' | 'summary';

export interface NumerologyShareAccess {
  groups: NumerologyShareGroup[];
  plan_names: string[];
  plan_for: Partial<Record<NumerologyShareGroup, string>>;
  issued_capabilities: string[];
}

export interface CreateNumerologyShareInput {
  section_key: string;
  numerology_number: number;
  section_name: string;
  share_scope: 'single_section' | 'report_summary';
  summary: string;
  guidance: string;
  highlights?: string[];
  image_base64: string;
  proofs: NumerologyShareProof[];
  capabilities: string[];
}

export const numerologyShareApi = {
  access: (body: { proofs: NumerologyShareProof[]; capabilities: string[] }) =>
    req<NumerologyShareAccess>('/api/numerology-share-access', { method: 'POST', body }),
  create: (body: CreateNumerologyShareInput) =>
    req<{ id: string; url: string; revoke_token: string; expires_at: string; issued_capabilities: string[] }>(
      '/api/numerology-share-results',
      { method: 'POST', body, timeoutMs: 30000 },
    ),
  revoke: (id: string, revokeToken: string) =>
    req<{ ok: true }>(`/api/numerology-share-results/${encodeURIComponent(id)}`, {
      method: 'DELETE', body: { revoke_token: revokeToken },
    }),
};

export interface HumanDesignChartInput {
  birth_date: string;
  birth_time: string;
  birth_city: string;
  hd_type: string;
  hd_profile: string;
  hd_authority: string;
  chart_data: unknown;
  user_name?: string;
  user_email?: string;
  language?: 'zh-Hant' | 'en';
}

export interface HumanDesignFullReportSection {
  id: string;
  title: string;
  icon: string;
  body: string;
}

export const humanDesignApi = {
  saveChart: (body: HumanDesignChartInput) =>
    req<{ chart_id: string; session_id: string }>('/api/human-design/charts', {
      method: 'POST',
      body: { ...body, language: body.language ?? activeContentLanguage() },
      timeoutMs: 20000,
    }),

  updateAnswers: (chart_id: string, chat_answers: number[]) =>
    req<{ ok: true }>(`/api/human-design/charts/${encodeURIComponent(chart_id)}/answers`, {
      method: 'POST',
      body: { chat_answers },
    }),

  getFullReport: (
    chart_id: string,
    auth: { proofs: HumanDesignShareProof[]; capabilities: string[] },
    language: 'zh-Hant' | 'en' = activeContentLanguage(),
  ) =>
    req<{ report_version: string; sections: HumanDesignFullReportSection[]; cached: boolean }>(
      `/api/human-design/charts/${encodeURIComponent(chart_id)}/full-report`,
      { method: 'POST', body: { ...auth, language }, timeoutMs: 90000 },
    ),
};

export interface ReadingPick {
  position: number;
  position_label: string;
  card_key: string;
  card_name: string;
  card_name_secondary: string | null;
  reversed?: boolean;
  gated: unknown | null;
}

export interface ReadingRow {
  id: string;
  reading_type: string;
  unlocked_at: string;
  picks: ReadingPick[];
  raw_card_data: unknown;
}

export interface AdminOrder {
  id: string;
  merchant_trade_no: string;
  user_id: string | null;
  email: string;
  item_type: string;
  item_id: string;
  item_name: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'revoked';
  ecpay_trade_no: string | null;
  ecpay_payment_type: string | null;
  created_at: string;
  paid_at: string | null;
}

export type AdminMemberSort = 'last_login_at' | 'created_at' | 'tarot_usage_count';
export type AdminMemberOrder = 'asc' | 'desc';

export interface AdminMember {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  pictureUrl: string | null;
  emailVerified: boolean;
  googleBound: boolean;
  googleSubMasked: string | null;
  tarotUsageCount: number;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  loginProvider: 'Google';
}

export interface AdminMembersResponse {
  members: AdminMember[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminMemberStats {
  totalMembers: number;
  newToday: number;
  newLast7Days: number;
  activeLast30Days: number;
  tarotUsage: {
    zero: number;
    one: number;
    twoOrMore: number;
  };
}

export const adminApi = {
  check:  () => req<{ isAdmin: boolean }>('/api/admin/check'),
  users:  () => req<{ users: Profile[] }>('/api/admin/users'),
  members: (query: {
    page?: number;
    limit?: number;
    search?: string;
    sort?: AdminMemberSort;
    order?: AdminMemberOrder;
  } = {}) => req<AdminMembersResponse>('/api/admin/members', { query }),
  member: (id: string) =>
    req<{ member: AdminMember }>(`/api/admin/members/${encodeURIComponent(id)}`),
  memberStats: () => req<AdminMemberStats>('/api/admin/members/stats'),
  tarotSubscriptions: () => req<{
    subscriptions: AdminTarotSubscription[];
    summary: { subscriptions: number; active: number; paid_transactions: number; revenue: number };
  }>('/api/admin/tarot-subscriptions'),
  vedicReviews: (page = 1, status = '') => req<{ reviews: VedicReview[]; pagination: { page: number; total: number; totalPages: number } }>('/api/admin/vedic-reviews', { query: { page, status } }),
  vedicReviewStats: () => req<VedicReviewStats>('/api/admin/vedic-reviews/stats'),
  updateVedicReview: (id: string, status: 'pending' | 'approved' | 'rejected') => req<{ ok: true }>(`/api/admin/vedic-reviews/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } }),
  deleteVedicReview: (id: string) => req<{ ok: true }>(`/api/admin/vedic-reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  guests: () => req<{ guests: GuestEmail[] }>('/api/admin/guest-emails'),
  admins: () => req<{ admins: AdminRow[] }>('/api/admin/admins'),
  addAdmin:    (email: string) => req<{ ok: true }>('/api/admin/admins', { method: 'POST', body: { email } }),
  removeAdmin: (id: string)    => req<{ ok: true }>(`/api/admin/admins/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  metricsDaily: (days: number) => req<MetricsResponse>('/api/metrics/daily', { query: { days } }),
  orders: (status?: string) =>
    req<{ orders: AdminOrder[]; summary: { paid_count: number; revenue: number } }>(
      '/api/admin/orders',
      { query: status ? { status } : {} },
    ),
  deleteOrder: (id: string) =>
    req<{ ok: true }>(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  bulkDeleteOrders: (ids: string[]) =>
    req<{ ok: true; deleted: number; failed: number }>(`/api/admin/orders/bulk-delete`, {
      method: 'POST',
      body: { ids },
    }),
  orderReading: (id: string) =>
    req<{
      order: {
        id: string;
        merchant_trade_no: string;
        user_id: string | null;
        email: string;
        item_id: string;
        item_name: string;
        status: string;
        paid_at: string | null;
        created_at: string;
      };
      accessGranted: boolean;
      readings: {
        advanced: ReadingRow[];
        single: ReadingRow[];
      };
    }>(`/api/admin/orders/${encodeURIComponent(id)}/reading`),

  repairOrderAccess: (id: string) =>
    req<{ ok: true; alreadyGranted: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}/repair-access`, {
      method: 'POST',
    }),
  googleForms: () =>
    req<{ forms: GoogleFormAdmin[] }>('/api/admin/google-forms'),
  createGoogleForm: (body: { name: string; url: string; is_active: boolean }) =>
    req<{ form: GoogleFormAdmin }>('/api/admin/google-forms', { method: 'POST', body }),
  updateGoogleForm: (id: string, body: { name: string; url: string; is_active: boolean }) =>
    req<{ form: GoogleFormAdmin }>(`/api/admin/google-forms/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body,
    }),
  deleteGoogleForm: (id: string) =>
    req<{ ok: true; affected_buttons: Array<{ button_key: string; label: string }> }>(
      `/api/admin/google-forms/${encodeURIComponent(id)}`,
      { method: 'DELETE', body: { confirm: true } },
    ),
  buttonLinkSettings: () =>
    req<{ settings: ButtonLinkSetting[] }>('/api/admin/button-link-settings'),
  updateButtonLinkSetting: (buttonKey: string, googleFormId: string) =>
    req<{ ok: true; setting: { button_key: string; google_form_id: string } }>(
      `/api/admin/button-link-settings/${encodeURIComponent(buttonKey)}`,
      { method: 'PUT', body: { google_form_id: googleFormId } },
    ),
  codexCourseConfig: () => req<{ videoUrl: string }>('/api/admin/codex-course-config'),
  updateCodexCourseConfig: (videoUrl: string) => req<{ videoUrl: string }>('/api/admin/codex-course-config', { method: 'PUT', body: { video_url: videoUrl } }),
  blogPosts: () => req<{ posts: AdminBlogPost[] }>('/api/admin/blog'),
  createBlogPost: (body: BlogPostInput) => req<{ post: AdminBlogPost }>('/api/admin/blog', { method: 'POST', body }),
  updateBlogPost: (id: string, body: BlogPostInput) => req<{ post: AdminBlogPost }>(`/api/admin/blog/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  deleteBlogPost: (id: string) => req<{ ok: true }>(`/api/admin/blog/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export interface BlogPostInput { title: string; slug?: string; description: string; content: string; category: string; coverImageUrl: string; youtubeUrl: string; seoTitle: string; seoDescription: string; status: 'draft' | 'published' }
export interface AdminBlogPost extends BlogPostInput { id: string; slug: string; publishedAt: string | null; createdAt: string; updatedAt: string }
export const blogApi = {
  list: (page = 1, category = '') => req<{ posts: AdminBlogPost[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>('/api/blog', { query: { page, category } }),
  get: (slug: string) => req<{ post: AdminBlogPost }>(`/api/blog/${encodeURIComponent(slug)}`),
};

export const codexCourseApi = { config: () => req<{ videoUrl: string }>('/api/codex-course-config') };

export interface HumanDesignShareProof {
  order_id: string;
  order_token: string;
}

export type HumanDesignShareGroup = 'identity' | 'core' | 'full' | 'summary';

export interface HumanDesignShareAccess {
  groups: HumanDesignShareGroup[];
  plan_names: string[];
  plan_for: Partial<Record<HumanDesignShareGroup, string>>;
  issued_capabilities: string[];
}

export const humanDesignShareApi = {
  access: (body: { chart_id: string; proofs: HumanDesignShareProof[]; capabilities: string[] }) =>
    req<HumanDesignShareAccess>('/api/human-design-share-access', { method: 'POST', body: { ...body, language: activeContentLanguage() } }),
  create: (body: {
    chart_id: string;
    section_key: string;
    image_base64: string;
    proofs: HumanDesignShareProof[];
    capabilities: string[];
  }) => req<{ id: string; url: string; revoke_token: string; expires_at: string; issued_capabilities: string[] }>(
    '/api/human-design-share-results', { method: 'POST', body: { ...body, language: activeContentLanguage() }, timeoutMs: 30000 },
  ),
  revoke: (id: string, revokeToken: string) =>
    req<{ ok: true }>(`/api/human-design-share-results/${encodeURIComponent(id)}`, {
      method: 'DELETE', body: { revoke_token: revokeToken },
    }),
};

export type DeckId =
  | 'tarot' | 'osho' | 'lightworker' | 'unicorns'
  | 'egyptian_gods' | 'work_your_light' | 'dragons';

export interface DeckSummary {
  id: DeckId;
  name: string;
  card_count: number;
}

export interface CardPreview {
  id: string;
  deck_id: DeckId;
  card_key: string;
  position: number;
  name: string;
  name_secondary: string | null;
  image: string | null;
  content_locale?: 'zh-Hant' | 'en';
  translation_available?: boolean;
  preview: Record<string, unknown>;
  preview_excerpt?: string;
  upright_excerpt?: string;
  reversed_excerpt?: string;
}

export interface UnlockedCard extends CardPreview {
  gated: Record<string, unknown>;
  reversed?: boolean;
}

export const cardsApi = {
  decks: () => req<{ decks: DeckSummary[] }>(`/api/decks?language=${activeContentLanguage()}`),

  deckPreview: (deckId: DeckId) =>
    req<{ deck_id: DeckId; cards: CardPreview[] }>(`/api/decks/${encodeURIComponent(deckId)}/preview?language=${activeContentLanguage()}`),

  freeUnlockSingle: (
    spread_id: string,
    card_key: string,
    reversed: boolean,
    reading_id: string,
    language = activeContentLanguage(),
  ) =>
    req<{ card: UnlockedCard; free_readings_remaining: number | null; entitlement_status: TarotEntitlementStatus }>('/api/cards/free-unlock-single', {
      method: 'POST',
      body: { spread_id, card_key, reversed, reading_id, language },
    }),

  freeUnlockSpread: (
    spread_id: string,
    picks: Array<{ card_key: string; position: number; reversed?: boolean }>,
    reading_id: string,
    email?: string,
    language = activeContentLanguage(),
  ) =>
    req<{ spread_id: string; cards: UnlockedCard[]; free_readings_remaining: number; entitlement_status: TarotEntitlementStatus }>('/api/cards/free-unlock-spread', {
      method: 'POST',
      body: { spread_id, picks, reading_id, email, language },
    }),

  unlockSingle: (spread_id: string, card_key: string, email: string, reversed = false) =>
    req<{ card: UnlockedCard }>('/api/cards/single-unlock', {
      method: 'POST',
      body: { spread_id, card_key, email, reversed, language: activeContentLanguage() },
    }),

  unlockSpread: (
    spread_id: string,
    picks: Array<{ card_key: string; position: number; reversed?: boolean }>,
    order_id: string,
    order_token?: string | null,
    language = activeContentLanguage(),
  ) =>
    req<{ spread_id: string; cards: UnlockedCard[] }>('/api/cards/spread-unlock', {
      method: 'POST',
      body: { spread_id, picks, order_id, order_token: order_token ?? undefined, language },
    }),
};

export interface DailyRow {
  date: string;
  page_view: number;
  email_submit: number;
  ebook_download_epub: number;
  ebook_download_pdf: number;
  pay_success: number;
  revenue: number;
  email_conversion_rate: number;
  pay_conversion_rate: number;
  payments: PaymentDetail[];
}
export interface PaymentDetail {
  paid_at: string;
  email: string;
  item_id: string;
  item_name: string;
  deck_name: string;
  spread_name: string;
  amount: number;
}
export interface MetricsResponse {
  today: DailyRow;
  totals: DailyRow;
  daily: DailyRow[];
  visitor_emails: string[];
}

export type ZiweiReportSummary = { id: string; snapshot_id: string; report_type: string; period_key: string; status: string; error_code?: string | null; updated_at: string };
export const ziweiApi = {
  snapshots: () => req<{ snapshots: Array<{ id: string; input_json: string; chart_json: string; rules_version: string; created_at: string }> }>('/api/ziwei/snapshots'),
  saveSnapshot: (body: { input: unknown; chart: unknown; rules_version: string }) => req<{ id: string }>('/api/ziwei/snapshots', { method: 'POST', body }),
  reports: () => req<{ reports: ZiweiReportSummary[]; notices: Array<{id:string;message:string}> }>('/api/ziwei/reports'),
  report: (id: string) => req<{ report: ZiweiReportSummary & { report: unknown } }>(`/api/ziwei/reports/${encodeURIComponent(id)}`),
  retry: (id: string) => req<{ id: string; status: string }>(`/api/ziwei/reports/${encodeURIComponent(id)}/retry`, { method: 'POST' }),
  createReport: (body: { entitlement_id: string; report_type: string; period_key: string }) => req<{ id: string; status: string }>('/api/ziwei/reports', { method: 'POST', body }),
  checkoutPreview: (body: { product_code: string; snapshot_id: string; period_key: string }) => req<{ product: { code: string; name: string; amount: number; currency: string }; snapshot_id: string; period_key: string | null; authorization_scope: string; can_checkout: boolean; reason: string | null }>('/api/ziwei/checkout-preview', { method: 'POST', body }),
};
