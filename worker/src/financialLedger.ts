import type { Env } from './utils';
export type LedgerEvent = 'payment_succeeded' | 'payment_failed' | 'payment_cancelled' | 'refund' | 'reversal';
export async function recordPaymentEvent(env: Env, orderId: string, eventType: LedgerEvent, amount: number, idempotencyKey: string, providerReference?: string | null, payload?: unknown): Promise<void> {
  await env.DB.prepare(`INSERT OR IGNORE INTO payment_ledger (id,order_id,event_type,amount,provider_reference,idempotency_key,payload_json) VALUES (?,?,?,?,?,?,?)`)
    .bind(crypto.randomUUID(), orderId, eventType, amount, providerReference ?? null, idempotencyKey, payload ? JSON.stringify(payload) : null).run();
}
export async function recordPaymentAdjustment(env: Env, orderId: string, ledgerId: string, type: 'partial_refund' | 'full_refund' | 'reversal', amount: number, providerReference: string, actorId?: string | null): Promise<void> {
  await env.DB.prepare(`INSERT OR IGNORE INTO payment_adjustments (id,order_id,ledger_id,adjustment_type,amount,provider_reference,actor_id) VALUES (?,?,?,?,?,?,?)`)
    .bind(crypto.randomUUID(), orderId, ledgerId, type, amount, providerReference, actorId ?? null).run();
}
