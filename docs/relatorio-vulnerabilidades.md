# Relatório de vulnerabilidades — OWASP Juice Shop

| | |
|---|---|
| **Alvo** | OWASP Juice Shop (imagem Docker `bkimminich/juice-shop`), executado localmente |
| **Tipo de teste** | Caixa-preta, com provas de conceito automatizadas (Playwright) e varredura DAST (OWASP ZAP baseline) |
| **Referência** | OWASP Top 10 2021 · CWE · CVSS v3.1 |
| **Autorização** | O Juice Shop é uma aplicação propositalmente vulnerável, criada pela OWASP para treino. Nenhum sistema de terceiros foi testado. |

## Resumo

| ID | Vulnerabilidade | OWASP | CVSS | Severidade |
|---|---|---|---:|---|
| VULN-001 | SQL Injection no login (bypass de autenticação) | A03 | 9.8 | Crítica |
| VULN-002 | SQL Injection (UNION) na busca de produtos | A03 | 7.5 | Alta |
| VULN-003 | Senhas armazenadas com MD5 sem salt | A02 | — | Alta (agrava o VULN-002) |
| VULN-008 | DOM XSS no campo de busca | A03 | 6.1 | Média |
| VULN-007 | Listagem de diretório com documentos internos | A05 | 5.3 | Média |
| VULN-004 | Mensagem de erro do banco exposta ao usuário | A05 | 5.3 | Média |
| VULN-005 | IDOR no carrinho de compras | A01 | 4.3 | Média |
| VULN-006 | Qualquer usuário logado lista todos os usuários | A01 | 4.3 | Média |

**Cadeia de ataque mais grave:** VULN-002 extrai e-mails e hashes de senha sem login → VULN-003 permite quebrar os hashes com um dicionário simples → o atacante entra como administrador com credenciais válidas. O VULN-001 leva ao mesmo resultado em uma única requisição.

---

## VULN-001 — SQL Injection no login

| | |
|---|---|
| **Categoria** | A03:2021 Injection · CWE-89 |
| **CVSS v3.1** | 9.8 — `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` |
| **Endpoint** | `POST /rest/user/login` |
| **Teste** | `tests/a03-injection.spec.ts` |

**Descrição.** O campo de e-mail é concatenado diretamente na consulta SQL. O payload `' OR 1=1--` torna a condição sempre verdadeira e comenta a verificação de senha.

**Reprodução.**

```http
POST /rest/user/login
Content-Type: application/json

{"email": "' OR 1=1--", "password": "qualquer-coisa"}
```

**Evidência.** Resposta `200` com token JWT válido e `umail` igual a `admin@juice-sh.op`.

**Impacto.** Acesso total à conta de administrador sem conhecer nenhuma senha.

**Correção.** Usar consultas parametrizadas (*prepared statements*) ou os métodos seguros do ORM, nunca concatenação de strings. Validar o formato do e-mail no servidor.

---

## VULN-002 — SQL Injection (UNION) na busca de produtos

| | |
|---|---|
| **Categoria** | A03:2021 Injection · CWE-89 |
| **CVSS v3.1** | 7.5 — `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N` |
| **Endpoint** | `GET /rest/products/search?q=` |
| **Teste** | `tests/a03-injection.spec.ts` |

**Descrição.** O parâmetro `q` é inserido na consulta sem tratamento. Com `UNION SELECT`, é possível ler outras tabelas do banco.

**Reprodução.**

```text
GET /rest/products/search?q=qwert')) UNION SELECT id, email, password, '4', '5', '6', '7', '8', '9' FROM Users--
```

**Evidência.** A resposta lista os e-mails de todos os usuários no campo `name` e os hashes de senha no campo `description`.

**Impacto.** Vazamento da base de usuários sem autenticação.

**Correção.** Consultas parametrizadas; usuário do banco com privilégio mínimo (sem acesso à tabela de usuários a partir da busca).

---

## VULN-003 — Senhas armazenadas com MD5 sem salt

| | |
|---|---|
| **Categoria** | A02:2021 Cryptographic Failures · CWE-916 |
| **Teste** | `tests/a03-injection.spec.ts` |

**Descrição.** Os hashes extraídos no VULN-002 têm 32 caracteres hexadecimais (MD5) e não usam salt.

**Evidência.** O hash do administrador foi quebrado por um dicionário de 6 senhas comuns, em milissegundos.

**Impacto.** Qualquer vazamento da base revela as senhas reais, que muitas vezes são reutilizadas em outros serviços.

**Correção.** Armazenar senhas com algoritmo lento e com salt próprio, como **Argon2id** ou **bcrypt**. Exigir senhas fortes.

---

## VULN-004 — Mensagem de erro do banco exposta

| | |
|---|---|
| **Categoria** | A05:2021 Security Misconfiguration · CWE-209 |
| **CVSS v3.1** | 5.3 — `AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N` |
| **Endpoint** | `GET /rest/products/search?q='` |

