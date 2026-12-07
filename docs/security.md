# Segurança

## Autenticação

Login com email e senha via [Better Auth](https://www.better-auth.com), sem login social. A configuração fica em `src/features/auth/`:

- `auth.options.ts`: opções sem segredo (regras de senha, campos extras do usuário, rate limit). É o que o CLI do Better Auth lê para gerar o schema.
- `auth.ts`: instância do servidor (`getAuth()`), com segredo, banco, hook de IP e storage de rate limit. `server-only`.
- `auth.server.ts`: `getCurrentUser()`, a única forma de o servidor saber quem está logado.
- `auth-client.ts`: `signUp`, `signIn` e `signOut` para o cliente, com erros já traduzidos para pt-BR.

A rota `/api/auth/[...all]` entrega tudo ao handler do Better Auth.

### Senhas

- Mínimo de 8 e máximo de 128 caracteres (`src/config/limits.ts`), validados no cliente (Zod, `auth.schemas.ts`) e no servidor (Better Auth). O cliente só melhora a mensagem; quem garante é o servidor.
- Guardadas com hash scrypt pelo Better Auth (`account.password`). O texto puro nunca é salvo nem logado.
- Login com credencial errada responde só "Email ou senha incorretos.", sem dizer qual dos dois.

### Sessão e cookies

- A sessão fica no banco (`session`) e o navegador recebe um cookie assinado com `BETTER_AUTH_SECRET`. O cookie é `httpOnly`, `sameSite=lax` e `secure` quando servido por HTTPS.
- A sessão dura 7 dias e é renovada com o uso (padrões do Better Auth).
- O Better Auth confere a origem das requisições que mudam estado (cadastro, login, logout) contra `BETTER_AUTH_URL`, o que bloqueia CSRF de outros domínios.
- `page.tsx` lê a sessão no servidor e passa para o cliente só `id`, `name` e `email`.

### Rate limit

- O rate limit nativo do Better Auth está ligado em todos os ambientes, com storage no banco (`rate_limit`).
- Regras padrão: 100 requisições a cada 10s por IP e rota; login e cadastro, 3 a cada 10s. Ao estourar, a API responde 429 e a UI mostra "Muitas tentativas…".
- A janela é fixa e o contador é atualizado com um upsert atômico (`auth.repository.ts`).

## Quem está chamando

`getRequester(request)` (`src/lib/identity/requester.ts`) resolve quem fez a requisição:

- **Logado**: pelo cookie de sessão do Better Auth.
- **Anônimo**: pelo cookie `tauker_anon`, um uuid com `HttpOnly`, `SameSite=Lax`, `Secure` em produção e validade de 1 ano. Se ele não existir ou não for um uuid, um novo é gerado e o handler precisa devolver o `Set-Cookie` que a função retorna.

Nos dois casos vem junto o hash do IP. O IP é o primeiro endereço de `x-forwarded-for`, com `x-real-ip` como alternativa. Na Vercel esses headers são escritos pela plataforma, então o cliente não consegue forjá-los.

### Limitações conhecidas da identidade anônima

- Apagar o cookie gera um novo `anonId`, mas não libera outra sessão no mesmo dia: o limite diário também casa pelo hash do IP. O efeito colateral é que pessoas atrás do mesmo IP (rede de empresa, faculdade, NAT de operadora) dividem a sessão anônima do dia. Quem cria conta deixa de depender do IP.
- Trocar de IP (VPN, rede móvel) **e** apagar o cookie dá uma nova sessão anônima. O MVP aceita isso: o custo fica limitado pelo rate limit de início de sessão por IP e pelo budget diário de IA.
- Fora da Vercel, `x-forwarded-for` só é confiável se o proxy na frente sobrescrever o header. Sem proxy, o cliente pode forjar o IP e escapar do limite por IP.
- Uma sessão anônima nunca aparece no histórico, nem depois de criar conta no mesmo navegador.

## Endpoints

Todas as rotas seguem o mesmo padrão: id de rota validado como uuid, body validado com Zod (`parseBody`), requester resolvido no servidor e dono conferido no service. Sessão de outra pessoa responde igual a uma inexistente (404), para não confirmar que o id existe.

- `POST /api/sessions`: body com Zod; rate limit de início por IP; 1 sessão por dia local; chama a IA (budget).
- `GET /api/sessions/today`: só lê a sessão do próprio requester; não chama IA.
- `POST /api/sessions/:id/messages`: dono conferido antes de tudo; rate limit por requester; guard determinístico e LLM; histórico lido do banco, nunca do cliente.
- `POST /api/sessions/:id/evaluation`: dono conferido; rate limit por sessão; idempotente.
- `GET /api/history` e `GET /api/history/:id`: só usuário logado (401); a sessão precisa ter o `user_id` do requester.
- `GET|POST /api/cron/cleanup`: só com `CRON_SECRET`.
- `/api/auth/*`: Better Auth, com checagem de origem e rate limit próprios.

### Corpo das requisições

`parseBody` exige `Content-Type: application/json` (415 caso contrário) e recusa corpos acima de 16 KB (`MAX_JSON_BODY_BYTES`, 413) antes de fazer o parse. A exigência de JSON também protege contra CSRF: um formulário ou um `fetch` "simples" de outro site não pode mandar esse content type sem um preflight CORS, que a API nunca aprova. Os cookies `SameSite=Lax` são a segunda barreira.

### Erros

Todo erro sai no formato `{ error: { code, message } }`, com mensagens em inglês genéricas e sem detalhes internos. Cada rota é envolvida por `withErrorHandling` (`lib/http/`): uma exceção inesperada (banco fora do ar, bug) vira `500 INTERNAL_ERROR`, e o log registra só o nome do erro. Os erros internos do Next (renderização dinâmica, redirect, not found) são relançados, para não quebrar o build nem o roteamento.

## Prompt injection

O detalhe está em `docs/ai.md` ("Defesas contra prompt injection"). Em resumo:

- O texto do aluno vai sempre numa mensagem `user`, delimitado por `<user_message>`, nunca concatenado ao system prompt. O prompt manda tratar esse conteúdo como dado.
- O guard LLM marca tentativas de injeção; a mensagem é recusada sem consumir turno e registrada em `moderation_events`. Três recusas encerram a sessão sem nota.
- O modelo não tem tools: mesmo uma injeção bem-sucedida só muda o texto da resposta.
- Um canary aleatório por request vai no system prompt; se aparecer na resposta, ela é descartada e trocada pelo fallback.
- O juiz recebe a transcrição como dado e é instruído a ignorar pedidos de nota. A nota final é calculada no código.
- O histórico vem do banco, então o cliente não consegue inserir falas falsas do tutor.

Limitação: o guard é fail-open. Se o modelo do guard estiver fora, a mensagem passa só pelas checagens determinísticas, e as outras camadas (delimitação, sem tools, canary) continuam valendo.

## Rate limit da aplicação

Separado do rate limit do auth: tabela `rate_limits` com janela fixa alinhada ao relógio (`src/lib/rate-limit/`). Cada hit é um upsert atômico que devolve a contagem da janela, então requisições simultâneas não escapam do limite.

- Mensagens: 10 por minuto por requester.
- Início de sessão: 5 por hora por hash de IP.
- Avaliação: 5 por hora por sessão.
- Budget global de chamadas de IA: `AI_DAILY_CALL_BUDGET` por dia UTC (chave `ai:global:YYYY-MM-DD`).

Os números ficam em `RATE_LIMITS` (`src/config/limits.ts`). Ao estourar, a API responde 429 com `Retry-After` e o erro padrão `RATE_LIMITED`.

## IPs

IP é dado pessoal, então nunca é salvo em texto puro: o projeto guarda `sha256(ip + IP_HASH_SALT)` (`src/lib/identity/ip-hash.ts`).

No auth isso vale para `session.ip_address` (hook na criação da sessão) e para a parte de IP das chaves de `rate_limit` (storage próprio de rate limit). Trocar o `IP_HASH_SALT` só faz os registros antigos deixarem de bater com os novos.

## Headers HTTP

Definidos em `next.config.ts` para todas as rotas:

- `Content-Security-Policy` estático: só a própria origem para scripts, estilos, fontes, imagens e `fetch`; `object-src 'none'`; `frame-ancestors 'none'`. Scripts usam `'unsafe-inline'` porque o Next injeta scripts inline de bootstrap, e um nonce exigiria um proxy em toda request. Como o app não carrega nada de fora, um script injetado ainda não consegue buscar código remoto. Em desenvolvimento entram `'unsafe-eval'` e o WebSocket do HMR.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e `Permissions-Policy` sem câmera, microfone, localização, pagamento nem USB.
- `Strict-Transport-Security` só em produção.
- `/api/*` responde com `Cache-Control: no-store`, porque todo dado da API é por usuário.

O header `X-Powered-By` fica desligado.

## Retenção e limpeza

Usuário logado: as sessões ficam no banco sem prazo, e o histórico mostra as 10 últimas. Apagar o usuário apaga em cascata sessões, mensagens, avaliações e eventos de moderação. O MVP não tem tela para isso; é feito direto no banco.

Sessões anônimas existem só para manter o contexto no servidor. `runCleanup` (`features/maintenance/`) apaga as que têm mais de `ANON_RETENTION_HOURS` (48h); mensagens, eventos de moderação e avaliações vão junto, em cascata. Também apaga janelas de `rate_limits` com mais de 24h, a maior janela usada.

Ela roda por `npm run db:cleanup` ou por `/api/cron/cleanup` (GET para o Vercel Cron, POST para agendadores externos), que exige `Authorization: Bearer <CRON_SECRET>`. A comparação do segredo é em tempo constante; sem o header certo, a rota responde 401 e não apaga nada.

## Logs

`src/lib/log.ts` é o único ponto de log do servidor. Em produção, cada evento é uma linha JSON (`level`, `event`, `time` e campos). Os campos só aceitam valores primitivos, para dificultar o log acidental de uma mensagem inteira. Nunca entram conteúdo de mensagem, prompt, email ou IP.

Eventos: `message_rejected`, `rate_limited`, `ai_call_failed` (com o texto de erro do provider, sem o prompt), `ai_budget_exhausted`, `guard_failed_open`, `assistant_reply_rejected`, `reply_failed`, `session_opening_failed`, `judge_attempt_failed` e `unhandled_route_error`.

## Revisão de segurança (2026-12-06)

O que foi conferido em todas as rotas, e o que mudou:

- Zod no input: todos os bodies e ids de rota. Corrigido: `parseBody` aceitava qualquer content type e corpo de qualquer tamanho.
- Checagem de dono: em todas as rotas de sessão e histórico, com 404 igual para inexistente e alheio. Nada a corrigir.
- Rate limit: em toda rota que chama IA, além do budget global. Nada a corrigir.
- Erros sem detalhes internos: as mensagens já eram genéricas. Corrigido: uma exceção inesperada saía fora do formato padrão.
- Segredos: chave de IA, `BETTER_AUTH_SECRET`, `IP_HASH_SALT` e `CRON_SECRET` só no servidor (`server-only` no `env.ts`). Nada a corrigir.

## Fora do MVP

- Verificação de email e "esqueci minha senha": exigem um provedor de email, que o MVP não tem. Quem esquecer a senha perde o acesso ao histórico (a conta continua no banco).
- Login social, 2FA e troca de senha/email pela interface.
- Limpeza da tabela `rate_limit` do Better Auth. O `db:cleanup` limpa só a `rate_limits` da aplicação.
