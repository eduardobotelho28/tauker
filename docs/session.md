# Sessão diária

Uma sessão de prática é uma conversa curta em inglês, com no máximo 5 mensagens do usuário, avaliada no fim. Cada pessoa tem direito a uma por dia. Os números ficam em `src/config/limits.ts`; as regras puras, em `src/features/session/session.rules.ts`.

## Dados

- `practice_sessions`: uma linha por sessão. Tem um dono, que é **ou** um usuário logado (`user_id`) **ou** um anônimo (`anon_id`); um `CHECK` no banco impede os dois ou nenhum. Guarda também o hash do IP, o nível, o tema, o dia local (`local_date`) e o timezone usado para calculá-lo, o status, os contadores de turnos e rejeições e a versão do prompt.
- `messages`: a conversa, lida do banco a cada mensagem (o cliente nunca manda histórico). O `turn` é o turno do usuário a que a mensagem pertence; a abertura da IA é o turno 0.
- `moderation_events`: mensagens rejeitadas pelo guard, com o motivo e só um trecho de até 120 caracteres.

Apagar uma sessão apaga as mensagens e os eventos dela (cascade). Apagar um usuário apaga as sessões dele.

## Ciclo de vida

```
active ──(5º turno)──► evaluating ──► completed
   │                       └────────► evaluation_failed ──(tentar de novo)──► evaluating
   ├──(3ª rejeição)──► terminated
   └──(dia virou)────► expired
```

- **`active`**: a conversa está acontecendo. O servidor sorteia o tema e a IA abre a conversa.
- Cada mensagem aceita soma um turno (`afterUserMessage`). No 5º, a IA encerra a conversa e a sessão vai para **`evaluating`**.
- Mensagem rejeitada pelo guard (lixo, injeção, idioma errado, abuso) **não** gasta turno, mas soma uma rejeição (`afterRejection`). Na 3ª, a sessão vira **`terminated`**, sem nota.
- O juiz avalia e a sessão vira **`completed`**. Se a saída do juiz for inválida duas vezes, vira **`evaluation_failed`** e o usuário pode pedir a avaliação de novo.
- Uma sessão **`active`** de um dia anterior vira **`expired`** (`resolveStatus`) e não recebe nota. No mesmo dia, uma sessão ativa pode ser retomada.

Só uma sessão `active` aceita mensagens, e só enquanto houver turnos (`canSendMessage`).

## O "dia" e o timezone

O dia é o dia do calendário **no fuso do usuário**, calculado com `Intl` em `src/lib/time/` (`getLocalDate`). O fuso vem do navegador; para usuário logado, o salvo no cadastro.

Para iniciar uma sessão (`canStartSession`):

1. Não pode existir sessão no dia local de hoje, em qualquer status. Terminada ou expirada também conta.
2. A última sessão precisa ter começado há pelo menos 20 horas (`MIN_HOURS_BETWEEN_SESSIONS`). Sem isso, trocar o timezone do navegador faria "amanhã" chegar mais cedo.

Para depurar localmente, `DEV_UNLIMITED_SESSIONS=1` no `.env` desliga as duas regras: o service pula o `canStartSession` e o `GET /today` devolve `nextAvailableAt: null`, então a tela inicial volta a oferecer "Iniciar" depois de uma sessão concluída. A checagem fica em `isDailyLimitDisabled` (`lib/env.ts`) e é sempre falsa com `NODE_ENV=production`, mesmo com a variável setada. Rate limit, budget de IA e as outras regras continuam valendo.

`getNextLocalMidnight` dá o instante em que o próximo dia local começa, usado no contador "próxima sessão em…". Ele trata a mudança de horário de verão.

## Temas

`src/config/topics.ts` tem ~160 temas com título em inglês (para o modelo), rótulo em pt-BR (para a UI) e os níveis em que fazem sentido: concretos e do dia a dia para iniciante, abstratos e de opinião para avançado. O `id` fica gravado nas sessões, então nunca deve ser renomeado nem reaproveitado.

