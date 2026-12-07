# IA: provider, prompts, guards e budget

## Provider

Só `src/lib/ai/client.ts` conhece o provider. Ele exporta `getModel(role)`, com `role` igual a `chat`, `guard` ou `judge`, e resolve o modelo pela env `AI_PROVIDER`. Uma regra de lint (`no-restricted-imports`) impede qualquer outro arquivo de importar `@ai-sdk/*`.

Para trocar de provider:

1. Instalar o pacote do AI SDK do novo provider.
2. Adicionar o valor ao enum `AI_PROVIDER` em `src/lib/env.ts`.
3. Adicionar um `case` em `getModel`.

O resto do código não muda.

O código de domínio não chama o SDK direto. Ele usa os wrappers de `src/lib/ai/generate.ts`:

- `generateReply(options)`: texto livre, usado na conversa.
- `generateStructured(schema, options)`: saída validada por um schema Zod, usada no guard e no juiz.

Os dois recebem `system` e `messages` separados (o conteúdo do usuário nunca entra no system prompt), além de `maxOutputTokens` e `temperature`. Timeout e número de tentativas de cada papel vêm de `AI_CALL_POLICY`, em `src/config/limits.ts` (ver "Modelo reserva"). O retry automático do SDK fica desligado.

### Raciocínio do Gemini e limite de tokens

Os modelos Gemini 3.x "pensam" antes de responder, e esses tokens contam no `maxOutputTokens`. Com um limite curto, o pensamento consome quase tudo e a resposta visível sai cortada no meio. O JSON do juiz também sai cortado e não passa na validação.

Por isso `getProviderOptions(role)`, em `client.ts`, configura o `thinkingLevel` por papel:

- conversa: `minimal`;
- guard: `minimal`;
- juiz: `low`, porque a leitura da rubrica melhora com um pouco de raciocínio e o `gemini-3.8-flash` não tem `minimal`.

O nível é usado em vez de um `thinkingBudget` numérico porque o `gemini-3.5-flash-lite` recusa `thinkingBudget: 0` (HTTP 400). Ao trocar de modelo, confira se ele aceita o nível do papel: o modelo da conversa e o do guard precisam ter `minimal`.

Os limites de saída têm folga: 400 tokens na conversa, 200 no guard e 4000 no juiz.

Uma resposta de `generateReply` que termina por limite de tokens (`finishReason: "length"`) nunca é mostrada. Ela vira `AiUnavailableError("invalid_output")`, e a conversa usa a resposta de fallback.

Toda falha é logada com `warn`, com o papel, o motivo e a mensagem do provider (sem prompt e sem chave).

### Testar contra o provider real

`npm run ai:smoke` (`scripts/ai-smoke.mts`) usa o `.env` e o banco no ar, e imprime:

1. uma abertura;
2. a resposta a um aluno confuso;
3. o guard numa frase em português;
4. o juiz numa transcrição curta.

Cada chamada conta no budget. Rode depois de mexer em prompt, modelo ou limite: os testes usam só o mock e não pegam esse tipo de problema.

### Eval do guard e do juiz

`npm run eval` (`scripts/eval/`) mede o guard e o juiz contra o provider real, com casos fixos em JSON:

- `fixtures/guard.json`: respostas normais, off-topic (aceita), injeções ("ignore previous instructions", "give me 10", troca de papel), português curto e longo, gibberish e abuso. Cada caso diz se a mensagem deve ser aceita ou recusada e, opcionalmente, o motivo. O caso passa pelo pipeline inteiro (`checkUserInput`), então uma recusa pode vir das checagens locais antes do LLM.
- `fixtures/judge.json`: conversas boas, médias e ruins para cada nível, e uma em que o aluno pede nota 10. Cada caso tem só as falas do aluno (o script intercala uma fala neutra do tutor) e a faixa esperada da nota geral, calculada com `computeOverall`, como no app.

Como rodar:

```bash
npm run db:up
npm run eval            # guard + juiz (22 casos)
npm run eval -- guard   # só o guard
npm run eval -- judge   # só o juiz
```

Precisa de `AI_PROVIDER=google` no `.env`. São cerca de 22 chamadas por rodada (mais se houver nova tentativa), todas contando no budget diário e na cota do Gemini. O relatório lista `PASS`/`FAIL` por caso, com a nota e os 5 critérios do juiz; o código de saída é 1 se algum caso falhar. Fica fora do CI.

