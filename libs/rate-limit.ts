/**
 * Rate limit em memória, janela fixa.
 *
 * Suficiente para o desenho atual de deploy (um único container do app atrás do
 * nginx). Se o app passar a rodar em várias réplicas, cada uma terá seu próprio
 * contador — aí o estado precisa ir para um armazenamento compartilhado (Redis,
 * tabela no Postgres) ou o limite precisa ir para o nginx (`limit_req`).
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;

  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function consumeRateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  sweep(now);

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (bucket.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }

  bucket.count += 1;
  return { allowed: true };
}

/** Zera um contador — ex.: login bem-sucedido limpa as tentativas daquele e-mail. */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}

/** Só para testes. */
export function clearAllRateLimits() {
  buckets.clear();
}

export const UNKNOWN_IP = 'unknown';

/** IP do cliente. Atrás do nginx, vem do `X-Real-IP`/`X-Forwarded-For` que ele define (route.conf). */
export function getClientIp(request: Request): string {
  return request.headers.get('x-real-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim()
    ?? UNKNOWN_IP;
}
