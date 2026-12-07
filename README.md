# Tauker

Aplicação web para treinar conversação em inglês com IA. Uma sessão por dia: você escolhe a dificuldade, a IA puxa um assunto e conversa com você por até 5 mensagens. No fim, um professor virtual dá nota e feedback em português.

![Tela inicial do Tauker](docs/assets/home.png)

## Funcionalidades

- **Uma conversa por dia**, contada no fuso do usuário. A sessão do dia pode ser retomada; se o dia virar no meio, ela expira sem nota.
- **Três níveis** (iniciante, intermediário e avançado), que guiam tanto a conversa quanto a avaliação.
- **Assunto sorteado pelo servidor** de uma lista fixa, sem repetir os 10 últimos de quem está logado. A IA abre a conversa.
- **Até 5 mensagens do aluno.** Mensagens em português, sem sentido, ofensivas ou com tentativa de mudar as regras são recusadas sem gastar turno; 3 recusas encerram a sessão.
- **Avaliação por um juiz (LLM)** em 5 critérios de 0 a 10: gramática, vocabulário, coerência, engajamento e ortografia. A nota final é a média, calculada no código. O feedback traz correções, pontos fortes, pontos a melhorar e um resumo, tudo em português.
- **Uso anônimo** (1 sessão por dia, sem histórico) ou **com conta** (email e senha), que guarda as 10 últimas sessões com conversa e nota.

![Resultado de uma sessão no modo mock](docs/assets/result-mock.png)

_Resultado de uma sessão no modo mock: as respostas do tutor e a avaliação são fixas. Com o Gemini, o tutor reage a cada mensagem e o feedback é escrito para a conversa._

## Stack

Next.js (App Router) com React e TypeScript, back-end em Route Handlers. PostgreSQL com Drizzle ORM, autenticação com Better Auth, IA pelo Vercel AI SDK com Gemini, validação com Zod. CSS Modules sem framework de UI. Testes com Vitest e CI no GitHub Actions.

## Pré-requisitos

- Node 22 (veja `.nvmrc`) e npm
- Docker (Postgres local)
- Git

## Como rodar

```bash
git clone https://github.com/eduardobotelho28/tauker.git
cd tauker
npm install
cp .env.example .env
npm run db:up
npm run db:migrate
npm run dev
```

Abra http://localhost:3000. O `.env` copiado já funciona para desenvolvimento local, no modo mock.

### Modo mock (sem chave de IA)

Com `AI_PROVIDER=mock` (o padrão do `.env.example`), a IA é simulada: a conversa, o guard e o juiz devolvem respostas fixas e determinísticas. Dá para usar o app inteiro (sessão, recusas, avaliação, conta e histórico) sem chave e sem custo. Os testes também rodam nesse modo.

### Com o Gemini

1. Crie uma chave de API no [Google AI Studio](https://aistudio.google.com/apikey).
2. No `.env`, defina `AI_PROVIDER=google` e `GOOGLE_GENERATIVE_AI_API_KEY=<sua chave>`.
3. Confira os modelos em `AI_CHAT_MODEL`, `AI_GUARD_MODEL` e `AI_JUDGE_MODEL` e os limites do free tier na sua conta. `AI_DAILY_CALL_BUDGET` limita as chamadas por dia.
4. Rode `npm run ai:smoke` para conferir conversa, guard e juiz antes de abrir o navegador.

Se o Google devolver "high demand" (503), o app tenta de novo e pode usar o modelo de `AI_FALLBACK_MODEL`. Detalhes em [docs/ai.md](docs/ai.md).

## Comandos

```bash
npm run dev            # servidor de desenvolvimento
npm run build          # build de produção
npm run start          # serve o build de produção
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
npm run db:migrate:prod # aplica migrations em produção (usa .env.migrate, ver docs/database.md)
npm run db:studio      # Drizzle Studio
npm run db:cleanup     # apaga sessões anônimas com mais de 48h e janelas de rate limit vencidas
npm run auth:generate  # regenera o schema do Better Auth
npm run ai:smoke       # testa prompts contra o provider real (usa o .env e o budget)
npm run eval           # mede guard e juiz contra fixtures (API real, fora do CI)
```

Antes de cada commit: `npm run lint && npm run typecheck && npm run test`.

No Windows, rode os comandos com o caminho do projeto começando com `C:\` maiúsculo. Se o terminal abrir em `c:\` (padrão do VS Code), o Vitest carrega o próprio módulo duas vezes e a suíte falha com `Cannot read properties of undefined (reading 'config')`.

## Problemas comuns

- **"Você já fez a sessão de hoje"** logo na primeira vez: o limite diário também vale por IP. Se você já testou como anônimo hoje, use outra conta ou espere o dia virar.
- **"O professor está indisponível"** com `AI_PROVIDER=google`: chave inválida, cota do free tier esgotada ou o modelo sobrecarregado. O terminal do `npm run dev` mostra o motivo nas linhas `ai_call_failed`.
- **Erro de conexão com o banco:** confira se o container subiu (`npm run db:up`) e se as migrations foram aplicadas (`npm run db:migrate`).

## CI

O GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) roda em todo pull request e em push para `main`: `npm ci`, lint, format:check, typecheck, test e build (com `SKIP_ENV_VALIDATION=1` e `AI_PROVIDER=mock`, sem chaves reais).

## Documentação

Arquitetura, banco, IA, segurança, API e UI estão em [docs/](docs/README.md).
