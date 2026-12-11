import { defineConfig } from 'vitest/config';
import path from 'node:path';

const rootDir = import.meta.dirname;

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    globalSetup: ['./tests/integration/global-setup.ts'],
    setupFiles: ['./tests/integration/setup.ts'],
    // Banco compartilhado: em paralelo um arquivo truncaria as tabelas do outro.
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
      { find: 'server-only', replacement: path.resolve(rootDir, 'tests/integration/server-only-stub.ts') },
      { find: '@/src', replacement: path.resolve(rootDir, '.') },
      { find: '@', replacement: path.resolve(rootDir, '.') },
    ],
  },
});