`pickTopic` filtra pelo nível e exclui os 10 temas mais recentes do usuário logado. Se a exclusão não deixar nenhum, ela é ignorada. Recebe `random` por parâmetro, para os testes serem determinísticos.

### Temas de interesse

O usuário logado pode salvar temas favoritos a qualquer momento (botão "Escolher meus temas favoritos" na tela inicial; não faz parte do cadastro). A lista de 15 interesses fica em `src/config/interests.ts` (filmes, séries, videogames, música etc.). Cada interesse tem 4 temas específicos em `topics.ts`, marcados com `interest`, cobrindo os três níveis. Os temas sem `interest` são os genéricos.

O sorteio continua sendo do servidor, nunca do modelo:

- Sem interesses salvos (ou anônimo): sorteia entre todos os temas do nível, específicos ou genéricos.
- Com interesses: `INTEREST_TOPIC_CHANCE` (0,6, em `limits.ts`) de sair um tema de um dos interesses do usuário; o resto, um tema genérico. Temas de interesses que ele não marcou ficam de fora. Se a fonte sorteada estiver vazia (por exemplo, tudo excluído por ser recente), usa a outra.

A UI não mostra a porcentagem: o modal só diz que marcar um tema aumenta a chance de o professor falar dele.

## Anônimo e logado

- **Logado**: identificado pelo `user_id`. Tem histórico das 10 últimas sessões, com conversa e notas, e os temas recentes dele são evitados no sorteio.
- **Anônimo**: identificado por um cookie (`anon_id`) mais o hash do IP, para que limpar o cookie não libere outra sessão no mesmo dia. Não tem histórico. A sessão só fica no banco para o servidor manter o contexto da conversa.

## Retenção

Sessões anônimas são apagadas depois de ~48 horas (`ANON_RETENTION_HOURS`) pelo `npm run db:cleanup`. As de usuários logados ficam enquanto a conta existir; o histórico mostra as 10 mais recentes.

## Iniciar e retomar (API)

`POST /api/sessions` (`startSession` em `session.service.ts`) faz, em ordem:

1. Rate limit por IP.
2. Escolhe o timezone. Para usuário logado vale o salvo no cadastro; se ele ainda não tiver um, grava o do navegador. Também grava o nível escolhido como `preferredLevel`.
3. Aplica `canStartSession`. Para anônimo, a sessão do dia e a última sessão são buscadas por cookie **ou** hash do IP.
4. Sorteia o tema e cria a sessão.
5. Gera a abertura da IA, que passa pela validação de saída. Se a saída for rejeitada, entra uma abertura de fallback.

Se a IA estiver indisponível, a sessão recém-criada é apagada e a resposta é 503. Assim o dia não se perde por falha do provider.

`GET /api/sessions/today` (`getTodayState`) olha a sessão mais recente do próprio requester, só pelo cookie ou `user_id`, sem considerar o IP. O "hoje" é calculado no timezone gravado nessa sessão. A expiração é lazy: uma sessão `active` de um dia anterior é gravada como `expired` nessa leitura.

A resposta é:

- `none`, quando não há sessão hoje;
- o status da sessão de hoje;
- `expired`, quando a última sessão expirou. Nesse caso a sessão vem junto; a UI hoje só mostra a tela inicial normal.

`nextAvailableAt` diz quando a próxima sessão pode começar: `null` se já pode. O `page.tsx` chama o mesmo service para montar o estado inicial.

Para usuário logado, a resposta traz também `streak`: quantos dias seguidos ele terminou a conversa (sessão em `evaluating`, `completed` ou `evaluation_failed`; `expired` e `terminated` não contam). Os dias são os `local_date` das sessões e a sequência termina hoje ou ontem, no fuso da última sessão: quem ainda não conversou hoje não perde a sequência até o dia virar. O header mostra o badge quando `streak >= 1`; clicar nele abre o modal da sequência, com o mascote comemorando e um convite pra voltar amanhã.
