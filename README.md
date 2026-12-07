# Tauker

Aplicação web para treinar conversação em inglês com IA. Uma sessão por dia: você escolhe a dificuldade, a IA puxa um assunto e conversa com você por até 5 mensagens. No fim, um professor virtual dá nota e feedback em português.

## Pré-requisitos

- Node 22 (veja `.nvmrc`) e npm
- Docker (Postgres local)
- Git

## Como rodar

```bash
git clone https://github.com/eduardobotelho28/tauker.git
cd tauker
npm install
cp .env.example .env   # valores de dev; AI_PROVIDER=mock não precisa de chave
npm run db:up
npm run db:migrate
npm run dev
```

Abra http://localhost:3000.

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
npm run db:studio      # Drizzle Studio
npm run db:cleanup     # apaga sessões anônimas com mais de 48h e janelas de rate limit vencidas
npm run auth:generate  # regenera o schema do Better Auth
npm run ai:smoke       # testa prompts contra o provider real (usa o .env e o budget)
npm run eval           # mede guard e juiz contra fixtures (API real, fora do CI)
```

Antes de cada commit: `npm run lint && npm run typecheck && npm run test`.

No Windows, rode os comandos com o caminho do projeto começando com `C:\` maiúsculo. Se o terminal abrir em `c:\` (padrão do VS Code), o Vitest carrega o próprio módulo duas vezes e a suíte falha com `Cannot read properties of undefined (reading 'config')`.

## CI

O GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) roda em todo pull request e em push para `main`: `npm ci`, lint, format:check, typecheck, test e build (com `SKIP_ENV_VALIDATION=1` e `AI_PROVIDER=mock`, sem chaves reais).

## Documentação

Veja [docs/README.md](docs/README.md).
