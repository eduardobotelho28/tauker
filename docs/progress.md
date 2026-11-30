# Progresso

## Último bloco

- Bloco: B08 · feat/auth-frontend
- Data: 2026-11-30
- Feito: `auth-client.ts` (signUp/signIn/signOut tipados, erros em pt-BR); modais "Entrar" e "Criar conta" com validação Zod e `timezone` do navegador; `page.tsx` lê o usuário no servidor (dentro de `<Suspense>`); header logado com menu "Sair" e "Histórico"; `docs/security.md`.
- Não feito / adiado: nada do bloco.
- Verificar no PR: cadastro e login pela UI; erros em pt-BR (email repetido, senha errada, 4 logins errados → "Muitas tentativas"); recarregar mantém login; "Sair" volta ao anônimo sem reload; Enter envia e foco cai no primeiro campo.

## Próximo

- Bloco: B09 · feat/session-domain
- Atenção: usuário no servidor via `getCurrentUser()`; `IP_HASH_SALT` + `hashIp()` em `lib/identity`. `page.tsx` lê dados de request dentro de `<Suspense>` (exigência do `cacheComponents`) — novos dados de request (ex.: sessão de hoje) entram no mesmo componente `AppWithUser`. Modais: `ModalPropsMap` + `useModalContent` em `ModalProvider.tsx`. Testes de componente: `// @vitest-environment jsdom` + `afterEach(cleanup)`; stub de `showModal` em `Modal.test.tsx`.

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
- 2026-11-30 · `page.tsx` envolve a leitura do usuário em `<Suspense fallback={null}>` — com `cacheComponents`, ler headers fora de Suspense quebra o build; o app inteiro depende do usuário, então entra de uma vez.
- 2026-11-30 · `getCurrentUser()` faz `await headers()` antes de `getAuth()` — no prerender o Next interrompe em `headers()`; ler o env antes quebrava o build do CI (que roda sem `.env`). Para checar local, rode o build com o `.env` fora do lugar.
- 2026-11-30 · Modal ativo remontado por nome (`key`) — troca login ↔ cadastro reaplica o `autoFocus` no primeiro campo.
- 2026-11-30 · Limites de senha (8–128) e nome (80) em `config/limits.ts`, usados pelo Zod do cliente e pelo Better Auth.

## Pendências e dúvidas em aberto

- `npm audit`: 4 moderadas no esbuild antigo puxado pelo `drizzle-kit` (só dev, afeta o dev server do esbuild, que não usamos) — reavaliar quando o drizzle-kit atualizar.
- No Windows, o Vitest falha se o terminal estiver em `c:\` minúsculo (padrão do VS Code). Rodar a partir de `C:\` — documentado no README.

## Ações manuais necessárias

- `npm install` e `npm run db:migrate` (tabelas do auth) após o merge.
- Opcional: em Settings → Branches, exigir o check "CI / check" para merge em `main`.
