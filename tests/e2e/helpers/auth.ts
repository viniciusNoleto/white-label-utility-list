import type { Page } from '@playwright/test';

// Sem fallback fixo: antes havia credenciais padrão aqui, e o teste "usa o admin seedado"
// passava mesmo sem nenhum admin configurado. Agora a falta das variáveis aparece no teste.
export const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? '';
export const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? '';
export const ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? '';

export async function loginAsAdmin(page: Page) {
  await page.goto('/auth/login');

  await page.getByLabel('E-mail', { exact: false }).fill(ADMIN_EMAIL);
  await page.getByLabel('Senha', { exact: false }).fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await page.waitForURL('**/list');
}

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`;
}

/** Preenche e envia o cadastro (inclui o aceite do aviso de privacidade, obrigatório). */
export async function fillRegisterForm(page: Page, { name, email, password, acceptPrivacy = true }: { name: string; email: string; password: string; acceptPrivacy?: boolean }) {
  await page.getByPlaceholder('Seu nome completo').fill(name);
  await page.getByPlaceholder('seu@email.com').fill(email);
  await page.getByLabel('Senha', { exact: false }).fill(password);

  if (acceptPrivacy) await page.getByRole('switch', { name: /aviso de privacidade/ }).click();

  await page.getByRole('button', { name: 'Cadastrar' }).click();
}
