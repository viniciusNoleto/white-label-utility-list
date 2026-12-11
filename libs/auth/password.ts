import 'server-only';

import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

let dummyHashPromise: Promise<string> | null = null;

// Bcrypt mesmo sem conta: sem ele, o tempo de resposta revelaria quais e-mails estão cadastrados.
export async function verifyPasswordAgainstDummy(password: string): Promise<false> {
  dummyHashPromise ??= hashPassword('dummy-password-used-only-to-equalize-login-timing');
  await bcrypt.compare(password, await dummyHashPromise);
  return false;
}
