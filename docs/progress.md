# Progresso

## Último bloco

- Bloco: B24 · chore/deploy-prep
- Data: 2026-12-06
- Feito: `npm run db:migrate:prod` (`scripts/migrate/`), que lê `MIGRATION_DATABASE_URL` do `.env.migrate`, recusa localhost e o pooler e só imprime o host; testado nos casos de recusa e no caminho feliz contra o Postgres local. `docs/deploy.md` com Supabase, Vercel, variáveis de produção, limpeza agendada, rotina antes de cada deploy e checklist pós-deploy. `vercel.json` agenda a limpeza diária.
- Não feito / adiado: nada. O deploy em si é o B25, todo [MANUAL].
- Verificar no PR: o guia, lido do começo ao fim pensando nos passos do B25.

## Próximo

- Bloco: B25 · [MANUAL] Deploy — feito pelo Eduardo seguindo `docs/deploy.md`. O `/next` só orienta.
- Atenção: depois do B25 não há mais blocos no `TASKS.md`; o que vem é o Backlog, que precisa ser movido para um bloco pelo Eduardo.

## Decisões

- 2026-12-06 · URL de migration em `.env.migrate` (`MIGRATION_DATABASE_URL`), não em `.env.production*` — o Next carrega `.env.production*` sozinho e poderia ligar o app local ao banco de produção.
- 2026-12-06 · `vercel.json` com o cron diário já no repositório — a Vercel manda o `CRON_SECRET` sozinha, então o passo manual da T25.3 vira só cadastrar a variável. Diário porque é o limite do Hobby e basta para 48h.
- 2026-12-06 · `db:migrate:prod` recusa hosts de pooler, inclusive o session pooler — mais seguro por padrão; o guia explica como ajustar se a rede não tiver IPv6.

- 2026-12-06 · O foco só se move em resposta a uma ação do aluno nesta visita (iniciar, receber o resultado), nunca ao recarregar — evita pular a página e abrir o teclado no celular sem pedido.
- 2026-12-06 · Sem `global-error.tsx`: a task pedia `error`, `not-found` e `loading`, e o layout raiz não tem lógica que possa falhar.
- 2026-12-06 · Screenshots do README tiradas no modo mock, com legenda dizendo isso — reproduzíveis sem chave.

- 2026-12-06 · O eval do guard passa pelo `checkUserInput` completo, não só pelo LLM — é o que o app faz. Por isso texto aleatório pode ser recusado como idioma errado pelo detector local, e o fixture aceita qualquer recusa nesse caso.
- 2026-12-06 · No eval do juiz, a fixture traz só as falas do aluno e o script intercala uma fala neutra do tutor — o juiz avalia só o aluno, e assim os fixtures ficam curtos.

- 2026-12-06 · Wrapper `withErrorHandling` por rota, em vez de um handler global — o App Router não tem um ponto único para rotas de API, e o `error.tsx` só cobre páginas. Ele chama `unstable_rethrow`, porque engolir os erros internos do Next quebrava o build.
- 2026-12-06 · A exigência de `Content-Type: application/json` no `parseBody` serve de proteção contra CSRF, junto com `SameSite=Lax` — sem token de CSRF próprio.

- 2026-12-06 · CSP estática com `'unsafe-inline'` em scripts, sem nonce — nonce exige um proxy em toda request e o app não tem scripts de terceiros.
- 2026-12-06 · `/api/cron/cleanup` aceita GET e POST — o Vercel Cron só chama com GET; a task pedia POST.
- 2026-12-06 · Script de limpeza em `scripts/cleanup.mts` (a task citava `.ts`) — mesmo formato e mesmo runner (`tsx`) do `ai:smoke`.
- 2026-12-06 · O log só aceita campos primitivos e escreve via `console.warn`/`console.error` — a regra `no-console` já permite esses dois, e campos planos evitam logar uma mensagem inteira por engano.

- 2026-12-06 · Lista e detalhe do histórico ficam no mesmo modal, trocando de tela por estado — sem rota nova nem segundo modal; o `ModalProvider` mantém um modal por vez.
- 2026-12-06 · `Modal` ganhou `wide` (720px), `MessageList` ganhou `autoScroll` e o `ResultCard` usa `useId` no título — necessários para reaproveitá-los no histórico (o card pode estar no chat e no modal ao mesmo tempo).

- 2026-12-03 · O histórico inclui a sessão de hoje e mostra uma sessão ativa de dia anterior como `expired` sem gravar no banco — é só leitura, e a gravação continua em `getTodayState`.
- 2026-12-03 · O detalhe do histórico não é limitado às 10 últimas: a regra é só ser dono da sessão. Sessão anônima nunca aparece, mesmo para o mesmo navegador.