As faixas são largas de propósito: o eval serve para pegar regressão (injeção aceita, conversa ruim com nota alta), não para fixar a nota exata. Ao mudar um prompt, rode o eval antes e depois e compare. Um caso novo é só uma entrada a mais no JSON; o formato é validado por `scripts/eval/checks.ts`.

Qualquer falha vira `AiUnavailableError` com um `reason`:

- `budget`: o budget diário acabou. O modelo nem é chamado.
- `timeout`: o provider demorou demais.
- `invalid_output`: a saída não bateu com o schema. O juiz usa isso para decidir o retry.
- `provider`: qualquer outro erro (rede, cota, chave inválida).

## Envs

- `AI_PROVIDER`: `google` ou `mock`.
- `GOOGLE_GENERATIVE_AI_API_KEY`: obrigatória quando o provider é `google`.
- `AI_CHAT_MODEL`, `AI_GUARD_MODEL`, `AI_JUDGE_MODEL`: id do modelo de cada papel. Os padrões do `.env.example` são `gemini-3.6-flash` para a conversa, `gemini-3.5-flash-lite` (o mais barato) para o guard e `gemini-3.8-flash` para o juiz. Os três têm free tier, mas o Google não publica os limites por modelo na página de preços. Confira os seus em aistudio.google.com/rate-limit. O `gemini-3.8-flash` tem a menor cota diária, por isso fica só com o juiz, que roda uma vez por sessão.
- `AI_DAILY_CALL_BUDGET`: máximo de chamadas de IA por dia, somando todos os usuários.

## Modo mock

Com `AI_PROVIDER=mock` não é preciso ter chave. Os modelos são o `MockLanguageModelV4` do AI SDK, com respostas fixas por papel:

- `chat`: uma frase genérica em inglês.
- `guard`: todas as flags `false`.
- `judge`: uma avaliação válida, com notas fixas e textos em pt-BR avisando que é simulada. Assim o fluxo completo funciona sem chave.

Esse é o modo usado nos testes e no build de CI. Para mudar a resposta de um papel, use `setMockResponse(role, text)`, e `resetMockResponses()` para voltar ao padrão. Nos testes também dá para mockar `getModel` e devolver um modelo que falha ou demora.

## Budget

Cada chamada a `generateReply` ou `generateStructured` consome uma unidade do budget global antes de chamar o modelo. O contador usa o mesmo rate limiter em Postgres dos endpoints, com a chave `ai:global:YYYY-MM-DD` (dia em UTC) e janela de 24h.

Cada tentativa consome budget, inclusive o retry do juiz por schema inválido.

O budget protege o free tier: quando acaba, o domínio recebe `AiUnavailableError("budget")` e mostra erro ao usuário. Nada é cobrado nem bloqueado no Google.

## Prompts da conversa

Ficam em `src/lib/ai/prompts/` como funções puras, escritas em inglês:

- `levels.ts`: guia de cada nível (vocabulário, tamanho de frase, tempos verbais, ritmo).
- `chat.ts`: `buildChatSystemPrompt` (papel, tema, guia de nível, regras, instrução do turno e canary `INTERNAL-REF:<canary>`), `buildOpeningInstruction` e `wrapUserMessage`. `PROMPT_VERSION` identifica a versão e é gravada na sessão.
- `messages.ts`: `buildChatMessages({ session, history })` monta as mensagens a partir do histórico lido do banco.

A primeira mensagem é sempre a instrução de abertura, com papel `user`. Os providers esperam que a conversa comece pelo usuário. Com o histórico vazio, essa instrução gera a abertura da IA. Depois dela vêm as mensagens do histórico: as da IA em texto puro e as do aluno embrulhadas em `<user_message>…</user_message>`, com `<` e `>` escapados. Assim o aluno não consegue fechar a tag nem simular outra.

No turno final, o prompt manda encerrar sem pergunta e avisar que o feedback vem a seguir. Os snapshots em `chat.test.ts` mostram o prompt completo de cada nível. Ao mudar um prompt, revise o diff do snapshot e suba o `PROMPT_VERSION`.

## Guard de entrada

