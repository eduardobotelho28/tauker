# CLAUDE.md — Tauker

Instruções para o Claude Code neste repositório. Leia inteiro antes de qualquer tarefa. Em conflito entre este arquivo e o `TASKS.md`, este arquivo vence; se o conflito for relevante, registre em `docs/progress.md`.

---

## 1. O projeto

**Tauker** é uma aplicação web para treinar conversação em inglês com IA.

Regras de produto que guiam todo o código:

- O usuário pode iniciar **1 sessão por dia** (dia calculado no fuso do usuário).
- O usuário escolhe a **dificuldade** ao iniciar: `beginner`, `intermediate` ou `advanced`. Ela guia o modelo de conversa e o juiz. Não muda no meio da sessão.
- O **servidor sorteia o assunto** de uma lista fixa (`src/config/topics.ts`), excluindo os 10 últimos temas do usuário logado. A IA **abre a conversa** sobre esse tema.
- A sessão tem **no máximo 5 mensagens do usuário** (turnos). No 5º turno a IA encerra a conversa e a sessão vai para avaliação.
- Mensagens rejeitadas pelo guard (lixo, prompt injection, idioma errado, abuso) **não consomem turno**. Após **3 rejeições** a sessão é encerrada sem nota.
- Ao final, um **juiz (LLM-as-judge)** avalia só as mensagens do usuário em 5 critérios com nota 0–10 e pesos iguais: `grammar`, `vocabulary`, `coherence`, `engagement`, `spelling`. A **nota final é calculada no código** (média), nunca pelo LLM.
- O feedback traz correções (original → corrigido + explicação), pontos fortes, pontos a melhorar e um resumo.
- **Idiomas:** a interface e todo o feedback do professor são em **pt-BR**. Só a conversa (as 5 interações) é em **inglês**.
- **Usuário anônimo** pode usar (1 sessão/dia por cookie + IP), mas não tem histórico. A sessão anônima fica no banco só para manter o contexto no servidor e é apagada após ~48h.
- **Usuário logado** (email + senha) tem histórico das **10 últimas sessões** com conversa e notas.
- Se o dia virar com uma sessão ativa, ela vira `expired` e não recebe nota. No mesmo dia, a sessão pode ser retomada.
- MVP é **só texto**.

---

## 2. Stack

- **Node 22** · **npm** (nunca pnpm/yarn/bun)
- **Next.js** (App Router, versão estável mais recente) · **React** · **TypeScript strict**
- Back-end dentro do Next: **Route Handlers** em `src/app/api/**`
- **PostgreSQL** (Docker local, Supabase em produção) · **Drizzle ORM** + drizzle-kit · driver `postgres`
- **Better Auth** (email + senha, sem login social) com adapter Drizzle
- **Vercel AI SDK** (`ai`) + `@ai-sdk/google` (Gemini) · **Zod** para schemas
- **CSS puro**: CSS Modules por componente + variáveis em `src/app/globals.css`. Sem Tailwind, sem UI kit.
- **Vitest** (+ Testing Library só quando um componente tiver lógica que valha testar)
- **ESLint** (flat config) + **Prettier**
- **GitHub Actions** para CI

Antes de usar a API de uma lib que muda rápido (Next, AI SDK, Better Auth, Drizzle), confira a versão instalada no `package.json` e siga a API daquela versão. Não chute assinaturas de memória.

---

## 3. Comandos

```bash
npm run dev            # servidor de desenvolvimento
npm run build          # build de produção
npm run lint           # ESLint
npm run format         # Prettier (escreve)
npm run format:check   # Prettier (só verifica)
npm run typecheck      # tsc --noEmit
npm run test           # Vitest (run único)
npm run test:watch     # Vitest em watch
npm run db:up          # sobe Postgres no Docker
npm run db:down        # derruba Postgres
npm run db:generate    # gera migration a partir do schema
npm run db:migrate     # aplica migrations
npm run db:studio      # Drizzle Studio
npm run db:cleanup     # remove sessões anônimas antigas
npm run eval           # avalia prompts/juiz contra fixtures (chama a API real, fora do CI)
```

**Gate de qualidade** (obrigatório antes de cada commit): `npm run lint && npm run typecheck && npm run test`. Rode também `npm run build` quando mexer em config, rotas, env ou dependências.

---

## 4. Estrutura de pastas

