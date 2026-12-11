import { expect, test } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD, fillRegisterForm, loginAsAdmin, uniqueEmail } from './helpers/auth';

test.describe('Autenticação', () => {
  test('exibe erros de validação ao tentar entrar com campos vazios', async ({ page }) => {
    await page.goto('/auth/login');

    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.getByText('E-mail é obrigatório')).toBeVisible();
    await expect(page.getByText('Senha é obrigatória')).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('exibe erro ao tentar entrar com credenciais inválidas', async ({ page }) => {
    await page.goto('/auth/login');

    await page.getByLabel('E-mail', { exact: false }).fill('nao-existe@example.com');
    await page.getByLabel('Senha', { exact: false }).fill('wrongpassword123');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('permite login com credenciais válidas e navega para a lista', async ({ page }) => {
    await loginAsAdmin(page);

    await expect(page).toHaveURL(/\/list$/);
    await expect(page.getByRole('banner').getByText(ADMIN_NAME)).toBeVisible();
  });

  test('permite logout e retorna para a tela de login', async ({ page }) => {
    await loginAsAdmin(page);

    await page.getByRole('button', { name: 'Sair' }).click();

    await page.waitForURL('**/auth/login');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('registra uma nova conta e mostra a tela de sucesso aguardando aprovação', async ({ page }) => {
    await page.goto('/auth/register');

    await fillRegisterForm(page, { name: 'Usuário de Teste E2E', email: uniqueEmail('e2e-register'), password: 'secret123' });

    await expect(page.getByText('Cadastro enviado!')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Voltar para o login' })).toBeVisible();
  });

  test('navega entre as telas de login e registro pelos links', async ({ page }) => {
    await page.goto('/auth/login');

    await page.getByRole('link', { name: 'Cadastre-se' }).click();
    await expect(page).toHaveURL(/\/auth\/register$/);

    await page.getByRole('link', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('redireciona para o login ao acessar uma rota protegida sem sessão', async ({ page, context }) => {
    await context.clearCookies();

    await page.goto('/list');

    await page.waitForURL('**/auth/login');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });
});

test.describe('Credenciais seed', () => {
  test('SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD estão configurados (o .env é carregado pelo playwright.config)', () => {
    expect(ADMIN_EMAIL, 'defina SEED_ADMIN_EMAIL no .env').toBeTruthy();
    expect(ADMIN_PASSWORD, 'defina SEED_ADMIN_PASSWORD no .env').toBeTruthy();
    expect(ADMIN_NAME, 'defina SEED_ADMIN_NAME no .env').toBeTruthy();
  });
});

test.describe('Sessão em cookies httpOnly', () => {
  test('os tokens ficam em cookies httpOnly, invisíveis para o JavaScript da página', async ({ page, context }) => {
    await loginAsAdmin(page);

    const cookies = await context.cookies();
    const access = cookies.find(cookie => cookie.name === 'access_token');
    const refresh = cookies.find(cookie => cookie.name === 'refresh_token');

    expect(access?.httpOnly).toBe(true);
    expect(refresh?.httpOnly).toBe(true);
    expect(access?.sameSite).toBe('Lax');
    expect(await page.evaluate(() => document.cookie)).not.toContain('access_token');
  });

  test('sem access token válido, a navegação renova a sessão pelo refresh e segue logada', async ({ page, context }) => {
    await loginAsAdmin(page);

    const refresh = (await context.cookies()).find(cookie => cookie.name === 'refresh_token')!;
    await context.clearCookies();
    await context.addCookies([refresh]);

    await page.goto('/list');

    await expect(page).toHaveURL(/\/list$/);
    expect((await context.cookies()).some(cookie => cookie.name === 'access_token')).toBe(true);
  });

  test('sem access token, uma chamada de API toma 401 e o appClient renova pela rota de refresh', async ({ page, context }) => {
    await loginAsAdmin(page);

    const refreshCalls: number[] = [];
    page.on('response', (response) => {
      if (response.url().endsWith('/api/auth/token/refresh')) refreshCalls.push(response.status());
    });

    const refresh = (await context.cookies()).find(cookie => cookie.name === 'refresh_token')!;
    await context.clearCookies();
    await context.addCookies([refresh]);

    await page.getByRole('button', { name: 'Exportar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Ver tamanho estimado' }).click();

    await expect(page.getByText('tamanho estimado', { exact: false })).toBeVisible();
    expect(refreshCalls).toEqual([200]);
    await expect(page).toHaveURL(/\/list/);
  });
});
