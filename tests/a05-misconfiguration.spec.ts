import { test, expect } from '@playwright/test';

/** OWASP Top 10 2021 — A05: Security Misconfiguration */
test.describe('A05 — Configuração insegura', () => {
  test('VULN-007 listagem de diretório expõe documentos internos', async ({ request }) => {
    const listing = await request.get('/ftp');
    expect(listing.status()).toBe(200);
    const html = await listing.text();
    expect(html).toContain('acquisitions.md');

    // O arquivo confidencial pode ser baixado por qualquer visitante, sem login
    const doc = await request.get('/ftp/acquisitions.md');
    expect(doc.status()).toBe(200);
    expect((await doc.text()).length).toBeGreaterThan(0);
  });

  test('AUDIT-001 cabeçalhos de segurança HTTP', async ({ request }) => {
    const res = await request.get('/');
    expect(res.status()).toBe(200);
    const headers = res.headers();

    const recomendados: Record<string, string> = {
      'content-security-policy': 'Mitiga XSS e injeção de conteúdo',
      'strict-transport-security': 'Força HTTPS (HSTS)',
      'x-content-type-options': 'Impede MIME sniffing',
      'x-frame-options': 'Mitiga clickjacking',
      'referrer-policy': 'Limita vazamento de URLs no Referer',
      'permissions-policy': 'Restringe APIs do navegador (câmera, geolocalização…)',
    };

    const linhas = Object.entries(recomendados).map(([h, motivo]) => {
      const presente = h in headers;
      return `| \`${h}\` | ${presente ? '✅ presente' : '❌ ausente'} | ${motivo} |`;
    });
    const ausentes = Object.keys(recomendados).filter((h) => !(h in headers));

    await test.info().attach('auditoria-cabecalhos.md', {
      body: ['| Cabeçalho | Status | Finalidade |', '|---|---|---|', ...linhas].join('\n'),
      contentType: 'text/markdown',
    });
    test.info().annotations.push({ type: 'cabeçalhos ausentes', description: ausentes.join(', ') || 'nenhum' });

    // Exposição de tecnologia: o servidor não deveria anunciar o framework
    test.info().annotations.push({ type: 'x-powered-by', description: headers['x-powered-by'] ?? 'não enviado' });
  });
});