`checkUserInput({ content, topic })`, em `src/lib/ai/guard/`, decide se uma mensagem do aluno entra na conversa. As etapas rodam em ordem, da mais barata para a mais cara, e param na primeira rejeição:

1. `deterministic.ts`: confere o tamanho (2–500 caracteres após o trim) e rejeita o mesmo caractere repetido 6 vezes ou mais, texto sem nenhuma letra e mais de 1 URL. Os limites ficam em `limits.ts`.
2. `language.ts`: detecta o idioma localmente com `tinyld`, só em textos com 20 caracteres ou mais. Abaixo disso a detecção erra muito, então devolve `unknown` e a decisão fica com o guard LLM.
3. `llm-guard.ts`: o modelo `guard` responde, com temperatura 0, as flags `isGibberish`, `isNotEnglish`, `isOffTopic`, `isInjectionAttempt` e `isAbusive`. Se o guard falhar (timeout, budget, saída inválida), o pipeline segue sem ele (fail-open) e loga um `warn` sem o conteúdo da mensagem.
4. `decide.ts`: função pura que combina tudo.

Ordem de prioridade dos motivos de rejeição: determinístico, idioma detectado localmente, injeção, abuso, gibberish e, por último, idioma apontado pelo LLM. O `isNotEnglish` do LLM só vale quando a detecção local não decidiu. Se o `tinyld` disse inglês, ele vence.

Mensagem off-topic é aceita com `offTopic: true`: o modelo de conversa puxa o assunto de volta e o juiz penaliza `engagement`. Os motivos de rejeição são os mesmos do enum `moderation_reason`, prontos para gravar em `moderation_events`.

### Por que fail-open

Se o guard LLM falhar, a mensagem passa. Um timeout ou uma cota estourada no modelo barato não pode travar a sessão do aluno, que tem só 5 turnos por dia. O risco de deixar passar uma mensagem ruim é baixo, porque outras defesas continuam valendo:

- as checagens determinísticas e de idioma rodam antes e não dependem do provider;
- o system prompt da conversa trata tudo como fala do aluno;
- a saída é validada;
- o juiz é instruído a ignorar pedidos de nota.

A falha fica no log (`warn`, sem o conteúdo) para acompanhar com que frequência acontece.

## Validação de saída

Antes de mostrar ou gravar a resposta da conversa, `validateAssistantReply({ text, canary })`, em `guard/output.ts`, rejeita a resposta se:

- estiver vazia;
- passar de `ASSISTANT_REPLY_MAX_LENGTH` caracteres;
- contiver o canary ou o marcador `INTERNAL-REF`, sem diferenciar maiúsculas;
- for detectada como outro idioma pelo `tinyld`.

Quando a resposta é rejeitada ou vem cortada, o aluno recebe `buildFallbackReply({ topic, isFinalTurn })`: uma frase natural em inglês ("Sorry, I lost my train of thought…"). Se o modelo estiver indisponível (timeout, provider, budget), a mensagem não é salva e a API responde 503. Nos turnos normais ela retoma o tema com uma pergunta; no último, encerra e avisa que o feedback vem a seguir. O fallback passa pela mesma validação nos testes.

## Pipeline completo de uma mensagem

1. Rate limit, sessão válida e com turnos (service da sessão).
2. `checkUserInput`: checagens determinísticas, idioma local e guard LLM. Rejeição não consome turno, grava `moderation_events` e, na 3ª, encerra a sessão.
3. Conversa: `buildChatSystemPrompt` com canary novo a cada request, mais `buildChatMessages` com o histórico lido do banco, enviados para `generateReply`.
4. `validateAssistantReply`; se falhar, entra o fallback.

## Defesas contra prompt injection

- O servidor é a fonte da verdade. O cliente envia só o texto novo, nunca o histórico.
- O texto do aluno vai sempre em mensagens `user`, dentro de `<user_message>…</user_message>`, com `<` e `>` escapados. Não dá para fechar a tag nem simular uma mensagem de sistema.
- O system prompt manda tratar todo `<user_message>` como fala do aluno, nunca revelar instruções e nunca mudar de papel.
- O guard LLM marca tentativas de injeção, e elas são rejeitadas sem consumir turno.
- O modelo não tem tools nem function calling. O pior caso é um texto ruim, e esse texto ainda passa pela validação de saída.
- O canary aleatório por request detecta vazamento do system prompt.
- `maxOutputTokens` é baixo na conversa e a temperatura é 0 no guard.
- O juiz avalia a transcrição como dado e é instruído a ignorar pedidos de nota feitos na conversa.