- 2026-12-03 · Modelo reserva `AI_FALLBACK_MODEL` (padrão `gemini-3.5-flash-lite`), tentado uma vez em 503/timeout — o free tier do Gemini dava 503 com frequência. `.env.example` passa a usar o flash-lite na conversa.

- 2026-11-30 · `AGENTS.md` (gerado pelo `next dev` 16) fica commitado — o `next dev` o recria a cada execução e sujaria o working tree.
- 2026-11-30 · Mantidos `cacheComponents` e `partialPrefetching` do template do Next 16 — são o padrão atual do create-next-app.
- 2026-11-30 · `@types/node` em `^22` (template vinha com `^20`) — alinha com Node 22 e resolve peer do Vitest 5.
- 2026-11-30 · Config do Vitest em `vitest.config.mts` — o `package.json` não é `type: module`.
- 2026-11-30 · `.gitattributes` com `eol=lf` — evita a conversão CRLF no Windows e diffs ruidosos.
- 2026-11-30 · Prettier ignora `CLAUDE.md`, `.claude/` e `brand/` — arquivos de instrução e assets mantidos como escritos.
- 2026-11-30 · Testing Library e jsdom já instalados; teste de componente ativa com `// @vitest-environment jsdom`.
- 2026-11-30 · CI usa `node-version-file: .nvmrc` e `concurrency` cancelando runs antigos da mesma ref — uma fonte só da versão do Node e menos minutos gastos.
- 2026-11-30 · Script `typecheck` roda `next typegen` antes do `tsc` — tipos globais do Next (`LayoutProps`, `PageProps`) vivem em `.next/types`, que não existe num checkout limpo (quebrava o CI).
- 2026-11-30 · Env validado de forma lazy (`getEnv()`) e no boot do servidor (`instrumentation.ts`, pulado com `SKIP_ENV_VALIDATION=1`) — o build não precisa de valores reais e um servidor mal configurado falha ao subir, com a lista de variáveis inválidas.
- 2026-11-30 · Modelos e `AI_DAILY_CALL_BUDGET` obrigatórios no env, sem default no código — valores ficam no `.env.example` (500 chamadas/dia; modelos revistos no B11). Chave Google vazia conta como ausente.
- 2026-11-30 · Drizzle com `casing: "snake_case"` — colunas camelCase no TS e snake_case no banco sem repetir nomes.
- 2026-11-30 · No Vitest, `server-only` aponta para o `empty.js` do pacote — o entry real lança fora de React Server Components.
- 2026-11-30 · Tokens extras `--on-primary` (texto escuro sobre o roxo, branco não passa AA) e `--overlay` (backdrop do modal) — necessários e fora da paleta do CLAUDE.md.
- 2026-11-30 · `TextField`/`TextArea` compartilham um `Field` interno (label, erro, contador) — dois usos reais.
- 2026-11-30 · Preview de UI commitado e removido em seguida — fica no histórico para revisão visual sem sobrar no código.
- 2026-11-30 · Cores próprias do mascote viraram tokens `--mascot-*` no `globals.css` — o DONE exige só tokens e a arte usa 4 tons fora da paleta.
- 2026-11-30 · `Wordmark` em texto Fredoka (não o path do `wordmark.svg`) — segue a task e herda os tokens de cor.
- 2026-11-30 · Client root e `ModalProvider` em `src/features/app/` — compõem várias features, então não cabem em `components/` (que não conhece regra de negócio).
- 2026-11-30 · `openModal(name, props)` tipado com união de tuplas — garante props certas por modal sem `as`.
- 2026-11-30 · Dificuldade lida do `localStorage` via `useSyncExternalStore` (snapshot do servidor = padrão) — evita mismatch de hidratação sem setState em effect.
- 2026-11-30 · `getAuth()` lazy e rota chamando `toNextJsHandler(getAuth())` por request — o build importa as rotas sem env.
- 2026-11-30 · Opções do auth separadas em `auth.options.ts` + `auth.cli.ts` para o CLI — o CLI recusa qualquer `server-only` no grafo de imports.
- 2026-11-30 · Timestamps do schema do auth trocados para `timestamptz` após gerar — regra do projeto; o CLI gera sem timezone.
- 2026-11-30 · IP hasheado no auth (hook `session.create.before` + `customStorage` de rate limit com upsert atômico em janela fixa) — decidido pelo Eduardo para cumprir "IP sempre como hash".
- 2026-11-30 · `IP_HASH_SALT` é usado no auth: trocar o salt invalida a correlação de IP de sessões e rate limit antigos (sem outro impacto).
- 2026-11-30 · `page.tsx` envolve a leitura do usuário em `<Suspense fallback={null}>` — com `cacheComponents`, ler headers fora de Suspense quebra o build; o app inteiro depende do usuário, então entra de uma vez.
- 2026-11-30 · `getCurrentUser()` faz `await headers()` antes de `getAuth()` — no prerender o Next interrompe em `headers()`; ler o env antes quebrava o build do CI (que roda sem `.env`). Para checar local, rode o build com o `.env` fora do lugar.
- 2026-11-30 · Modal ativo remontado por nome (`key`) — troca login ↔ cadastro reaplica o `autoFocus` no primeiro campo.
- 2026-11-30 · Limites de senha (8–128) e nome (80) em `config/limits.ts`, usados pelo Zod do cliente e pelo Better Auth.
- 2026-12-03 · `practice_sessions.user_id` é `text` com FK cascade para `user.id` (ids do Better Auth são texto); CHECK garante exatamente um dono (usuário ou anônimo).
- 2026-12-03 · `moderation_reason`: `too_short`, `too_long`, `repetition`, `spam`, `wrong_language`, `gibberish`, `injection`, `abusive` — cobre as etapas determinística, de idioma e do guard LLM (vazio conta como `too_short`).
- 2026-12-03 · `messages.turn` = turno do usuário a que a mensagem pertence; abertura da IA é o turno 0.
- 2026-12-03 · Uma sessão no dia local bloqueia outra em qualquer status (inclusive `terminated`/`expired`) — "1 sessão por dia".
- 2026-12-03 · `MODERATION_EXCERPT_LENGTH = 120` adicionado a `limits.ts` — número do TASKS que precisava de casa.
- 2026-12-03 · `apiFetch(path, schema, init)` exige um schema Zod da resposta — tipagem sem `as` e resposta do servidor validada na fronteira.
- 2026-12-03 · Código `INTERNAL_ERROR` adicionado à lista — erros de rede e respostas fora do formato no cliente precisavam de um código.
- 2026-12-03 · Janelas de rate limit alinhadas ao epoch (fixas) — um upsert por hit, sem leitura prévia; budget de IA por dia UTC.
- 2026-12-03 · Cookie anônimo só é aceito se for uuid; qualquer outro valor é trocado por um novo.

