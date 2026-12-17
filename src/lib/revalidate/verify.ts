import crypto from 'node:crypto';

export const SIGNATURE_HEADER = 'x-kalasmruti-signature';
export const TIMESTAMP_HEADER = 'x-kalasmruti-timestamp';

const MAX_SKEW_SECONDS = 300;

export interface RevalidatePayload {
  eventId: string;
  tags: string[];
}

export type VerifyResult =
  { ok: true; payload: RevalidatePayload } | { ok: false; status: number; reason: string };

export function verifyRevalidation({
  secret,
  timestamp,
  signature,
  body,
  nowSeconds = Math.floor(Date.now() / 1000),
}: {
  secret: string | undefined;
  timestamp: string | null;
  signature: string | null;
  body: string;
  nowSeconds?: number;
}): VerifyResult {
  if (!secret) return { ok: false, status: 503, reason: 'revalidation not configured' };
  if (!timestamp || !signature) return { ok: false, status: 401, reason: 'missing headers' };

  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > MAX_SKEW_SECONDS) {
    return { ok: false, status: 401, reason: 'stale timestamp' };
  }

  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, status: 401, reason: 'invalid signature' };
  }

  try {
    const parsed = JSON.parse(body) as Partial<RevalidatePayload>;
    if (!parsed.eventId || !Array.isArray(parsed.tags) || parsed.tags.length === 0) {
      return { ok: false, status: 400, reason: 'invalid payload' };
    }
    const tags = parsed.tags.filter((t): t is string => typeof t === 'string' && t.length > 0);
    return { ok: true, payload: { eventId: parsed.eventId, tags } };
  } catch {
    return { ok: false, status: 400, reason: 'malformed json' };
  }
}