**Descrição.** Uma aspa simples quebra a consulta, e o erro interno (`SQLITE_ERROR`) é devolvido ao cliente.

**Impacto.** Confirma a injeção e revela o banco de dados usado, facilitando a construção do VULN-002.

**Correção.** Tratar exceções no servidor, registrar o detalhe só nos logs e devolver ao usuário uma mensagem genérica.

---

## VULN-005 — IDOR no carrinho de compras

| | |
|---|---|
| **Categoria** | A01:2021 Broken Access Control · CWE-639 |
| **CVSS v3.1** | 4.3 — `AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:N/A:N` |
| **Endpoint** | `GET /rest/basket/{id}` |
| **Teste** | `tests/a01-access-control.spec.ts` |

**Descrição.** O servidor verifica se o usuário está logado, mas não se o carrinho pertence a ele.

**Reprodução.** Criar uma conta, fazer login e trocar o ID do próprio carrinho na URL pelo ID de outro.

**Evidência.** Resposta `200` com o carrinho de outro usuário (`UserId` diferente do usuário logado).

**Correção.** Obter o dono do recurso a partir do token (sessão) e comparar com o dono do registro antes de responder. Preferir identificadores não sequenciais.

---

## VULN-006 — Listagem de todos os usuários

| | |
|---|---|
| **Categoria** | A01:2021 Broken Access Control · CWE-285 |
| **CVSS v3.1** | 4.3 — `AV:N/AC:L/PR:L/UI:N/S:U/C:L/I:N/A:N` |
| **Endpoint** | `GET /api/Users` |
| **Teste** | `tests/a01-access-control.spec.ts` |

**Descrição.** O endpoint exige login, mas não verifica o perfil. Um cliente comum recebe a lista completa de usuários, com e-mails e perfis.

**Correção.** Restringir o endpoint ao perfil de administrador (controle de acesso baseado em papéis).

---

## VULN-007 — Listagem de diretório com documentos internos

| | |
|---|---|
| **Categoria** | A05:2021 Security Misconfiguration · CWE-548 |
| **CVSS v3.1** | 5.3 — `AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N` |
| **Endpoint** | `GET /ftp` |
| **Teste** | `tests/a05-misconfiguration.spec.ts` |

**Descrição.** O diretório `/ftp` lista seus arquivos publicamente, incluindo `acquisitions.md`, um documento interno, que pode ser baixado sem login.

**Correção.** Desativar a listagem de diretórios e retirar documentos internos de pastas servidas pela aplicação.

---

## VULN-008 — DOM XSS no campo de busca

| | |
|---|---|
| **Categoria** | A03:2021 Injection · CWE-79 |
| **CVSS v3.1** | 6.1 — `AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N` |
| **Local** | `/#/search?q=` |
| **Teste** | `tests/a03-xss.spec.ts` |

**Descrição.** O termo de busca é inserido na página como HTML, sem escape.

**Reprodução.**

```text
http://localhost:3000/#/search?q=<iframe src="javascript:alert(`xss`)">
```

**Evidência.** O navegador executa o script e exibe o alerta `xss`.

**Impacto.** Um link malicioso enviado à vítima pode roubar a sessão ou executar ações em nome dela.

**Correção.** Não usar mecanismos que desativam a sanitização do framework (no Angular, `bypassSecurityTrustHtml`); escapar a saída; adotar uma Content-Security-Policy restritiva.

---

## Varredura automatizada (OWASP ZAP)

A varredura *baseline* do ZAP roda a cada push e analisa passivamente as respostas da aplicação. Na execução de referência foram **62 verificações aprovadas** e **6 alertas**:

| Alerta (ID ZAP) | Ocorrências | Significado |
|---|---:|---|
| Content Security Policy (CSP) Header Not Set (10038) | 5 | Sem CSP, o navegador não tem uma barreira extra contra XSS como o VULN-008 |
| Cross-Origin-Embedder-Policy Header Missing (90004) | 10 | Falta isolamento entre origens no navegador |
| Cross-Domain Misconfiguration (10098) | 5 | CORS permissivo: outros sites podem ler respostas da API |
| Dangerous JS Functions (10110) | 2 | Uso de funções como `eval` / `bypassSecurityTrust` no JavaScript |
| Storable and Cacheable Content (10049) | 6 | Respostas podem ficar em cache intermediário |
| Modern Web Application (10109) | 5 | Informativo: aplicação SPA, indica usar o spider AJAX |

O relatório completo (HTML, Markdown e JSON) fica nos artefatos de cada execução, na aba **Actions** do GitHub, com o nome `relatorio-zap`, e o resumo aparece na própria página da execução.

**Observação:** a varredura baseline é passiva e não encontrou as injeções confirmadas manualmente (VULN-001 a VULN-004). Isso mostra que ferramentas automáticas complementam, mas não substituem, testes direcionados.
