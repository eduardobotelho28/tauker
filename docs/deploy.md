# Deploy

Guia para colocar o Tauker em produção: Supabase para o banco, Vercel para o app. Os passos manuais (criar contas, copiar segredos) estão no B25 do `TASKS.md`; este documento diz como fazer cada um.

## Visão geral

- **Banco:** Supabase (Postgres gerenciado). O app usa o pooler; migrations usam a conexão direta.
- **App:** Vercel, ligada ao repositório do GitHub. Cada push em `main` gera um deploy de produção.
- **Limpeza:** Vercel Cron chama `/api/cron/cleanup` uma vez por dia (`vercel.json`).
- **IA:** Gemini pela chave do Google AI Studio.

## 1. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com). Guarde a senha do banco: ela entra nas duas URLs.
2. Em **Connect**, copie as duas connection strings:
   - **Transaction pooler** (porta 6543): vai em `DATABASE_URL` na Vercel. É a que aguenta muitas conexões curtas de funções serverless; por isso o client usa `prepare: false`.
   - **Direct connection** (porta 5432): só para migrations. Vai em `.env.migrate` na sua máquina.
3. Acrescente `?sslmode=require` às duas URLs, para a conexão sair criptografada.
4. Crie o `.env.migrate` na raiz do projeto (fica fora do git):

   ```
   MIGRATION_DATABASE_URL=postgresql://postgres:<senha>@db.<projeto>.supabase.co:5432/postgres?sslmode=require
   ```

5. Rode `npm run db:migrate:prod`. Ele recusa localhost e o pooler, imprime só o host e aplica as migrations de `drizzle/`.
6. Confira no **Table Editor** do Supabase: `user`, `session`, `account`, `verification`, `rate_limit`, `practice_sessions`, `messages`, `moderation_events`, `evaluations` e `rate_limits`.

A conexão direta do Supabase pode ser só IPv6. Se a sua rede não tiver IPv6 e o comando não conectar, use a URL do **Session pooler** (porta 5432 no host `pooler.supabase.com`), que aceita IPv4 e roda migrations. Nesse caso, ajuste a checagem de `scripts/migrate/production-url.ts`, que hoje recusa qualquer host de pooler.

## 2. Vercel

1. Em [vercel.com](https://vercel.com), **Add New → Project** e importe o repositório. A Vercel detecta o Next; não mude o comando de build.
2. Em **Settings → Environment Variables**, cadastre as variáveis abaixo no ambiente **Production**.
3. Faça o primeiro deploy. Toda mudança de variável só vale a partir do deploy seguinte.
4. Em **Settings → Domains**, ligue o domínio, se houver. Depois atualize `BETTER_AUTH_URL` e faça um novo deploy.

### Variáveis de produção

Gere segredos novos para produção; nunca reaproveite os do `.env` local. Para gerar: `openssl rand -base64 32`.

- `DATABASE_URL`: URL do **transaction pooler** do Supabase, com `?sslmode=require`.
- `BETTER_AUTH_SECRET`: segredo novo, 32+ caracteres. Trocar depois derruba todas as sessões de login.
- `BETTER_AUTH_URL`: URL pública exata do app (`https://seu-dominio`), sem barra no fim. O Better Auth recusa login e cadastro vindos de outra origem; por isso deploys de preview (outra URL) não conseguem logar, o que é esperado.
- `AI_PROVIDER`: `google`.
- `GOOGLE_GENERATIVE_AI_API_KEY`: chave do Google AI Studio.
- `AI_CHAT_MODEL`, `AI_GUARD_MODEL`, `AI_JUDGE_MODEL`, `AI_FALLBACK_MODEL`: os mesmos validados com `npm run ai:smoke` e `npm run eval`.
- `AI_DAILY_CALL_BUDGET`: teto de chamadas de IA por dia. Uma sessão completa usa em média 12 chamadas (abertura, 5 guards, 5 respostas e o juiz), mais as novas tentativas. Ajuste pela cota diária do seu plano no AI Studio.
- `IP_HASH_SALT`: segredo novo, 16+ caracteres. Trocar depois só faz os hashes antigos pararem de bater.
- `CRON_SECRET`: segredo novo, 16+ caracteres. A Vercel o manda sozinha no cron.

Não cadastre `SKIP_ENV_VALIDATION`: em produção o app precisa validar o env e falhar ao subir se algo estiver errado.

## 3. Limpeza agendada

`vercel.json` agenda `GET /api/cron/cleanup` todo dia às 06:00 UTC. Com `CRON_SECRET` cadastrado, a Vercel manda `Authorization: Bearer <CRON_SECRET>`, que é o que a rota exige.

- No plano Hobby, o cron roda uma vez por dia e pode disparar em qualquer minuto dentro da hora marcada. Para uma retenção de 48h, isso basta.
- A limpeza é idempotente: se a Vercel chamar duas vezes, a segunda não apaga nada.
- Para conferir: **Settings → Cron Jobs** mostra o agendamento e tem um botão para rodar na hora; o resultado aparece nos logs da função.

Alternativa sem Vercel Cron: um workflow do GitHub Actions com `on: schedule` que faz `curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://seu-dominio/api/cron/cleanup`, com `CRON_SECRET` nos secrets do repositório.

## 4. Antes de cada deploy

1. Se o PR traz arquivo novo em `drizzle/`, rode `npm run db:migrate:prod` **antes** do merge em `main`. O código novo espera o banco já migrado; o antigo continua funcionando com ele (ver [database.md](database.md)).
2. Se o PR muda prompt ou modelo, rode `npm run ai:smoke` e `npm run eval` com a chave real.
3. Se o PR traz variável nova, cadastre na Vercel antes do merge.

## 5. Checklist pós-deploy

- [ ] A página abre sem erro e o console do navegador não mostra violação de CSP.
- [ ] Os headers aparecem no DevTools: `Content-Security-Policy`, `Strict-Transport-Security`, e `Cache-Control: no-store` em `/api/*`.
- [ ] Sessão anônima completa: abertura, 5 mensagens, avaliação com nota e feedback em pt-BR.
- [ ] Uma mensagem em português é recusada sem gastar turno.
- [ ] Cadastro, login, logout e o histórico mostrando a sessão.
- [ ] `curl -X POST https://seu-dominio/api/cron/cleanup` responde 401; com o Bearer certo, 200 com as contagens.
- [ ] **Settings → Cron Jobs** lista `/api/cron/cleanup`; depois de rodar uma vez, o log mostra a resposta 200.
- [ ] Os logs da função mostram linhas JSON (`"event":...`) e nenhuma `unhandled_route_error`.

## Limites a acompanhar

- **Duração das funções:** a avaliação pode levar até ~90s no pior caso (2 tentativas de 30s do juiz, mais retry por saída inválida). Com Fluid Compute, o Hobby da Vercel permite até 300s.
- **Conexões do banco:** cada instância abre um pool pequeno no pooler; o plano gratuito do Supabase tem limite de conexões simultâneas.
- **Cota da IA:** quando `AI_DAILY_CALL_BUDGET` ou a cota do Google acabam, o app mostra "O professor está indisponível" e o log registra `ai_budget_exhausted` ou `ai_call_failed`.
- **Supabase gratuito pausa** o projeto depois de um período sem uso; reative pelo painel.
