# Banco de dados

PostgreSQL 16 com Drizzle ORM (driver `postgres`). Local roda no Docker; em produção, Supabase.

## Subir o banco local

```bash
npm run db:up     # sobe o container e espera o healthcheck
npm run db:down   # derruba (os dados ficam no volume `tauker-db`)
```

Credenciais de dev: usuário, senha e banco `tauker`, porta 5432. É o `DATABASE_URL` que já vem no `.env.example`.

Para zerar o banco: `docker compose down -v` (apaga o volume).

## Migrations

O fluxo é sempre schema → migration gerada → migration aplicada:

1. Altere ou crie tabelas em `src/lib/db/schema/` e exporte no `index.ts`.
2. `npm run db:generate` gera o SQL em `drizzle/`.
3. Revise o SQL gerado e `npm run db:migrate` para aplicar.
4. Commite o schema e a pasta `drizzle/` juntos.

`npm run db:studio` abre o Drizzle Studio para inspecionar os dados.

O `drizzle-kit` roda fora do Next, então `drizzle.config.ts` carrega o `.env` com `process.loadEnvFile()`. Sem `.env`, usa as variáveis do shell.

## Convenções

- Tabelas e colunas em inglês e `snake_case`. No TypeScript as colunas são `camelCase`; o Drizzle converte (`casing: "snake_case"`).
- Datas em `timestamptz` (UTC). O "dia local" do usuário é calculado no código.
- As tabelas do Better Auth (`user`, `session`, `account`, `verification`) são geradas pelo CLI dele. As sessões de prática ficam em `practice_sessions`. As avaliações ficam em `evaluations`, uma por sessão (`session_id` único, cascade), com as 5 notas, a média (`numeric(3,1)`) e o feedback em `jsonb`.
- Queries só nos `*.repository.ts`. O acesso ao banco é via `getDb()` de `src/lib/db/client.ts`, que é `server-only`.

## Tabelas do Better Auth

`user`, `session`, `account`, `verification` e `rate_limit` ficam em `src/lib/db/schema/auth.ts`, gerado pelo CLI do Better Auth:

```bash
npm run auth:generate   # reescreve src/lib/db/schema/auth.ts
npm run db:generate     # gera a migration
```

O CLI não carrega módulos `server-only`, então ele lê `auth.cli.ts` (na raiz), que monta o Better Auth só com as opções puras de `src/features/auth/auth.options.ts`. Depois de regenerar, troque os `timestamp(...)` por `timestamp(..., { withTimezone: true })`: o CLI gera sem timezone e o projeto usa `timestamptz`.

O usuário tem dois campos extras: `timezone` (opcional) e `preferred_level` (`beginner` por padrão).

Os temas favoritos ficam fora das tabelas do Better Auth, em `user_interests` (`src/lib/db/schema/interests.ts`): uma linha por par `(user_id, interest_id)`, com chave primária composta e `on delete cascade`. `interest_id` é um enum Postgres gerado a partir de `INTEREST_IDS`; um interesse novo exige migration. Salvar troca a seleção inteira numa transação.

IPs nunca ficam em texto puro: `session.ip_address` e a parte de IP das chaves de `rate_limit` guardam `sha256(ip + IP_HASH_SALT)`. O rate limit do auth usa janela fixa, com o início da janela em `last_request`.

## Rate limit da aplicação

`rate_limits` guarda um contador por chave e janela (`key` + `window_start` como PK). A chave diz o propósito e o dono (`message:user:<id>`, `session-start:<ipHash>`, `ai:global:2026-12-03`). É separada da `rate_limit` do Better Auth, que só cobre as rotas de auth.

## Supabase

Em produção, o app usa a connection string do pooler do Supabase (modo transaction, porta 6543) em `DATABASE_URL`. O pooler não suporta prepared statements, por isso o client usa `prepare: false`.

Migrations não rodam pelo pooler: precisam da conexão direta (porta 5432).

## Migrations em produção

`npm run db:migrate:prod` aplica as migrations commitadas em `drizzle/` no banco de produção. A URL vem de `MIGRATION_DATABASE_URL`, num arquivo `.env.migrate` na raiz do projeto, que fica fora do git pela regra `.env*`:

```
MIGRATION_DATABASE_URL=postgresql://postgres:<senha>@db.<projeto>.supabase.co:5432/postgres
```

O nome do arquivo é próprio de propósito: o Next carrega `.env.production*` sozinho, e uma URL de produção ali poderia acabar no app local.

Antes de conectar, o script (`scripts/migrate/`) confere que a URL é Postgres, que não aponta para esta máquina e que não é o pooler. Ele imprime só o host, nunca a senha, e roda o `drizzle-kit migrate` com essa URL.

Quando rodar:

- na primeira vez, para criar as tabelas no Supabase;
- antes de cada deploy que traga arquivo novo em `drizzle/`. A migration roda antes do código novo subir, porque o código novo espera as colunas novas.

As migrations do projeto só adicionam colunas e tabelas, então o código antigo continua funcionando com o banco já migrado. Se uma mudança futura remover ou renomear algo, ela precisa ser feita em dois deploys.
