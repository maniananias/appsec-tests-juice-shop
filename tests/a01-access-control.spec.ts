import { test, expect } from '@playwright/test';
import { ADMIN_EMAIL, authHeader, registerAndLogin } from '../utils/api';

/** OWASP Top 10 2021 — A01: Broken Access Control */
test.describe('A01 — Controle de acesso', () => {
  test('VULN-005 IDOR: usuário comum consegue ver o carrinho de outro usuário', async ({ request }) => {
    const me = await registerAndLogin(request);
    const otherBasketId = me.basketId === 1 ? 2 : 1;

    // Controle: o próprio carrinho pertence ao usuário logado
    const own = await request.get(`/rest/basket/${me.basketId}`, { headers: authHeader(me.token) });
    expect(own.status()).toBe(200);
    expect((await own.json()).data.UserId).toBe(me.userId);

    // Ataque: trocar o ID na URL dá acesso ao carrinho de outra pessoa
    const other = await request.get(`/rest/basket/${otherBasketId}`, { headers: authHeader(me.token) });
    expect(other.status()).toBe(200);
    const data = (await other.json()).data;
    expect(data.id).toBe(otherBasketId);
    expect(data.UserId).not.toBe(me.userId);
  });

  test('VULN-006 qualquer usuário logado lista todos os usuários do sistema', async ({ request }) => {
    // Controle: sem login o endpoint é bloqueado
    const anon = await request.get('/api/Users');
    expect(anon.status()).toBe(401);

    // Ataque: um cliente comum recebe a lista completa, incluindo o administrador
    const me = await registerAndLogin(request);
    const res = await request.get('/api/Users', { headers: authHeader(me.token) });
    expect(res.status()).toBe(200);

    const users: { email: string; role: string }[] = (await res.json()).data;
    expect(users.length).toBeGreaterThan(5);
    expect(users.map((u) => u.email)).toContain(ADMIN_EMAIL);
    test.info().annotations.push({ type: 'usuários expostos', description: String(users.length) });
  });
});