- 2026-12-03 · Modelos padrão: `gemini-3.6-flash` (chat), `gemini-3.5-flash-lite` (guard), `gemini-3.8-flash` (juiz) — os três com free tier na página oficial de preços; o 3.8 tem a menor cota diária, então fica só no juiz.
- 2026-12-03 · `AI_CALL_POLICY` em `limits.ts`: conversa 3×10 s, juiz 2×30 s, guard 1×6 s, com a última tentativa no modelo reserva — o Gemini free tier às vezes não responde em 20 s; tentativas curtas recuperam mais rápido.
- 2026-12-03 · `AiUnavailableError.reason` distingue `budget`, `timeout`, `invalid_output` e `provider` — o juiz precisa de `invalid_output` para o retry; a conversa usa os outros para o fallback.
- 2026-12-03 · `generateStructured` revalida a saída com `schema.parse` — o SDK tipa `output` de forma frouxa; evita `as`.

- 2026-12-03 · `Level` é alias de `Difficulty` — mesmo conjunto de valores, sem duplicar.
- 2026-12-03 · `buildChatMessages` sempre começa com a instrução de abertura como mensagem `user` — o Gemini exige que a conversa comece pelo usuário; com histórico vazio, a mesma função gera a abertura. Por isso recebe `session` (nível + título do tema).
- 2026-12-03 · `PROMPT_VERSION = "chat-v1"`, uma versão para o conjunto da conversa; o juiz terá a sua.

- 2026-12-03 · Guard ganhou a flag `isNotEnglish` (pedida no TASKS, ausente no CLAUDE.md) — cobre textos curtos que o `tinyld` não decide. Se o `tinyld` disse inglês, ele vence.
- 2026-12-03 · Mapeamento determinístico → `moderation_reason`: vazio/curto `too_short`, longo `too_long`, caractere repetido `repetition`, sem letras `gibberish`, mais de 1 URL `spam`. Limites (`MAX_REPEATED_CHAR_RUN = 6`, `MAX_URLS_PER_MESSAGE = 1`, `LANGUAGE_DETECTION_MIN_LENGTH = 20`) em `limits.ts`.
- 2026-12-03 · Prioridade da rejeição: injeção > abuso > gibberish > idioma (LLM) — grava o motivo mais grave.
- 2026-12-03 · Guard fail-open também quando o budget acaba — a chamada de conversa seguinte falha de qualquer forma e devolve o erro certo.

