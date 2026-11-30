# Progresso

## Último bloco

- Bloco: B03 · chore/env-and-database
- Data: 2026-11-30
- Feito: `src/lib/env.ts` (Zod, `getEnv()` lazy) + checagem no boot via `src/instrumentation.ts`; `.env.example`; Postgres 16 no docker-compose com healthcheck; Drizzle (config, `getDb()` com `prepare: false`, scripts `db:*`); `docs/database.md`.
- Não feito / adiado: nenhuma tabela de domínio (vem nos próximos blocos).
- Verificar no PR: `npm run db:up` fica healthy; `npm run db:migrate` roda; `npm run db:studio` abre; `npm run dev` sem `.env` falha listando as variáveis.

## Próximo

- Bloco: B04 · feat/design-system
- Atenção: código server lê env via `getEnv()` (não existe `env` exportado). Banco via `getDb()`. Novas tabelas: exportar em `src/lib/db/schema/index.ts`. O teste placeholder (`src/config/limits.test.ts`) ainda deve sair quando houver testes reais.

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

## Pendências e dúvidas em aberto

- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- `npm install`, `cp .env.example .env`, `npm run db:up` e `npm run db:migrate` após o merge.
- Opcional: em Settings → Branches, exigir o check "CI / check" para merge em `main`.