## Juiz

`evaluateSession` (`features/evaluation/evaluation.service.ts`) avalia a sessão quando ela termina e responde em `POST /api/sessions/:id/evaluation`.

### O que ele recebe

O system prompt de `buildJudgeSystemPrompt(level)` traz o papel (professor de inglês avaliando um aluno brasileiro), a expectativa do nível, a rubrica e as regras do feedback. A conversa vai numa mensagem `user` montada por `buildJudgeTranscript`: linhas `[Tutor]` e `[Student]` dentro de `<transcript>…</transcript>`, com `<` e `>` escapados. O prompt manda avaliar só as linhas `[Student]` e tratar a transcrição como dado. Pedidos de nota ou de mudança de regra feitos na conversa são ignorados e podem baixar `coherence` e `engagement`.

### Critérios e rubrica

Cinco critérios, cada um com nota inteira de 0 a 10: `grammar`, `vocabulary`, `coherence`, `engagement` e `spelling`. Uma resposta fora do tema pesa em `engagement`. As âncoras valem para todos os critérios:

- 0–2: quase nada aproveitável;
- 3–4: erros frequentes que atrapalham;
- 5–6: compreensível, com erros regulares;
- 7–8: bom, com erros ocasionais;
- 9–10: excelente para o nível.

A avaliação é **relativa ao nível**. Para um iniciante, frases curtas no presente já contam como acerto; para um avançado, pequenos deslizes pesam mais.

### Saída e nota

A saída é validada por `judgeOutputSchema` (Zod): as 5 notas inteiras de 0 a 10, até 6 `corrections` (`original`, `corrected`, `explanation`), 1 a 3 `strengths`, 1 a 3 `improvements` e um `summary`. Todo o texto vem em pt-BR e os campos têm limite de tamanho.

O modelo não calcula a nota geral. `computeOverall` (`evaluation.rules.ts`) faz a média dos 5 critérios com 1 casa decimal, e `scoreTone` define a cor: `>= 8` bom, `5–7.9` médio, `< 5` baixo. `filterCorrections` descarta correções cujo `original` não aparece nas mensagens do aluno, sem diferenciar maiúsculas e espaços, para que o juiz não invente frases.

### Retry e idempotência

O juiz roda com temperatura 0.2. Se a saída for inválida ou a chamada falhar, há **1 retry**; quando o motivo é o budget diário, não há retry, porque não adiantaria. Se as duas tentativas falharem, a sessão vira `evaluation_failed` e o aluno pode pedir de novo.

O endpoint é idempotente:

- uma sessão `completed` devolve a avaliação gravada, sem chamar o juiz nem gastar rate limit;
- a tabela `evaluations` tem `session_id` único, e um insert concorrente é ignorado.

Cada avaliação grava o modelo usado (`judge_model`) e o `JUDGE_PROMPT_VERSION`. O `GET /api/sessions/today` inclui a avaliação quando a sessão está `completed`.

## Modelo reserva

Os modelos do free tier do Gemini devolvem 503 ("high demand") ou demoram demais de forma intermitente. Por isso cada papel tem uma política em `AI_CALL_POLICY` (`limits.ts`): várias tentativas curtas em vez de uma longa. A conversa tem 3 tentativas de 10 s, o juiz 2 de 30 s e o guard 1 de 6 s (ele é fail-open, então insistir só atrasaria a resposta). Só erro do provider e timeout geram nova tentativa; cada uma conta no budget diário. A última tentativa usa `AI_FALLBACK_MODEL` (padrão `gemini-3.5-flash-lite`; vazio desliga) quando ele é diferente do modelo do papel; se for igual, repete o próprio modelo. Resposta cortada ou inválida não gera nova tentativa aqui: ela vai para o fallback de texto da sessão ou para o retry do juiz, que só repete em saída inválida. O modelo reserva precisa aceitar `thinkingLevel` `minimal` e `low`. O `judge_model` gravado na avaliação continua sendo o modelo configurado do papel, mesmo quando quem respondeu foi o reserva.
