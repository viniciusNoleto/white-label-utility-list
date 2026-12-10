import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

let dummyHashPromise: Promise<string> | null = null;

/**
 * Executa um bcrypt "de mentira" quando o e-mail não existe.
 *
 * Sem isso, o login respondia muito mais rápido para e-mails inexistentes
 * (nenhum bcrypt rodava) do que para e-mails cadastrados com senha errada —
 * a diferença de tempo permitia descobrir quais e-mails têm conta.
 */
export async function verifyPasswordAgainstDummy(password: string): Promise<false> {
  dummyHashPromise ??= hashPassword('dummy-password-used-only-to-equalize-login-timing');
  await bcrypt.compare(password, await dummyHashPromise);
  return false;
}
