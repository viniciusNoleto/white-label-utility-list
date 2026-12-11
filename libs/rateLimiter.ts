import 'server-only';

import { NextResponse } from 'next/server';
import { MESSAGES } from '@/libs/api';
import type { ApiMessage } from '@/shared/types/api';
import { getRedis } from '@/libs/redis';

export const WRITE_RATE_LIMIT = { limit: 60, duration: 60 };
export const READ_RATE_LIMIT = { limit: 300, duration: 60 };

// Atrás do Nginx Proxy Manager o IP real vem no X-Real-IP. Do X-Forwarded-For só vale o último item
// (o que o proxy anexou): os anteriores vêm do cliente e são falsificáveis.
export function clientIp(request: Request): string | null {
  const realIp = request.headers.get('x-real-ip')?.trim();

  if (realIp) return realIp;

  return request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || null;
}

type RateLimitOptions = {
  scope: string;
  identifier?: string;
  limit?: number;
  duration?: number;
};

function rateLimitKey(request: Request, { scope, identifier }: RateLimitOptions): string | null {
  const who = identifier ?? clientIp(request);

  return who ? `rate-limit:${scope}:${who}` : null;
}

type Bucket = { count: number; resetAt: number };

const globalForRateLimit = globalThis as typeof globalThis & { __wlulRateLimitBuckets?: Map<string, Bucket> };

const buckets = globalForRateLimit.__wlulRateLimitBuckets ??= new Map();

let lastSweep = 0;

function consumeInMemory(key: string, limit: number, duration: number, now = Date.now()): number | null {
  if (now - lastSweep > 60_000) {
    lastSweep = now;

    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + duration * 1000 });
    return null;
  }

  bucket.count += 1;

  return bucket.count <= limit ? null : Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
}

export async function isRateLimited(request: Request, options: RateLimitOptions): Promise<number | null> {
  const key = rateLimitKey(request, options);

  if (!key) return null;

  const limit = options.limit ?? WRITE_RATE_LIMIT.limit;
  const duration = options.duration ?? WRITE_RATE_LIMIT.duration;
  const redis = getRedis();

  if (!redis) return consumeInMemory(key, limit, duration);

  try {
    const results = await redis
      .multi()
      .incr(key)
      .expire(key, duration, 'NX')
      .ttl(key)
      .exec();

    const failed = results?.find(([error]) => error)?.[0];

    if (!results || failed) throw failed ?? new Error('Transação do rate limit abortada.');

    const count = Number(results[0][1]);
    const ttl = Number(results[2][1]);

    if (count <= limit) return null;

    return ttl > 0 ? ttl : duration;
  } catch (error) {
    // Indisponibilidade do contador não pode derrubar o app: a requisição passa.
    console.error(`[rate-limit:${options.scope}]`, error);

    return null;
  }
}

export async function resetRateLimit(request: Request, options: Pick<RateLimitOptions, 'scope' | 'identifier'>) {
  const key = rateLimitKey(request, options);

  if (!key) return;

  buckets.delete(key);

  try {
    await getRedis()?.del(key);
  } catch (error) {
    console.error(`[rate-limit:${options.scope}]`, error);
  }
}

export function clearInMemoryRateLimits() {
  buckets.clear();
}

export function rateLimitResponse(retryAfter: number, message: ApiMessage = MESSAGES.tooManyRequests) {
  return NextResponse.json(
    {
      success: false,
      message,
      data: null,
    },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    },
  );
}
