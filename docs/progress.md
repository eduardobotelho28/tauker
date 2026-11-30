# Progresso

## Último bloco

- Bloco: B02 · ci/github-actions
- Data: 2026-11-30
- Feito: workflow `.github/workflows/ci.yml` (PR e push em `main`): npm ci, lint, format:check, typecheck, test e build com `SKIP_ENV_VALIDATION=1` e `AI_PROVIDER=mock`. README ganhou seção de CI.
- Não feito / adiado: nada.
- Verificar no PR: o job "CI / check" roda e fica verde no próprio PR.

## Próximo

- Bloco: B03 · chore/env-and-database
- Atenção: o teste placeholder (`src/config/limits.test.ts`) deve sair quando houver testes reais. As envs `SKIP_ENV_VALIDATION`/`AI_PROVIDER` já estão no CI; se o `env.ts` exigir mais algo no build, ajustar o workflow.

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

## Pendências e dúvidas em aberto

- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- Opcional: em Settings → Branches, exigir o check "CI / check" para merge em `main`.
