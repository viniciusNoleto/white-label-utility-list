/**
 * Apaga tokens de sessão mortos (revogados/expirados há mais de 7 dias).
 *
 * Rode periodicamente (ex.: cron diário no servidor):
 *   make db-cleanup-tokens
 *
 * Executado com `tsx --conditions=react-server` (ver package.json) para que os
 * módulos marcados com `server-only` possam ser importados fora do Next.
 */
import { config } from 'dotenv';

config({ path: '.env' });

async function main() {
  const { cleanupExpiredTokens } = await import('../libs/auth/cleanup');
  const { closeDb } = await import('../libs/db');

  try {
    const result = await cleanupExpiredTokens();
    console.log(`Tokens removidos — refresh: ${result.refreshTokens}, access: ${result.accessTokens}.`);
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
