import { createHmac, timingSafeEqual } from 'node:crypto';

export function isValidSignature(body: Buffer, signature: unknown, secret: string | undefined): boolean {
  // An unset secret must reject everything: anyone can sign with an empty key.
  if (!secret || typeof signature !== 'string' || !/^[0-9a-f]{64}$/i.test(signature)) return false;

  const expected = createHmac('sha256', secret).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}
