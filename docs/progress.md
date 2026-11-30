# Progresso

## Último bloco

- Bloco: B01 · chore/project-setup
- Data: 2026-11-30
- Feito: app Next.js 16.4 criado sem conteúdo de template (página mínima "Tauker"); TypeScript strict com flags extras; ESLint flat + Prettier + editorconfig; Vitest com alias `@/*` e teste placeholder; README e docs iniciais.
- Não feito / adiado: nenhuma pasta da estrutura foi criada além de `src/app` e `src/config`, porque o B02 (CI) não usa nenhuma.
- Verificar no PR: `npm run dev` renderiza "Tauker" em `/`.

## Próximo

- Bloco: B02 · ci/github-actions
- Atenção: o teste placeholder (`src/config/limits.test.ts`) deve sair quando houver testes reais.

## Decisões

- 2026-11-30 · `AGENTS.md` (gerado pelo `next dev` 16) fica commitado — o `next dev` o recria a cada execução e sujaria o working tree.
- 2026-11-30 · Mantidos `cacheComponents` e `partialPrefetching` do template do Next 16 — são o padrão atual do create-next-app.
- 2026-11-30 · `@types/node` em `^22` (template vinha com `^20`) — alinha com Node 22 e resolve peer do Vitest 5.
- 2026-11-30 · Config do Vitest em `vitest.config.mts` — o `package.json` não é `type: module`.
- 2026-11-30 · `.gitattributes` com `eol=lf` — evita a conversão CRLF no Windows e diffs ruidosos.
- 2026-11-30 · Prettier ignora `CLAUDE.md`, `.claude/` e `brand/` — arquivos de instrução e assets mantidos como escritos.
- 2026-11-30 · Testing Library e jsdom já instalados; teste de componente ativa com `// @vitest-environment jsdom`.

## Pendências e dúvidas em aberto

- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- `npm install` após o merge.