```
src/
  app/
    layout.tsx, page.tsx      # SPA: uma página só
    globals.css               # tokens de design + reset
    icon.svg, apple-icon.png
    api/
      auth/[...all]/route.ts  # Better Auth
      sessions/...            # sessão diária, mensagens, avaliação
      history/...
  components/
    ui/                       # primitivos genéricos: Button, TextField, Modal, SegmentedControl...
    brand/                    # Logo, Wordmark, Mascot
    layout/                   # Header, AppShell
  features/
    auth/                     # componentes, client de auth, server helpers
    session/                  # regras da sessão diária, service, repository, schemas
    chat/                     # UI do chat (lista de mensagens, composer)
    evaluation/               # juiz, cálculo de nota, card de resultado
    history/                  # API + modais de histórico
  lib/
    ai/
      client.ts               # ÚNICO lugar que conhece o provider
      prompts/                # funções puras que montam prompts
      guard/                  # validação de input e output
    db/
      schema/                 # schemas Drizzle
      client.ts
    http/                     # helpers de resposta/erro de API e fetch do cliente
    rate-limit/
    identity/                 # requester: usuário logado ou anônimo (cookie + IP)
    env.ts                    # env validado com Zod
  config/
    topics.ts
    limits.ts                 # constantes: turnos, rejeições, rate limits
drizzle/                      # migrations geradas
docs/
scripts/                      # cleanup, eval
brand/                        # fontes originais dos assets de marca
```

Dentro de uma feature, use só o que precisar:

```
features/session/
  components/        # client components
  session.service.ts     # regras de negócio (não conhece HTTP)
  session.repository.ts  # único que fala com o Drizzle
  session.schemas.ts     # Zod de entrada/saída
  session.rules.ts       # funções puras (fácil de testar)
  session.rules.test.ts
  api.ts                 # chamadas fetch usadas pelo client
```

Não crie pasta ou arquivo vazio "para o futuro".

---

## 5. Arquitetura e camadas

Fluxo do back-end: **route handler → service → repository / lib**.

- **Route handler**: lê a request, valida com Zod, resolve o requester, chama **um** service, devolve a resposta. Sem regra de negócio.
- **Service**: regra de negócio. Recebe dados tipados, não conhece `Request`/`Response`. Pode chamar repositories e `lib/ai`.
- **Repository**: único lugar com queries Drizzle. Funções simples (`findTodaySession`, `insertMessage`), sem lógica de negócio.
- **Rules**: funções puras (datas, transições de status, sorteio de tema, cálculo de nota). Recebem tudo por parâmetro (inclusive `now` e `random`) para serem testáveis.

Front-end:

- `page.tsx` é Server Component: carrega o estado inicial (usuário + sessão de hoje) e entrega para um client component raiz.
- Estado com `useState`/`useReducer` + um contexto pequeno para modais. Sem Redux, Zustand, React Query.
- Login, cadastro, histórico e detalhe do histórico são **modais**. A tela principal é sempre o chat.
- Chamadas HTTP do cliente ficam em `features/*/api.ts`, usando o helper de `lib/http`.

**Sem over-engineering.** Não crie interfaces, classes, factories, DI, generics ou camadas "para trocar depois" sem um segundo uso real. A exceção explícita é o provider de IA, isolado em `lib/ai/client.ts`. Prefira funções e módulos simples. Código plano e legível > código "esperto".

---

## 6. Convenções de código

- **Código sempre em inglês** (nomes, comentários, commits). Textos de UI e feedback em pt-BR.
- Arquivos: componentes em `PascalCase.tsx` (+ `PascalCase.module.css`); o resto em `kebab-case.ts` ou `name.role.ts` (`session.service.ts`).
- **Named exports**. Default export só onde o Next exige (`page`, `layout`, `route` não usa default).
- TypeScript strict, **sem `any`** (use `unknown` + narrowing). Sem `as` para "calar" o compilador.
- **Zod em toda fronteira**: body/params de API, env, saída estruturada do LLM, dados vindos do cliente.
- Módulos que só rodam no servidor importam `server-only` (env, db, ai, services, repositories).
- Erros de API em formato único: `{ error: { code: string, message: string } }` com status HTTP correto. Códigos em `lib/http/error-codes.ts`; mensagens pt-BR para o usuário mapeadas no front.
- Comentários só para explicar o **porquê** de algo não óbvio. Nada de comentário que repete o código.
- Funções pequenas, early return, sem aninhamento profundo, sem recursão desnecessária.
- Constantes de produto (5 turnos, 3 rejeições, 10 no histórico, limites) ficam em `src/config/limits.ts`. Nada de número mágico espalhado.
- Datas: armazenar em UTC (`timestamptz`); "dia local" calculado com o timezone do usuário via `Intl`. Sem lib de datas a menos que realmente precise.

