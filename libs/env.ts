const REQUIRED_DATABASE_ENV = ['POSTGRES_HOST', 'POSTGRES_PORT', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB'] as const;

export type DatabaseEnv = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

/**
 * Lê e valida as variáveis de conexão com o banco.
 *
 * Falha cedo, com uma mensagem que diz exatamente qual variável falta, em vez de
 * deixar o `pg` tentar conectar em `localhost:NaN` e devolver um erro genérico na
 * primeira requisição. Foi exatamente esse o sintoma do deploy em homolog/produção
 * quando o container do app não recebia o `.env`.
 */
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
