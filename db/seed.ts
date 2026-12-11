import 'server-only';

import { config } from 'dotenv';

// Imports dinâmicos: o cliente do banco lê o .env ao carregar, então o `config()` precisa rodar antes.
config({ path: '.env' });

async function seed() {
  const { hashPassword } = await import('../libs/auth/password');
  const { getUserByEmailRepository } = await import('../resources/user/repositories/getUserByEmail');
  const { createAdminUserRepository } = await import('../resources/user/repositories/createAdminUser');

  const adminName = process.env.SEED_ADMIN_NAME;
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminName || !adminEmail || !adminPassword) {
    console.warn('SEED_ADMIN_NAME/SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD not set — skipping admin user creation.');
    return;
  }

  if (await getUserByEmailRepository(adminEmail)) {
    console.log(`Admin user "${adminEmail}" already exists, skipping.`);
    return;
  }

  console.log(`Creating admin user "${adminEmail}"...`);
  await createAdminUserRepository({ name: adminName, email: adminEmail, passwordHash: await hashPassword(adminPassword) });
}

async function main() {
  const { closeDb } = await import('./client');

  try {
    await seed();
    console.log('Seed complete.');
  } finally {
    await closeDb();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