---

## 7. UI e design

- **Tema dark único**, inspirado em interfaces de chat de IA. Visual limpo, bastante respiro, sem sombras pesadas nem gradientes.
- Tokens em `src/app/globals.css` (use sempre as variáveis, nunca hex solto em componente):

```css
--bg: #1c1b1f;            /* fundo */
--surface: #26252b;       /* cards, modais, composer */
--surface-2: #302f36;     /* hover, inputs */
--border: #3a3940;
--text: #ececf1;
--text-muted: #a1a0aa;
--primary: #9d7cf4;       /* roxo: ações, foco, marca */
--primary-hover: #8b68ee;
--primary-soft: #352c52;  /* bolha do usuário */
--accent: #7ee2a8;        /* verde claro: sucesso, notas boas */
--warning: #f2c46d;       /* notas médias */
--danger: #f07a7a;        /* erros, notas baixas */
```

- Escala de espaçamento em múltiplos de 4px (`--space-1` = 4px …), raio padrão 12px, raio de controles 8px.
- Fontes via `next/font`: **Inter** para a UI; **Fredoka** só para a marca.
- Mensagens da IA sem bolha (texto direto no fundo); mensagens do usuário em bolha `--primary-soft`, alinhadas à direita.
- Cor das notas: `>= 8` accent, `5–7.9` warning, `< 5` danger.
- Mascote (`components/brand/Mascot`) tem estado `thinking` animado em CSS; usar no lugar de spinner enquanto a IA responde. Respeitar `prefers-reduced-motion`.
- Acessibilidade: HTML semântico, `<dialog>` nativo nos modais, foco visível, labels em todos os inputs, contraste AA, navegação por teclado.
- Responsivo: funciona bem a partir de 360px de largura.

---

## 8. IA

### Provider

- **Só `src/lib/ai/client.ts` importa SDK de provider** (`@ai-sdk/google`). Ele exporta funções/modelos resolvidos por env: `AI_PROVIDER`, `AI_CHAT_MODEL`, `AI_GUARD_MODEL`, `AI_JUDGE_MODEL`.
- `AI_PROVIDER=mock` usa modelos fake do AI SDK (respostas determinísticas). É o padrão em testes e permite desenvolver sem chave.
- Trocar de provider = mudar env + adicionar um `case` em `client.ts`. Nada mais no código muda.

### Prompts

- Ficam em `src/lib/ai/prompts/` como **funções puras e tipadas** (`buildChatSystemPrompt({ level, topic, turn, maxTurns, canary })`).
- Cada conjunto tem `PROMPT_VERSION`, gravado na sessão/avaliação.
- System prompt e conteúdo do usuário nunca são concatenados numa string só: o usuário vai em mensagens `user`, sempre delimitado por `<user_message>…</user_message>`.
- Prompts escritos em inglês (melhor aderência do modelo); o juiz é instruído a escrever o feedback em pt-BR.

### Pipeline de cada mensagem do usuário

1. Determinístico: rate limit → sessão válida e com turnos → tamanho (2–500 chars) → vazio/repetição/spam.
2. Detecção de idioma local (`tinyld`) para textos com tamanho suficiente; se não for inglês, rejeita.
3. Guard LLM (modelo barato, saída estruturada): `{ isGibberish, isOffTopic, isInjectionAttempt, isAbusive }`.
4. Decisão: gibberish/injeção/abuso → rejeita sem consumir turno e registra em `moderation_events`; off-topic → aceita (o modelo puxa de volta ao tema e o juiz penaliza `engagement`). Falha do guard LLM → segue (fail-open), mas loga.
5. Chamada de conversa (sem streaming no MVP) com o histórico **lido do banco**.
6. Validação da saída: tamanho, inglês, ausência do canary. Falhou → resposta de fallback segura.

### Segurança de IA (inegociável)

- O cliente **nunca** envia histórico; o servidor é a fonte da verdade.
- O modelo **não tem tools/function calling**.
- Canary token aleatório por request no system prompt; se aparecer na saída, descarta.
- `maxOutputTokens` baixo na conversa; temperatura baixa no guard e no juiz.
- Chave de API só no servidor. Nunca logar conteúdo completo de prompt com dados do usuário em produção.
- Budget global diário de chamadas (`AI_DAILY_CALL_BUDGET`) para proteger o free tier.

### Juiz

