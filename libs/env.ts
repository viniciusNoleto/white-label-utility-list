import 'server-only';

const REQUIRED_DATABASE_ENV = ['POSTGRES_HOST', 'POSTGRES_PORT', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB'] as const;

export type DatabaseEnv = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

export function readDatabaseEnv(env: NodeJS.ProcessEnv = process.env): DatabaseEnv {
  const missing = REQUIRED_DATABASE_ENV.filter(name => !env[name]);

  if (missing.length > 0) {
    throw new Error(`Variáveis de ambiente do banco ausentes: ${missing.join(', ')}. Confira o .env (e o env_file do compose em homolog/produção).`);
  }

  const port = Number(env.POSTGRES_PORT);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`POSTGRES_PORT inválida: "${env.POSTGRES_PORT}".`);
  }

  return {
    host: env.POSTGRES_HOST!,
    port,
    user: env.POSTGRES_USER!,
    password: env.POSTGRES_PASSWORD!,
    database: env.POSTGRES_DB!,
  };
}
