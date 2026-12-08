import app from './index';
import { json, type Env } from './utils';
import { computeEcpayCheckMac } from './ecpay';

const origin = 'https://crystalfield-ziwei-sandbox.wadehuang77.workers.dev';
export default {
  async fetch(req: Request, env: Env & { ASSETS: Fetcher }, ctx: ExecutionContext): Promise<Response> {
    if (env.ENV !== 'dev' || env.ECPAY_ENV !== 'stage' || env.ECPAY_MERCHANT_ID !== '3002607' || env.ALLOWED_ORIGINS !== origin) {
      return new Response('Invalid isolated test configuration', { status: 503 });
    }
    const marker = await env.DB.prepare("SELECT name FROM ziwei_test_environment WHERE name='ziwei-sandbox'").first();
    if (!marker) return new Response('Invalid test database', { status: 503 });
    const path = new URL(req.url).pathname;
    if (path === '/api/health') return json(req, env, { environment: 'ziwei-sandbox', payment: 'stage', frontend: origin, api: origin });
    if (!path.startsWith('/api/')) {
      const asset = await env.ASSETS.fetch(req);
      const response = new Response(asset.body, asset);
      response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      response.headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self' https://payment-stage.ecpay.com.tw; frame-ancestors 'none'");
      return response;
    }
    const allowed = path.startsWith('/api/ziwei/') || path.startsWith('/api/orders/') || [
      '/api/auth/signup', '/api/auth/signin', '/api/auth/signout', '/api/auth/me',
      '/api/checkout/create-order', '/api/checkout/result', '/api/ecpay-webhook',
    ].includes(path);
    if (!allowed) return json(req, env, { error: 'Not available in Ziwei Sandbox' }, { status: 404 });
    if (path === '/api/checkout/create-order' && req.method === 'POST') {
      const body = await req.clone().json<{spread_id?:string}>();
      if (!['ziwei_natal','ziwei_decade','ziwei_annual','ziwei_full'].includes(body.spread_id ?? '')) return json(req, env, { error: 'Ziwei products only' }, { status: 400 });
    }
    if (path === '/api/ecpay-webhook' && req.method === 'POST') {
      const raw = await req.clone().text();
      const fields = Object.fromEntries(new URLSearchParams(raw));
      const valid = Boolean(env.ECPAY_HASH_KEY && env.ECPAY_HASH_IV && fields.CheckMacValue &&
        await computeEcpayCheckMac(fields, env.ECPAY_HASH_KEY!, env.ECPAY_HASH_IV!) === fields.CheckMacValue.toUpperCase());
      if (!valid) return app.fetch(req, env, ctx);
      const id = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO ziwei_test_callbacks(id,trade_no,payload,validated) VALUES(?,?,?,1)').bind(id, fields.MerchantTradeNo, raw).run();
      const delayed = await env.DB.prepare('UPDATE ziwei_test_checkouts SET delay_once=0 WHERE trade_no=? AND delay_once=1 RETURNING order_id').bind(fields.MerchantTradeNo).first();
      const apply = async () => {
        const response = await app.fetch(req, env, ctx);
        await env.DB.prepare('UPDATE ziwei_test_callbacks SET result=?,processed_at=datetime(\'now\') WHERE id=?').bind(await response.clone().text(), id).run();
        return response;
      };
      if (delayed) {
        ctx.waitUntil((async () => { await new Promise(resolve => setTimeout(resolve, 20000)); await apply(); })());
        return new Response('1|OK');
      }
      return apply();
    }
    const response = await app.fetch(req, env, ctx);
    if (path === '/api/checkout/create-order' && response.ok) {
      const result = await response.clone().json<{order_id:string;merchant_trade_no:string}>();
      await env.DB.prepare('INSERT OR IGNORE INTO ziwei_test_checkouts(order_id,trade_no,response_json) VALUES(?,?,?)').bind(result.order_id,result.merchant_trade_no,await response.clone().text()).run();
    }
    return response;
  },
};
