import { signJwt, verifyJwt } from './auth';
import {
  buildAioCheckOutForm,
  buildEcpayBrowserReturnUrls,
  checkoutItemName,
  checkoutReturnPath,
  makeMerchantTradeNo,
  normalizeCheckoutReturnTo,
  normalizeCheckoutLocale,
  paymentBillingConfigForProduct,
  SPREAD_CATALOG,
} from './ecpay';
import {
  createPendingMembershipSubscription,
  markMembershipFirstPaymentPaid,
  rejectDuplicateActiveMembership,
} from './subscriptions';
import { isMembershipSubscriptionPlan as isTarotSubscriptionPlan } from './tarotCatalog';
import { validateVedicCheckoutContext } from './vedicAstrology';
import { grantZiweiOrder, ziweiPeriodError } from './ziweiPaid';
import { generateReportsForOrder } from './ziweiReports';
import {
  badRequest,
  Env,
  json,
  rateLimit,
  readBody,
  readSession,
  requireAdmin,
  serverError,
  tooManyRequests,
  clientIp,
  unauthorized,
  validEmail,
} from './utils';
import { attributeAffiliateOrder } from './affiliate';

interface OrderPick {
  card_key: string;
  position: number;
  reversed?: boolean;
}

interface CreateOrderBody {
  spread_id: string;
  locale?: unknown;
  return_to?: unknown;
  picks?: OrderPick[];
  guest_email?: string;
  context_id?: string;
  context_token?: string;
  ziwei_snapshot_id?: string;
  ziwei_period_key?: string;
}

const ORDER_TOKEN_SEC = 60 * 60 * 24 * 7;

function sanitizePicks(raw: unknown, expectedCount: number): OrderPick[] | null {
  if (!Array.isArray(raw)) return null;
  if (raw.length !== expectedCount) return null;
  const out: OrderPick[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const r = item as Record<string, unknown>;
    if (typeof r.card_key !== 'string' || r.card_key.length === 0 || r.card_key.length > 100) return null;
    if (typeof r.position !== 'number' || !Number.isFinite(r.position)) return null;
    const pick: OrderPick = { card_key: r.card_key, position: r.position };
    if (typeof r.reversed === 'boolean') pick.reversed = r.reversed;
    out.push(pick);
  }
  return out;
}

