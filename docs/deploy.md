# Deploy

Como colocar o Tauker em produção do zero e como publicar mudanças depois.

Produção usa três serviços:

- **Vercel**: hospeda o app Next. Ligada ao repositório do GitHub, publica a cada push em `main`.
- **Supabase**: o banco Postgres.
- **Google AI Studio**: a chave da API do Gemini.

A ordem importa: o banco precisa existir e estar com as tabelas criadas antes do primeiro deploy, porque o app valida o ambiente e conecta no banco ao subir.

## Passo 1: criar a chave do Gemini

1. Entre em [aistudio.google.com](https://aistudio.google.com) e gere uma API key.
2. Em **Rate limit**, veja a cota diária dos modelos que vai usar. Ela define o valor de `AI_DAILY_CALL_BUDGET` no passo 4.

## Passo 2: criar o banco no Supabase

1. Em [supabase.com](https://supabase.com), crie um projeto. Anote a senha do banco: ela faz parte das URLs de conexão.
2. No botão **Connect** do projeto, copie duas URLs e acrescente `?sslmode=require` no fim de cada uma:
   - **Transaction pooler** (porta 6543). É a URL que o app usa em produção (`DATABASE_URL` na Vercel). O pooler aguenta as muitas conexões curtas das funções serverless.
   - **Direct connection** (porta 5432). É usada só para aplicar migrations, no passo 3.

## Passo 3: criar as tabelas (migrations)

As migrations não rodam no deploy da Vercel nem no CI. Quem aplica é você, a partir de um clone do repositório, apontando para o banco de produção.

1. Na raiz do clone, crie o arquivo `.env.migrate` com a URL de conexão direta. Esse arquivo já está no `.gitignore`, então a senha não vai para o repositório:

   ```
   MIGRATION_DATABASE_URL=postgresql://postgres:<senha>@db.<projeto>.supabase.co:5432/postgres?sslmode=require
   ```

2. Rode:

   ```bash
   npm run db:migrate:prod
   ```

   O script recusa `localhost` e URLs de pooler (para não migrar o banco errado), mostra só o host de destino e aplica as migrations de `drizzle/`.

3. No **Table Editor** do Supabase, confira se apareceram as tabelas: `user`, `session`, `account`, `verification`, `rate_limit`, `practice_sessions`, `messages`, `moderation_events`, `evaluations` e `rate_limits`.

Se o comando não conectar: a conexão direta do Supabase pode ser só IPv6. Em redes sem IPv6, use a URL do **Session pooler** (porta 5432, host `*.pooler.supabase.com`), que aceita IPv4 e suporta migrations. Para isso é preciso liberar esse host em `scripts/migrate/production-url.ts`, que hoje recusa qualquer pooler.

## Passo 4: criar o projeto na Vercel

1. Em [vercel.com](https://vercel.com), **Add New → Project** e importe o repositório do GitHub. A Vercel detecta o Next; não mude o comando de build.
2. Antes de publicar, abra **Environment Variables** e cadastre as variáveis abaixo no ambiente **Production**.

Gere segredos novos para produção, diferentes dos usados em desenvolvimento. Um jeito de gerar: `openssl rand -base64 32`.

| Variável                                                                 | Valor                                                                        |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `DATABASE_URL`                                                           | URL do **transaction pooler** do passo 2                                     |
| `BETTER_AUTH_SECRET`                                                     | segredo novo, 32+ caracteres                                                 |
| `BETTER_AUTH_URL`                                                        | URL pública do app, ex. `https://tauker.vercel.app`, sem barra no fim        |
| `AI_PROVIDER`                                                            | `google`                                                                     |
| `GOOGLE_GENERATIVE_AI_API_KEY`                                           | chave do passo 1                                                             |
| `AI_CHAT_MODEL`, `AI_GUARD_MODEL`, `AI_JUDGE_MODEL`, `AI_FALLBACK_MODEL` | mesmos valores do `.env.example` (ou os que você validou com `npm run eval`) |
| `AI_DAILY_CALL_BUDGET`                                                   | teto diário de chamadas de IA (veja abaixo)                                  |
| `IP_HASH_SALT`                                                           | segredo novo, 16+ caracteres                                                 |
| `CRON_SECRET`                                                            | segredo novo, 16+ caracteres                                                 |

Observações:

- `BETTER_AUTH_URL` precisa ser exatamente a URL que o usuário acessa. O Better Auth recusa login vindo de outra origem, por isso deploys de preview (que têm outra URL) não conseguem logar. É esperado.
- `AI_DAILY_CALL_BUDGET`: uma sessão completa gasta cerca de 12 chamadas (abertura, 5 guards, 5 respostas e o juiz). Escolha um valor abaixo da cota diária do AI Studio.
- Trocar `BETTER_AUTH_SECRET` depois desloga todo mundo. Trocar `IP_HASH_SALT` só faz os hashes antigos de IP pararem de bater.
- **Não** cadastre `SKIP_ENV_VALIDATION` nem `DEV_UNLIMITED_SESSIONS`. Em produção o app deve validar o ambiente e falhar ao subir se faltar algo.

## Passo 5: publicar

1. Clique em **Deploy**. A Vercel builda e publica.
2. Se for usar domínio próprio, ligue em **Settings → Domains**, atualize `BETTER_AUTH_URL` com o novo endereço e faça **Redeploy**. Mudanças de variável só valem a partir do deploy seguinte.

## Passo 6: conferir

- [ ] A página abre sem erro e o console do navegador não mostra violação de CSP.
- [ ] No DevTools aparecem os headers `Content-Security-Policy`, `Strict-Transport-Security` e, em `/api/*`, `Cache-Control: no-store`.
- [ ] Uma sessão anônima vai até o fim: abertura, 5 mensagens, nota e feedback em pt-BR.
- [ ] Uma mensagem em português é recusada sem gastar turno.
- [ ] Cadastro, login, logout e histórico funcionam.
- [ ] `curl -X POST https://seu-dominio/api/cron/cleanup` responde 401 (sem o segredo).
- [ ] Os logs da função na Vercel mostram linhas JSON (`"event":...`) e nenhuma `unhandled_route_error`.

## Limpeza diária de sessões anônimas

Não precisa configurar nada além do `CRON_SECRET`. O `vercel.json` já agenda `/api/cron/cleanup` todo dia às 06:00 UTC, e a Vercel envia `Authorization: Bearer <CRON_SECRET>`, que é o que a rota exige.

- Em **Settings → Cron Jobs** dá para ver o agendamento e rodar na hora. A resposta (200 com as contagens) aparece nos logs.
- No plano Hobby o cron roda uma vez por dia, em algum minuto da hora marcada. Para reter sessões anônimas por ~48h, é suficiente.
- A rota é idempotente: rodar duas vezes não causa problema.

## Publicando mudanças depois

Todo merge em `main` vira deploy de produção. Antes de fazer o merge de um PR, confira:

1. **Tem arquivo novo em `drizzle/`?** Rode `npm run db:migrate:prod` antes do merge. O código novo espera o banco já migrado, e as migrations são escritas para o código antigo continuar funcionando com elas (ver [database.md](database.md)).
2. **Tem variável de ambiente nova?** Cadastre na Vercel antes do merge.
3. **Mudou prompt ou modelo?** Rode `npm run ai:smoke` e `npm run eval` com a chave real.

## Limites a acompanhar

- **Tempo de função:** a avaliação pode levar até ~90s no pior caso (duas tentativas do juiz com timeout de 30s, mais um retry por saída inválida). Com Fluid Compute, o plano Hobby permite até 300s.
- **Conexões do banco:** o plano gratuito do Supabase limita conexões simultâneas; cada instância da função abre um pool pequeno no pooler.
- **Cota de IA:** quando `AI_DAILY_CALL_BUDGET` ou a cota do Google acabam, o app mostra "O professor está indisponível" e o log registra `ai_budget_exhausted` ou `ai_call_failed`.
- **Pausa do Supabase:** no plano gratuito, o projeto é pausado após um tempo sem uso. Reative pelo painel.
