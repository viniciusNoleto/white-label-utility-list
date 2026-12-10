import { defineConfig } from 'vitest/config';
import path from 'node:path';

const rootDir = import.meta.dirname;

/**
 * Testes de integração do lado servidor (libs/ e app/api) contra um Postgres real.
 *
 * Precisam das variáveis POSTGRES_* apontando para um banco DESCARTÁVEL — o setup
 * recusa rodar se o nome do banco não contiver "test", porque as tabelas são
 * truncadas entre os testes. Ver README (seção Testes) e .github/workflows/ci.yml.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    globalSetup: ['./tests/integration/global-setup.ts'],
    setupFiles: ['./tests/integration/setup.ts'],
    // Um único banco compartilhado: arquivos em série para um não truncar o outro.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      reportsDirectory: './coverage/integration',
      include: ['libs/**', 'app/api/**', 'proxy.ts'],
    },
  },
  resolve: {
    alias: [
      // `server-only` lança erro fora do bundler do Next; nos testes basta um módulo vazio.
      { find: 'server-only', replacement: path.resolve(rootDir, 'tests/integration/server-only-stub.ts') },
      { find: '@/src', replacement: path.resolve(rootDir, '.') },
      { find: '@', replacement: path.resolve(rootDir, '.') },
    ],
  },
});