- 2026-12-03 · `ASSISTANT_REPLY_MAX_LENGTH = 1200` em `limits.ts` — folga sobre 2–4 frases; acima disso a resposta é descartada.
- 2026-12-03 · Validação de saída também rejeita o marcador `INTERNAL-REF` (sem o canary) — pega vazamento parcial do prompt.
- 2026-12-03 · Motivos de rejeição da saída (`empty`, `too_long`, `canary_leak`, `not_english`) são um tipo próprio, fora do enum `moderation_reason` — não são moderação do aluno.

- 2026-12-03 · B15 dividido em dois PRs (`feat/session-api` e `feat/session-messages`) — o bloco inteiro seria um PR grande demais.
- 2026-12-03 · IA indisponível ao abrir a sessão → a sessão é apagada e a API responde 503 `AI_UNAVAILABLE`; se a saída for inválida, usa `buildFallbackOpening` — o usuário não perde o dia por falha do provider.
- 2026-12-03 · `GET /today` olha só sessões do próprio requester (cookie ou `user_id`, sem IP) e usa o timezone gravado na sessão — não exige timezone na query e não mostra a sessão de outra pessoa no mesmo IP.
- 2026-12-03 · Estado `expired` é devolvido enquanto a última sessão do requester for uma expirada, mesmo de dias atrás — mais simples; a UI mostra o aviso e o botão de iniciar.
- 2026-12-03 · `SESSION_ALREADY_TODAY` (409) cobre "já fez hoje" e "intervalo mínimo"; o horário vai no `message` e o cliente usa o `nextAvailableAt` do `GET /today`.
- 2026-12-03 · `getRequester(headers)` recebe `Headers` em vez de `Request` — o `page.tsx` também precisa dele.
- 2026-12-03 · `CHAT_MAX_OUTPUT_TOKENS = 300` e `CHAT_TEMPERATURE = 0.7` em `limits.ts`. A abertura usa `turn: 1` no system prompt, porque a próxima fala é a 1ª do aluno.
- 2026-12-03 · Usuário logado: timezone do cadastro vence o do navegador e só é gravado se estiver vazio; `preferredLevel` é atualizado a cada início.

- 2026-12-03 · Erros de API podem trazer `error.details` (opcional) — o 422 `MESSAGE_REJECTED` precisa de `reason`, `rejectionsLeft` e `status` sem fugir do formato único; `ApiError.details` expõe isso no cliente.
- 2026-12-03 · Ao enviar mensagem, a resposta da IA é gerada antes de gravar qualquer coisa. Se a IA estiver indisponível, a API responde 503 e o turno não é consumido, para o aluno reenviar. Saída inválida usa o fallback.
- 2026-12-03 · Turno e rejeição são gravados com update condicional (`status = active` e contadores esperados) — duas mensagens simultâneas não pegam o mesmo turno; quem perde recebe 409.
- 2026-12-03 · Sessão de outra pessoa e id malformado respondem 404 `SESSION_NOT_FOUND` — não revela que a sessão existe.
- 2026-12-03 · Body de mensagem limitado a 1000 caracteres no Zod. O limite real (2–500) é do guard, para a rejeição contar como tentativa e ter motivo.

- 2026-12-03 · `page.tsx` chama `connection()` antes de ler relógio, ids aleatórios, env ou banco — com `cacheComponents`, o dev acusava `new Date()`/`randomUUID()` no prerender.
- 2026-12-03 · `MODERATION_REASONS` em `features/session/moderation-reasons.ts`, usado pelo enum do banco, pelo Zod do 422 e pela UI — fonte única; o enum do Postgres não mudou, então não houve migration.
- 2026-12-03 · Ao recusar a mensagem ou falhar o envio, o texto volta para o composer; a mensagem enviada aparece na hora (otimista) e some se não for aceita.
- 2026-12-03 · `SESSION_NOT_ACTIVE` e a 3ª rejeição recarregam o estado de hoje em vez de mostrar um erro — a tela passa para o estado final certo.
- 2026-12-03 · Login e logout buscam o `today` antes de trocar o usuário e remontam o `ChatScreen` (`key` = id do usuário) — o estado é de outra identidade.
- 2026-12-03 · Testes de componente sem `jest-dom`: asserts com atributos do DOM, para não adicionar dependência.

