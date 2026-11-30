# Progresso

## Último bloco

- Bloco: B06 · feat/app-shell
- Data: 2026-11-30
- Feito: `AppShell` + `Header` (logo, "Histórico", "Entrar"); client root `features/app/App.tsx`; `ModalProvider` com um modal por vez, ESC e retorno de foco; estado vazio do chat com mascote, boas-vindas e dificuldade lembrada em `localStorage`; `docs/architecture.md`. Teste placeholder removido.
- Não feito / adiado: botão "Iniciar sessão de hoje" sem ação (vem com o domínio de sessão); `AppShell` aceita `footer` para o composer, ainda sem uso.
- Verificar no PR: layout em 360px e desktop sem scroll horizontal; modais do header abrem, ESC fecha e o foco volta ao botão; dificuldade persiste ao recarregar.

## Próximo

- Bloco: B07 · feat/auth-backend
- Atenção: env via `getEnv()`, banco via `getDb()`, novas tabelas exportadas em `src/lib/db/schema/index.ts`. Testes de componente: `// @vitest-environment jsdom` + `afterEach(cleanup)`; jsdom não implementa `showModal` (stub em `Modal.test.tsx`). Novos modais: `ModalPropsMap` + `renderModal` em `ModalProvider.tsx`. Tipo `Difficulty` está em `features/session/difficulty.ts`.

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

## Pendências e dúvidas em aberto

- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- `npm install`, `cp .env.example .env`, `npm run db:up` e `npm run db:migrate` após o merge.
- Opcional: em Settings → Branches, exigir o check "CI / check" para merge em `main`.
