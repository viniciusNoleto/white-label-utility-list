import 'server-only';

import Redis from 'ioredis';

const globalForRedis = globalThis as typeof globalThis & { __wlulRedis?: Redis };

// Sem fila offline e com 1 retry: com o Redis fora do ar o comando falha na hora em vez de segurar a requisição.
export function getRedis(): Redis | null {
  const url = process.env.REDIS_URL;

  if (!url) return null;

  if (globalForRedis.__wlulRedis) return globalForRedis.__wlulRedis;

  const client = new Redis(url, { enableOfflineQueue: false, maxRetriesPerRequest: 1 });

  client.on('error', (error) => console.error('[redis]', error.message));

  globalForRedis.__wlulRedis = client;

  return client;
}