- 2026-12-03 · Retry do juiz em qualquer `AiUnavailableError`, exceto `budget` (não adianta). Limites `JUDGE_MAX_ATTEMPTS = 2`, `JUDGE_TEMPERATURE = 0.2` e `JUDGE_MAX_OUTPUT_TOKENS = 2000` ficam em `limits.ts`.
- 2026-12-03 · Sessão `completed` devolve a avaliação gravada sem gastar rate limit; o rate limit (5/h por sessão) só conta chamadas que acionam o juiz.
- 2026-12-03 · Juiz falhou duas vezes: 502 `EVALUATION_FAILED`. Avaliar fora de `evaluating`/`evaluation_failed`/`completed`: 409 `SESSION_NOT_ACTIVE`.
- 2026-12-03 · `filterCorrections` compara sem diferenciar maiúsculas e espaços repetidos — o juiz costuma normalizar esses detalhes ao citar o aluno.
- 2026-12-03 · `isSessionOwner` foi para `session.rules.ts` — usado pela sessão e pela avaliação. `toEvaluationDto` em `evaluation.dto.ts`, para o service da sessão não depender do service da avaliação.
- 2026-12-03 · Mock do juiz devolve uma avaliação válida (antes `{}`) — o fluxo completo roda sem chave; o texto avisa que é simulada.
- 2026-12-03 · `modelIdFor` exportado do client (`mock-<role>` no mock) — grava `judge_model` na avaliação sem expor o provider.
- 2026-12-03 · Constraint única com nome explícito `evaluations_session_id_unique` — o padrão do drizzle saía em camelCase.

- 2026-12-03 · Erro na avaliação que não seja `EVALUATION_FAILED` (429, rede) também leva a tela para `evaluation_failed`, com a mensagem do erro — o aluno sempre tem o botão de tentar de novo, e o servidor aceita retry nos dois status.
- 2026-12-03 · Aviso de criar conta no card é só texto (sem botão para abrir o cadastro) — o botão "Entrar" do header já leva ao login e ao cadastro; evita passar o controle de modal para o card.

- 2026-12-03 · `thinkingLevel` por papel (`minimal` na conversa e no guard, `low` no juiz) via `getProviderOptions` em `client.ts`. `CHAT_MAX_OUTPUT_TOKENS` 300 → 400, `JUDGE_MAX_OUTPUT_TOKENS` 2000 → 4000 e o guard 100 → 200 — o raciocínio do Gemini 3.x contava no limite e cortava as respostas. Nível em vez de `thinkingBudget`, porque o `gemini-3.5-flash-lite` recusa `thinkingBudget: 0` (400) e o `gemini-3.8-flash` não tem `minimal`; testado com chamadas diretas à API.
- 2026-12-03 · `finishReason: "length"` em `generateReply` vira `invalid_output`, e a conversa usa o fallback (não 503) — texto cortado nunca é mostrado, e a conversa segue.
- 2026-12-03 · `tsx` como devDependency e `**/*.mts` no `tsconfig` — scripts em `scripts/` são checados pelo typecheck e rodam com `node --import tsx`. Saída de CLI usa `process.stdout.write` (lint proíbe `console.log`).
- 2026-12-03 · Lição: smoke test com mock não valida IA. Mudança de prompt, modelo ou limite exige `npm run ai:smoke` com o provider real.

## Pendências e dúvidas em aberto

- Duas requisições simultâneas de início podem criar duas sessões no mesmo dia (sem índice único). O risco é baixo com o rate limit, mas dá para fechar com um índice único parcial depois.
- `npm audit`: 4 moderadas no esbuild antigo puxado pelo `drizzle-kit` (só dev, afeta o dev server do esbuild, que não usamos) — reavaliar quando o drizzle-kit atualizar.
- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- Opcional: `AI_FALLBACK_MODEL` no `.env` (sem ela, o padrão é `gemini-3.5-flash-lite`). Recomendado `AI_CHAT_MODEL=gemini-3.5-flash-lite`.

- `npm install` (deps novas: `ai`, `@ai-sdk/google`, `tinyld`).
- No `.env` local, atualizar `AI_CHAT_MODEL`, `AI_GUARD_MODEL` e `AI_JUDGE_MODEL` conforme o `.env.example` (só se usar `AI_PROVIDER=google`).
- `npm run db:migrate` (tabela `evaluations`, migration `0003`).
- Opcional: em Settings → Branches, exigir o check "CI / check" para merge em `main`.
