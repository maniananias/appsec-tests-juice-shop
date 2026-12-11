import { test, expect } from '@playwright/test';

/** OWASP Top 10 2021 — A03: Injection (Cross-Site Scripting) */
test.describe('A03 — XSS', () => {
  test('VULN-008 DOM XSS no campo de busca executa JavaScript no navegador da vítima', async ({ page }) => {
    const payload = '<iframe src="javascript:alert(`xss`)">';

    // O alert() só aparece se o navegador executar o script injetado
    const dialogPromise = page.waitForEvent('dialog', { timeout: 20_000 });
    await page.goto(`/#/search?q=${encodeURIComponent(payload)}`);
    const dialog = await dialogPromise;

    expect(dialog.type()).toBe('alert');
    expect(dialog.message()).toBe('xss');
    await dialog.dismiss();
  });
});
