import 'server-only';

import { config } from 'dotenv';

config({ path: '.env' });

async function main() {
  const { deleteExpiredTokensRepository } = await import('../resources/auth/repositories/deleteExpiredTokens');
  const { closeDb } = await import('./client');

  try {
    const result = await deleteExpiredTokensRepository();
    console.log(`Tokens removidos — refresh: ${result.refreshTokens}, access: ${result.accessTokens}.`);
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
