import { createHash, randomUUID } from 'node:crypto';
import { expect, type APIRequestContext } from '@playwright/test';

export const ADMIN_EMAIL = 'admin@juice-sh.op';

export interface Session {
  email: string;
  userId: number;
  token: string;
  basketId: number;
}

export const md5 = (s: string) => createHash('md5').update(s).digest('hex');

export const authHeader = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Cria um usuário comum novo e faz login, devolvendo token e id do carrinho. */
export async function registerAndLogin(request: APIRequestContext): Promise<Session> {
  const email = `tester-${randomUUID().slice(0, 8)}@example.com`;
  const password = `Senha-${randomUUID().slice(0, 12)}`;

  const register = await request.post('/api/Users', {
    data: {
      email,
      password,
      passwordRepeat: password,
      securityQuestion: { id: 1 },
      securityAnswer: 'teste',
    },
  });
  expect(register.status(), 'cadastro do usuário de teste').toBe(201);
  const userId: number = (await register.json()).data.id;

  const login = await request.post('/rest/user/login', { data: { email, password } });
  expect(login.status(), 'login do usuário de teste').toBe(200);
  const auth = (await login.json()).authentication;

  return { email, userId, token: auth.token, basketId: auth.bid };
}
