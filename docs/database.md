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
- As tabelas do Better Auth (`user`, `session`, `account`, `verification`) são geradas pelo CLI dele. As sessões de prática ficam em `practice_sessions`.
- Queries só nos `*.repository.ts`. O acesso ao banco é via `getDb()` de `src/lib/db/client.ts`, que é `server-only`.

## Supabase

Em produção, use a connection string do pooler do Supabase (modo transaction, porta 6543). O pooler não suporta prepared statements, por isso o client usa `prepare: false`. Para rodar `db:migrate` contra o Supabase, use a connection string direta (porta 5432).