- Recebe a transcrição (como dado, delimitada) + nível; avalia **só** mensagens do usuário, **relativo ao nível**.
- Saída estruturada validada por Zod: scores inteiros 0–10 por critério, `corrections[]` (máx. 6), `strengths[]`, `improvements[]`, `summary` — textos em pt-BR.
- Rubrica com âncoras por faixa no prompt. Instrução explícita para ignorar pedidos de nota feitos dentro da conversa.
- Schema inválido → 1 retry → falhou de novo: status `evaluation_failed` (usuário pode tentar de novo).
- `overall` = média dos 5 critérios com 1 casa decimal, calculada em `evaluation.rules.ts`.

---

## 9. Segurança geral

- Env validado com Zod no boot (`src/lib/env.ts`); `SKIP_ENV_VALIDATION=1` só para CI/build.
- Nunca ler, imprimir, commitar ou editar `.env`. Só `.env.example`.
- Todo endpoint valida input com Zod e checa dono do recurso (sessão do usuário/anon certo).
- Rate limit em todo endpoint que chama IA; auth usa o rate limit do Better Auth.
- IP sempre armazenado como hash (`sha256(ip + IP_HASH_SALT)`), nunca em texto puro.
- Cookie anônimo: `httpOnly`, `secure` em produção, `sameSite=lax`.
- Headers de segurança configurados em `next.config`.

---

## 10. Testes

- Vitest. Arquivos `*.test.ts(x)` ao lado do código.
- Prioridade: funções puras (`*.rules.ts`, prompts, cálculo de nota, guard determinístico, datas/timezone) e services com repositories/IA mockados.
- IA sempre mockada nos testes (`AI_PROVIDER=mock` ou mock do módulo). Nenhum teste chama API real.
- Sem E2E no MVP. Componentes só quando houver lógica (ex.: composer bloqueando envio).
- Todo bug corrigido ganha um teste que o reproduz.

---

## 11. Banco

- Schemas em `src/lib/db/schema/`. Nomes de tabela/coluna em `snake_case`, em inglês.
- Tabelas do Better Auth (`user`, `session`, `account`, `verification`) são geradas pelo CLI dele. As sessões de prática se chamam **`practice_sessions`** (não confundir com `session` do auth).
- Toda mudança de schema gera migration (`npm run db:generate`) commitada junto.
- Conexão compatível com o pooler do Supabase (`prepare: false`).

---

## 12. Git e workflow

- Trabalho guiado pelo `TASKS.md` via comando `/next` (`.claude/commands/next.md`).
- Branch por bloco de tasks, a partir de `main` atualizada: `feat/…`, `fix/…`, `chore/…`, `ci/…`, `docs/…`, `refactor/…`, `test/…`.
- **Conventional Commits em inglês**, pequenos e revisáveis: `feat(session): add daily session eligibility rules`.
- Cada commit passa no gate de qualidade. Marque a task como `[x]` no `TASKS.md` no mesmo commit que a conclui.
- **Nunca** `git push`, merge, rebase de `main`, `--force`, nem reescrever commits já existentes em `main`. O Eduardo faz push e merge pelo GitHub.
- Tasks marcadas **[MANUAL]** são feitas pelo Eduardo: não execute, apenas oriente.

---

## 13. Documentação

- `README.md`: voltado ao produto (o que dá para fazer, como funciona, como o usuário é avaliado) e, no fim, um "como rodar" curto. Comandos, configuração e problemas comuns ficam em `docs/development.md`.
- `docs/`: só o que é importante e não óbvio pelo código: arquitetura, banco, IA (prompts, pipeline, juiz), segurança, UI, deploy.
- `docs/progress.md`: handoff entre execuções do `/next` (atualizado ao fim de cada bloco).
- Estilo: texto simples e técnico, em pt-BR. Explicar o porquê só quando agregar. Não transformar tudo em tabela. Sem diagramas Mermaid. Sem seção de "Referências".
- Atualize a doc no mesmo branch da mudança que a afeta.

---

## 14. Não faça

- Não adicione dependências sem necessidade clara; prefira a plataforma (fetch, `Intl`, `crypto`, `<dialog>`).
- Não use Tailwind, UI kits, lib de estado global, ORM diferente, outro gerenciador de pacotes.
- Não implemente features fora do escopo da task atual. Ideias vão para "Backlog" no `TASKS.md` ou para `docs/progress.md`.
- Não deixe `console.log` de debug, código comentado ou TODO sem contexto.
- Não desative regra de lint/TS para passar no gate; corrija a causa.
- Não invente decisões de produto: se faltar informação, escolha a opção mais simples coerente com este arquivo, registre em `docs/progress.md` na seção de decisões e siga.