export async function createOrder(req: Request, env: Env): Promise<Response> {
  const user = await readSession(req, env);
  const isAdmin = user ? await requireAdmin(req, env, user) : false;

  if (!isAdmin) {
    const rl = await rateLimit(env, 'create-order', clientIp(req), 10, 3600);
    if (!rl.allowed) return tooManyRequests(req, env, '建立訂單過於頻繁,請稍後再試');
  }

  const body = await readBody<CreateOrderBody>(req);
  const locale = normalizeCheckoutLocale(body.locale);
  const returnTo = normalizeCheckoutReturnTo(body.return_to, locale);
  const item = SPREAD_CATALOG[body.spread_id];
  if (!item) return badRequest(req, env, '商品代號錯誤');
  const isZiweiCheckout = item.id.startsWith('ziwei_');
  if (item.enabled === false && !(isZiweiCheckout && env.ZIWEI_TEST_CHECKOUT_ENABLED === '1')) return badRequest(req, env, '此紫微商品尚未開放正式結帳');
  const itemName = checkoutItemName(item, locale);
  const isNumerologyCheckout = item.id.startsWith('numerology_');
  const isHumanDesignCheckout = item.id.startsWith('human_design_');
  if (!user && isHumanDesignCheckout) return unauthorized(req, env, '請先登入再購買人類圖報告');
  const isVedicCheckout = item.id.startsWith('vedic_');
  const isMeditationCheckout = item.id === 'meditation_bundle';
  if (isZiweiCheckout && !user) return unauthorized(req, env, '請先登入再購買紫微報告');
  if (!user && isMeditationCheckout) return unauthorized(req, env, '請先登入再購買冥想套裝');
  if (!user && isVedicCheckout) return unauthorized(req, env, '請先登入再購買印度占星報告');
  const shouldAdminInstantUnlock = isAdmin;

  // 塔羅不再以個別牌陣建立訂單；唯一塔羅商品不綁定抽牌內容。
  const expectedCount = 0;
  const isGuestSpreadCheckout = !user && expectedCount > 0;
  const isGuestNumerologyCheckout = !user && isNumerologyCheckout;
  const isGuestHumanDesignCheckout = !user && isHumanDesignCheckout;
  const isGuestVedicCheckout = !user && isVedicCheckout;
  if (!user && !isGuestSpreadCheckout && !isGuestNumerologyCheckout && !isGuestHumanDesignCheckout && !isGuestVedicCheckout && !isMeditationCheckout) {
    return unauthorized(req, env, '請先登入');
  }
  if (user && isTarotSubscriptionPlan(item.id)) {
    const reason = await rejectDuplicateActiveMembership(env, user.id, item.id);
    if (reason) return badRequest(req, env, reason);
  }

  let guestEmail = typeof body.guest_email === 'string' ? body.guest_email.toLowerCase().trim() : '';
  if (isGuestSpreadCheckout || isGuestNumerologyCheckout || isGuestHumanDesignCheckout || isGuestVedicCheckout) {
    if (!guestEmail) {
      guestEmail = 'guest-order@crystalfield.local';
    } else if (!validEmail(guestEmail)) {
      return badRequest(req, env, 'guest_email invalid');
    }
  }

  if (user) {
    await env.DB.prepare(
      `UPDATE orders SET status = 'cancelled', updated_at = datetime('now')
         WHERE user_id = ? AND status = 'pending' AND item_type NOT IN ('subscription','ziwei')
           AND created_at < datetime('now', '-30 minutes')`
    ).bind(user.id).run().catch(() => {});
  }

  if (!shouldAdminInstantUnlock && (!env.ECPAY_MERCHANT_ID || !env.ECPAY_HASH_KEY || !env.ECPAY_HASH_IV)) {
    return serverError(req, env, new Error('ECPay 未設定'));
  }

  const picks = expectedCount > 0 ? sanitizePicks(body.picks, expectedCount) : null;
  let picksPayload = picks ? JSON.stringify(picks) : null;
  if (isZiweiCheckout) {
    const snapshotId = typeof body.ziwei_snapshot_id === 'string' ? body.ziwei_snapshot_id.trim() : '';
    const periodKey = typeof body.ziwei_period_key === 'string' ? body.ziwei_period_key.trim() : '';
    const snapshot = user && snapshotId ? await env.DB.prepare('SELECT chart_json FROM ziwei_chart_snapshots WHERE id=? AND user_id=?').bind(snapshotId, user.id).first<{ chart_json: string }>() : null;
    if (!snapshot) return badRequest(req, env, "請先保存自己的基本命盤");
    const periodError = ziweiPeriodError(item.id, periodKey, JSON.parse(snapshot.chart_json));
    if (periodError) return badRequest(req, env, periodError);
    const owned = await env.DB.prepare("SELECT id FROM orders WHERE user_id=? AND item_id=? AND picks_payload=? AND status IN ('paid','complimentary') LIMIT 1").bind(user!.id, item.id, JSON.stringify({ snapshot_id: snapshotId, period_key: periodKey })).first();
    if (owned) return badRequest(req, env, "此命盤與期間已解鎖，請返回查看報告或重試，無須再次購買");
    picksPayload = JSON.stringify({ snapshot_id: snapshotId, period_key: periodKey });
    const pending = await env.DB.prepare("SELECT id FROM orders WHERE user_id=? AND item_id=? AND picks_payload=? AND status='pending' LIMIT 1").bind(user!.id, item.id, picksPayload).first();
    if (pending) return badRequest(req, env, "付款確認中，請先確認原訂單狀態；若未完成付款請聯絡客服，避免重複付款");
  }
  if (isVedicCheckout) {
    const chartId = typeof body.context_id === 'string' ? body.context_id.trim() : '';
    const chartToken = typeof body.context_token === 'string' ? body.context_token.trim() : '';
    if (!chartId || !chartToken || !await validateVedicCheckoutContext(env, chartId, chartToken)) {
      return badRequest(req, env, '印度占星星盤授權已失效，請重新計算');
    }
    picksPayload = JSON.stringify({ vedic_chart_id: chartId });
  }

  const pendingMembership = user && isTarotSubscriptionPlan(item.id)
    ? await env.DB.prepare(
      `SELECT s.order_id, s.merchant_trade_no, s.status
       FROM subscriptions s JOIN orders o ON o.id = s.order_id
       WHERE s.user_id = ? AND COALESCE(s.plan_code, s.item_id) = ?
         AND s.status = 'pending' AND o.status = 'pending'
       ORDER BY s.created_at DESC LIMIT 1`,
    ).bind(user.id, item.id).first<{ order_id: string; merchant_trade_no: string; status: string }>() : null;
  // Resume the original recurring agreement, even after leaving checkout.
  // Creating another agreement could result in duplicate recurring charges.
  const recentPending = pendingMembership?.status === 'pending'
    ? { id: pendingMembership.order_id, merchant_trade_no: pendingMembership.merchant_trade_no }
    : user && !isZiweiCheckout
    ? await env.DB.prepare(
      `SELECT id, merchant_trade_no FROM orders
         WHERE user_id = ? AND item_id = ? AND status = 'pending'
           AND created_at >= datetime('now', '-5 minutes')
         ORDER BY created_at DESC LIMIT 1`
    ).bind(user.id, item.id).first<{ id: string; merchant_trade_no: string }>()
    : null;

  let orderId: string;
  let merchantTradeNo: string;

  if (recentPending) {
    orderId = recentPending.id;
    // ECPay rejects a retry that reuses a previously submitted MerchantTradeNo
    // (10300028). Keep the same order/subscription entitlement, but issue a
    // fresh trade number for every new checkout attempt.
    merchantTradeNo = makeMerchantTradeNo();
    await env.DB.prepare(
      `UPDATE orders SET merchant_trade_no = ?, picks_payload = COALESCE(?, picks_payload), updated_at = datetime('now') WHERE id = ? AND status = 'pending'`
    ).bind(merchantTradeNo, picksPayload, orderId).run();
    if (user && isTarotSubscriptionPlan(item.id)) {
      await env.DB.prepare(
        `UPDATE subscriptions SET merchant_trade_no = ?, updated_at = datetime('now') WHERE order_id = ? AND status = 'pending'`
      ).bind(merchantTradeNo, orderId).run();
    }
  } else {
    orderId = isZiweiCheckout
      ? 'zw-' + Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user!.id + '|' + item.id + '|' + picksPayload)))).map(b => b.toString(16).padStart(2, '0')).join('')
      : crypto.randomUUID();
    merchantTradeNo = makeMerchantTradeNo();

    await env.DB.prepare(
      `INSERT ${isZiweiCheckout ? "OR IGNORE " : ""}INTO orders
         (id, merchant_trade_no, user_id, email, item_type, item_id, item_name, amount, status, picks_payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).bind(
      orderId,
      merchantTradeNo,
      user?.id ?? null,
      user?.email ?? guestEmail,
      isTarotSubscriptionPlan(item.id)
        ? 'subscription'
        : (isHumanDesignCheckout ? 'human_design' : (isVedicCheckout ? 'vedic_astrology' : (isZiweiCheckout ? 'ziwei' : 'spread'))),
      item.id,
      item.name,
      item.amount,
      picksPayload,
    ).run();

    if (isZiweiCheckout) {
      const stored = await env.DB.prepare('SELECT merchant_trade_no FROM orders WHERE id=?').bind(orderId).first<{merchant_trade_no:string}>();
      if (stored?.merchant_trade_no !== merchantTradeNo) return badRequest(req, env, '此命盤與期間已有訂單，請查看原訂單狀態，無須再次購買');
    }

    if (user && isTarotSubscriptionPlan(item.id)) {
      await createPendingMembershipSubscription(env, {
        userId: user.id,
        email: user.email,
        orderId,
        merchantTradeNo,
        amount: item.amount,
        planCode: item.id,
      });
    }
  }

  const orderEmail = user?.email ?? guestEmail ?? 'guest-order@crystalfield.local';
  const orderToken = await signJwt(
    { sub: orderId, email: orderEmail },
    env.JWT_SECRET,
    ORDER_TOKEN_SEC,
  );
  await attributeAffiliateOrder(req, env, orderId, user?.id ?? null);

  if (shouldAdminInstantUnlock) {
    if (!user) {
      return unauthorized(req, env, '請先登入');
    }
    const now = new Date().toISOString();
    await env.DB.prepare(
      `UPDATE orders
          SET status = 'paid',
              paid_at = datetime('now'),
              ecpay_payment_type = 'admin',
              updated_at = datetime('now')
        WHERE id = ? AND status = 'pending'`
    ).bind(orderId).run();

    // Grant access immediately (mirrors webhook logic) so admins can test unlock flow
    if (isTarotSubscriptionPlan(item.id)) {
      await markMembershipFirstPaymentPaid(env, {
        id: orderId,
        user_id: user.id,
        merchant_trade_no: merchantTradeNo,
        amount: item.amount,
      }, {
        RtnCode: '1',
        TradeNo: `ADMIN${merchantTradeNo.slice(-14)}`,
        PaymentDate: new Date().toISOString().replace('T', ' ').slice(0, 19),
      }).catch(() => {});
    } else if (item.id.startsWith('numerology_')) {
      await env.DB.prepare(`
        UPDATE profiles
        SET purchased_spreads = (
          SELECT json_group_array(value) FROM (
            SELECT value FROM json_each(COALESCE(NULLIF(purchased_spreads, ''), '[]'))
            UNION SELECT ?
          )
        ), updated_at = ?
        WHERE id = ?
      `).bind(item.id, now, user.id).run().catch(() => {});
    } else if (isZiweiCheckout) {
      await grantZiweiOrder(env, { id: orderId, user_id: user.id, item_id: item.id, picks_payload: picksPayload }).catch(() => {});
      await generateReportsForOrder(env, { id: orderId, user_id: user.id, item_id: item.id }).catch(() => {});
    }

    return json(req, env, {
      order_id: orderId,
      merchant_trade_no: merchantTradeNo,
      item_name: itemName,
      amount: item.amount,
      ecpay: null,
      admin_unlocked: true,
      order_token: orderToken,
    });
  }

  const merchantId = env.ECPAY_MERCHANT_ID;
  const hashKey = env.ECPAY_HASH_KEY;
  const hashIV = env.ECPAY_HASH_IV;
  if (!merchantId || !hashKey || !hashIV) {
    return serverError(req, env, new Error('ECPay 未設定'));
  }

  const apiOrigin = new URL(req.url).origin;
  const frontendOrigin = inferFrontendOrigin(env);
  const billing = paymentBillingConfigForProduct(
    item.id,
    item.amount,
    `${apiOrigin}/api/payments/ecpay/tarot-period-return`,
  );
  const browserReturnUrls = buildEcpayBrowserReturnUrls({
    apiOrigin,
    frontendOrigin,
    locale,
    orderId,
    orderToken,
    // A previous payment return contains an order token. Never nest that token
    // into the next Ziwei checkout's gateway URLs.
    returnTo: isZiweiCheckout ? '/ziwei-doushu' : returnTo,
  });

  const form = await buildAioCheckOutForm({
    merchantId,
    hashKey,
    hashIV,
    merchantTradeNo,
    amount:          item.amount,
    itemName,
    tradeDesc:       locale === 'en' ? `Crystal Field | ${itemName}` : `晶域心語 — ${item.name}`,
    returnURL:       `${apiOrigin}/api/ecpay-webhook`,
    clientBackURL:   browserReturnUrls.clientBackURL,
    orderResultURL:  browserReturnUrls.orderResultURL,
    locale,
    choosePayment:   billing.choosePayment,
    periodAmount:    billing.periodAmount,
    periodType:      billing.periodType,
    frequency:       billing.frequency,
    execTimes:       billing.execTimes,
    periodReturnURL: billing.periodReturnURL,
    customField1:    isTarotSubscriptionPlan(item.id) ? orderId : undefined,
    customField2:    isTarotSubscriptionPlan(item.id) ? (user?.id ?? '') : undefined,
  }, env.ECPAY_ENV);

  return json(req, env, {
    order_id: orderId,
    merchant_trade_no: merchantTradeNo,
    item_name: itemName,
    amount: item.amount,
    ecpay: form,
    order_token: orderToken,
  });
}

function inferFrontendOrigin(env: Env): string {
  const list = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  for (const o of list) if (o !== '*') return o;
  return 'https://crystalfield101.com';
}

export async function checkoutResult(req: Request, env: Env): Promise<Response> {
  const frontendOrigin = inferFrontendOrigin(env);
  const resultRequestUrl = new URL(req.url);
  const locale = normalizeCheckoutLocale(resultRequestUrl.searchParams.get('locale'));
  const returnTo = normalizeCheckoutReturnTo(resultRequestUrl.searchParams.get('return_to'), locale);
  const returnPath = checkoutReturnPath(locale);
  let merchantTradeNo = '';
  try {
    const form = await req.formData();
    merchantTradeNo = String(form.get('MerchantTradeNo') ?? '');
  } catch {}

  if (!merchantTradeNo) {
    const missingTradeUrl = new URL(returnPath, frontendOrigin);
    missingTradeUrl.searchParams.set('return_to', returnTo);
    return Response.redirect(missingTradeUrl.toString(), 302);
  }

  const order = await env.DB.prepare(
    'SELECT id, email FROM orders WHERE merchant_trade_no = ?'
  ).bind(merchantTradeNo).first<{ id: string; email: string }>();

  if (!order) {
    const missingOrderUrl = new URL(returnPath, frontendOrigin);
    missingOrderUrl.searchParams.set('return_to', returnTo);
    return Response.redirect(missingOrderUrl.toString(), 302);
  }
  const orderToken = await signJwt(
    { sub: order.id, email: order.email || 'guest-order@crystalfield.local' },
    env.JWT_SECRET,
    ORDER_TOKEN_SEC,
  );
  const resultUrl = new URL(returnPath, frontendOrigin);
  resultUrl.searchParams.set('order_id', order.id);
  resultUrl.searchParams.set('order_token', orderToken);
  resultUrl.searchParams.set('return_to', returnTo);
  return Response.redirect(resultUrl.toString(), 302);
}

export async function getOrder(req: Request, env: Env, orderId: string): Promise<Response> {
  const user = await readSession(req, env);
  const orderToken = new URL(req.url).searchParams.get('order_token');
  const guestAuthorized = await verifyOrderToken(orderToken, env, orderId);
  if (!user && !guestAuthorized) return unauthorized(req, env, '請先登入');

  const row = await env.DB.prepare(
    `SELECT id, merchant_trade_no, item_type, item_id, item_name, amount, status,
            ecpay_payment_type, picks_payload, created_at, paid_at, user_id
       FROM orders
      WHERE id = ?`
  ).bind(orderId).first<{
    id: string;
    merchant_trade_no: string;
    item_type: string;
    item_id: string;
    item_name: string;
    amount: number;
    status: string;
    ecpay_payment_type: string | null;
    picks_payload: string | null;
    created_at: string;
    paid_at: string | null;
    user_id: string | null;
  }>();

  if (!row) return json(req, env, { error: '找不到訂單' }, { status: 404 });
  if (!guestAuthorized && row.user_id !== user?.id) {
    return json(req, env, { error: '找不到訂單' }, { status: 404 });
  }

  let picks: OrderPick[] | null = null;
  if (row.picks_payload) {
    try {
      const parsed = JSON.parse(row.picks_payload);
      const cleaned = sanitizePicks(parsed, Array.isArray(parsed) ? parsed.length : 0);
      picks = cleaned;
    } catch {}
  }

  const { picks_payload: _omit, user_id: _userId, ...orderForClient } = row;
  return json(req, env, { order: { ...orderForClient, picks } });
}

export async function verifyOrderToken(
  token: string | null,
  env: Env,
  orderId: string,
): Promise<boolean> {
  if (!token) return false;
  const payload = await verifyJwt(token, env.JWT_SECRET);
  return payload?.sub === orderId;
}
