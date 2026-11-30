# Progresso

## Último bloco

- Bloco: B07 · feat/auth-backend
- Data: 2026-11-30
- Feito: Better Auth 1.7 (email + senha, mín. 8, sem verificação/reset, campos `timezone` e `preferredLevel`, rate limit no banco); schema via CLI + migration `0000`; rota `/api/auth/[...all]`; `getCurrentUser()`; IP só como hash na sessão e no rate limit.
- Não feito / adiado: nada do bloco. Limpeza de linhas antigas de `rate_limit` fica para o `db:cleanup`.
- Verificar no PR: fluxo por curl descrito no PR (cadastro, login, get-session, logout, 429 após 3 logins errados).

## Próximo

- Bloco: B08 · feat/auth-frontend
- Atenção: auth no servidor via `getAuth()` (lazy) e `getCurrentUser()` em `features/auth/auth.server.ts`. Opções puras do auth em `auth.options.ts` (o cliente pode precisar inferir os campos extras do usuário dali). Rate limit do login: 3 tentativas a cada 10s por IP (regra padrão do Better Auth). Testes de componente: `// @vitest-environment jsdom` + `afterEach(cleanup)`; stub de `showModal` em `Modal.test.tsx`. Novos modais: `ModalPropsMap` + `renderModal`.

## Decisões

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
- 2026-11-30 · Modelos e `AI_DAILY_CALL_BUDGET` obrigatórios no env, sem default no código — valores ficam no `.env.example` (Gemini 2.5 Flash/Flash-Lite, 500 chamadas/dia). Chave Google vazia conta como ausente.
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

## Pendências e dúvidas em aberto

- `npm audit`: 4 moderadas no esbuild antigo puxado pelo `drizzle-kit` (só dev, afeta o dev server do esbuild, que não usamos) — reavaliar quando o drizzle-kit atualizar.
- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- `npm install` e `npm run db:migrate` (tabelas do auth) após o merge.

- Opcional: em Settings → Branches, exigir o check "CI / check" para merge em `main`.
