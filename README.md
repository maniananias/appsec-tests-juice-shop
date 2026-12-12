# AppSec Tests — OWASP Juice Shop

[![Security Tests](https://github.com/maniananias/appsec-tests-juice-shop/actions/workflows/security.yml/badge.svg)](https://github.com/maniananias/appsec-tests-juice-shop/actions/workflows/security.yml)
![OWASP Top 10](https://img.shields.io/badge/OWASP-Top%2010%202021-000000?logo=owasp&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white)
![ZAP](https://img.shields.io/badge/DAST-OWASP%20ZAP-00549E)

Testes de segurança automatizados contra o [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/), uma loja virtual **propositalmente vulnerável** criada pela OWASP para treino. O projeto combina:

- **Provas de conceito automatizadas** (Playwright + TypeScript) que exploram e confirmam 8 vulnerabilidades do OWASP Top 10
- **Varredura DAST** com o OWASP ZAP a cada push
- **[Relatório de vulnerabilidades](docs/relatorio-vulnerabilidades.md)** no formato de pentest: descrição, reprodução, evidência, CVSS, CWE e correção

> ⚠️ **Uso ético.** Os testes só rodam contra `localhost`; a configuração recusa outros alvos. No CI, o Juice Shop sobe dentro do próprio job e nenhum sistema de terceiros é testado. Testar sistemas sem autorização é crime (Lei 12.737/2012).

## Vulnerabilidades confirmadas

| ID | Vulnerabilidade | OWASP 2021 | CVSS | Severidade |
|---|---|---|---:|---|
| VULN-001 | SQL Injection no login: entrar como admin sem senha | A03 Injection | 9.8 | 🔴 Crítica |
| VULN-002 | SQL Injection (UNION): vazamento de e-mails e hashes | A03 Injection | 7.5 | 🟠 Alta |
| VULN-003 | Senhas em MD5 sem salt, quebradas por dicionário | A02 Cryptographic Failures | — | 🟠 Alta |
| VULN-008 | DOM XSS no campo de busca | A03 Injection | 6.1 | 🟡 Média |
| VULN-007 | Listagem de diretório expõe documentos internos | A05 Misconfiguration | 5.3 | 🟡 Média |
| VULN-004 | Erro do banco de dados exibido ao usuário | A05 Misconfiguration | 5.3 | 🟡 Média |
| VULN-005 | IDOR: acesso ao carrinho de outro usuário | A01 Broken Access Control | 4.3 | 🟡 Média |
| VULN-006 | Usuário comum lista todos os usuários | A01 Broken Access Control | 4.3 | 🟡 Média |

**Cadeia de ataque demonstrada:** a SQL Injection da busca (VULN-002) extrai os hashes sem login, o MD5 sem salt (VULN-003) é quebrado com um dicionário de 6 senhas, e o atacante entra como administrador com a senha real.

Detalhes, evidências e correções no **[relatório completo](docs/relatorio-vulnerabilidades.md)**.

## Como funciona

```mermaid
flowchart LR
    A[Push no GitHub] --> B[GitHub Actions]
    B --> C[Juice Shop em container local]
    C --> D[Playwright<br/>provas de conceito]
    C --> E[OWASP ZAP<br/>varredura baseline]
    D --> F[Relatório HTML<br/>dos testes]
    E --> G[Relatório do ZAP<br/>+ resumo na execução]
```

**Por que as asserções confirmam a vulnerabilidade?** Em uma aplicação propositalmente vulnerável, cada teste é uma prova de conceito: ele só passa se o ataque funcionar. Em um sistema real, a mesma verificação seria invertida (por exemplo, "o login com `' OR 1=1--` deve ser recusado") e viraria um **teste de regressão de segurança**, impedindo que a falha volte depois de corrigida.

### Destaques técnicos

- **Enumeração de colunas automática** no UNION SQLi: o teste descobre sozinho quantas colunas a consulta original tem, como um pentester faria
- **Ataque de dicionário** contra os hashes extraídos, demonstrando o risco de MD5 sem salt
- **Testes de IDOR com controle:** o teste confirma que o próprio carrinho pertence ao usuário antes de acessar o de outro
- **XSS confirmado no navegador real:** o teste só passa se o `alert()` injetado for executado
- **Auditoria de cabeçalhos HTTP** (CSP, HSTS, X-Frame-Options e outros) anexada ao relatório
- **Trava de segurança:** a configuração recusa qualquer alvo que não seja `localhost`

## Estrutura

```text
├── .github/workflows/security.yml   # Juice Shop + Playwright + ZAP no CI
├── docs/relatorio-vulnerabilidades.md
├── tests/
│   ├── a01-access-control.spec.ts   # IDOR e exposição de usuários
│   ├── a03-injection.spec.ts        # SQLi, UNION SQLi, hash fraco, erro do banco
│   ├── a03-xss.spec.ts              # DOM XSS
│   └── a05-misconfiguration.spec.ts # Listagem de diretório e cabeçalhos
├── utils/
│   ├── api.ts                       # Cadastro e login de usuário de teste
│   └── sqli.ts                      # Exploração do UNION SQLi
└── playwright.config.ts             # Alvo local e trava contra alvos externos
```

## Como executar

Pré-requisitos: [Node.js](https://nodejs.org) 20+ e [Docker](https://www.docker.com).

```bash
git clone https://github.com/maniananias/appsec-tests-juice-shop.git
cd appsec-tests-juice-shop
npm install
npx playwright install chromium

# Terminal 1: sobe o Juice Shop em http://localhost:3000
npm run juice-shop

# Terminal 2: executa os testes
npm test
npm run report
```

## Próximos passos

- [ ] Varredura ZAP autenticada (com sessão de usuário)
- [ ] Testes de força bruta e de limite de requisições no login
- [ ] Análise de JWT (algoritmo, expiração, assinatura)
- [ ] Integração do relatório do ZAP com GitHub Code Scanning (SARIF)

## Autor

**Gabriel Mani Ananias** — Bacharel em Ciência da Computação (UNIP)
