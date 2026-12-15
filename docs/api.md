# API

Route Handlers em `src/app/api/`. Todo body é JSON validado com Zod (`session.schemas.ts`). As respostas de sucesso também têm schema, que o cliente usa com `apiFetch`.

## Identidade

O servidor identifica quem chama (`getRequester`): o usuário logado, pelo cookie do Better Auth, ou um anônimo, pelo cookie `tauker_anon` (uuid, `httpOnly`, `sameSite=lax`). Se o anônimo ainda não tem cookie, qualquer endpoint de sessão devolve um `Set-Cookie` com um id novo. O cliente nunca envia id de usuário nem histórico.

## Formato de erro

```json
{ "error": { "code": "SESSION_NOT_ACTIVE", "message": "Session does not accept messages" } }
```

O `code` vem de `src/lib/http/error-codes.ts`. O `message` é uma dica em inglês para o desenvolvedor; o texto em pt-BR que o usuário vê é escolhido no front a partir do `code`. Alguns códigos trazem `details`, com dados para a UI.

| Código                  | Status | Quando                                                                                   |
| ----------------------- | ------ | ---------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`      | 400    | Body inválido ou não é JSON                                                              |
| `SESSION_NOT_FOUND`     | 404    | Sessão não existe ou é de outra pessoa (não dá para distinguir de propósito)             |
| `SESSION_ALREADY_TODAY` | 409    | Já existe sessão hoje ou o intervalo mínimo de 20h não passou                            |
| `SESSION_NOT_ACTIVE`    | 409    | Sessão não aceita mais mensagens (avaliando, concluída, encerrada, expirada, sem turnos) |
| `MESSAGE_REJECTED`      | 422    | Mensagem barrada pelo guard; vem com `details`                                           |
| `RATE_LIMITED`          | 429    | Limite estourado; header `Retry-After` em segundos                                       |
| `AI_UNAVAILABLE`        | 503    | IA fora do ar, timeout ou budget diário esgotado; dá para tentar de novo                 |
| `INTERNAL_ERROR`        | 500    | Erro inesperado; no cliente, também falha de rede ou resposta fora do formato            |

## `POST /api/sessions`

Inicia a sessão de hoje.

Body:

```json
{ "level": "beginner" | "intermediate" | "advanced", "timezone": "America/Sao_Paulo" }
```

O `timezone` é um nome IANA, vindo do navegador. Para usuário logado, vale o timezone salvo no cadastro.

`201`:

```json
{
  "session": {
    "id": "uuid",
    "level": "beginner",
    "topic": { "id": "family", "title": "Your family", "label": "Sua família" },
    "status": "active",
    "userTurns": 0,
    "maxTurns": 5,
    "rejectedCount": 0,
    "localDate": "2026-12-03",
    "createdAt": "2026-12-03T18:00:00.000Z"
  },
  "messages": [
    { "id": "uuid", "role": "assistant", "content": "Hi! ...", "turn": 0, "createdAt": "..." }
  ]
}
```

Erros possíveis: `VALIDATION_ERROR`, `RATE_LIMITED` (5 por hora por IP), `SESSION_ALREADY_TODAY` e `AI_UNAVAILABLE`. No último caso a sessão não é criada.

## `GET /api/sessions/today`

Estado da sessão de hoje.

```json
{
  "state": "none" | "active" | "evaluating" | "completed" | "evaluation_failed" | "expired" | "terminated",
  "session": { ... },
  "messages": [ ... ],
  "evaluation": { ... },
  "nextAvailableAt": "2026-12-04T03:00:00.000Z" | null,
  "streak": 3
}
```

`session` e `messages` só vêm quando `state` não é `none`. `evaluation` vem quando o estado é `completed`, no mesmo formato da resposta de avaliação. Quando o estado é `expired`, eles mostram a última sessão, que expirou. `nextAvailableAt` é quando a próxima sessão pode começar; `null` quer dizer que pode agora. `streak` só vem para usuário logado (ver `docs/session.md`).

## `POST /api/sessions/:id/messages`

Envia uma mensagem do aluno.

Body:

```json
{ "content": "I have two brothers." }
```

O tamanho real (2–500 caracteres) é checado pelo guard. O schema só barra corpos absurdos.

`200`:

```json
{
  "userMessage": { "id": "uuid", "role": "user", "content": "...", "turn": 1, "createdAt": "..." },
  "assistantMessage": { "id": "uuid", "role": "assistant", "content": "...", "turn": 1, "createdAt": "..." },
  "turnsLeft": 4,
  "status": "active" | "evaluating"
}
```

Quando `status` vem `evaluating`, a conversa acabou: a IA encerrou e a sessão vai para avaliação.

`422 MESSAGE_REJECTED`: a mensagem não foi salva e não gastou turno.

```json
{
  "error": {
    "code": "MESSAGE_REJECTED",
    "message": "Message rejected by the guard",
    "details": { "reason": "wrong_language", "rejectionsLeft": 2, "status": "active" }
  }
}
```

`reason` é um dos motivos de `moderation_reason`. Com `rejectionsLeft: 0`, `status` vem `terminated` e a sessão acabou sem nota.

Outros erros: `SESSION_NOT_FOUND` (id inválido ou sessão de outra pessoa), `RATE_LIMITED` (10 por minuto), `SESSION_NOT_ACTIVE` e `AI_UNAVAILABLE`. Neste último, o turno não é consumido e o aluno pode reenviar.

## `POST /api/sessions/:id/evaluation`

Avalia a sessão com o juiz. Não tem body. É idempotente: pode ser chamado de novo depois de uma falha ou ao recarregar a página.

`200`:

```json
{
  "scores": { "grammar": 7, "vocabulary": 6, "coherence": 8, "engagement": 9, "spelling": 7 },
  "overall": 7.4,
  "feedback": {
    "corrections": [
      { "original": "I have 20 years", "corrected": "I am 20 years old", "explanation": "..." }
    ],
    "strengths": ["..."],
    "improvements": ["..."],
    "summary": "..."
  },
  "createdAt": "..."
}
```

Comportamento por status da sessão:

- `completed`: devolve a avaliação gravada.
- `evaluating` ou `evaluation_failed`: chama o juiz.
- Qualquer outro status: `409 SESSION_NOT_ACTIVE`.

Outros erros:

- `502 EVALUATION_FAILED`: o juiz falhou duas vezes e a sessão fica em `evaluation_failed`.
- `429 RATE_LIMITED`: 5 por hora por sessão.
- `404 SESSION_NOT_FOUND`.

## `GET /api/history`

Só para usuário logado: anônimo recebe `401 UNAUTHORIZED`. Devolve as 10 últimas sessões (`HISTORY_SIZE`), da mais recente para a mais antiga, inclusive a de hoje.

`200`:

```json
{
  "items": [
    {
      "id": "...",
      "localDate": "2026-12-03",
      "createdAt": "...",
      "topic": { "id": "family", "title": "Family", "label": "Família" },
      "level": "intermediate",
      "status": "completed",
      "overall": 7.4
    }
  ]
}
```

`overall` é `null` quando a sessão não tem nota (`expired`, `terminated`, `evaluation_failed` ou ainda em andamento). Uma sessão `active` de um dia anterior aparece como `expired`; o histórico só lê e não grava essa mudança no banco.

## `GET /api/history/:id`

Sessão do próprio usuário, com a conversa completa e a avaliação. Devolve `{ session, messages, evaluation }`, nos mesmos formatos de `GET /api/sessions/today`; `evaluation` é `null` quando não há nota.

Erros:

- `401 UNAUTHORIZED`: anônimo.
- `404 SESSION_NOT_FOUND`: id inválido, inexistente, de outro usuário ou de uma sessão anônima.

O detalhe não é limitado às 10 últimas: o usuário pode abrir qualquer sessão que seja dele.

## `GET /api/interests` e `PUT /api/interests`

Temas favoritos do usuário logado. As duas respondem `200` com:

```json
{ "interestIds": ["movies", "games"] }
```

O `PUT` recebe o mesmo formato e substitui a seleção inteira (lista vazia apaga tudo). Os ids vêm de `src/config/interests.ts`; ids desconhecidos ou repetidos dão `400 VALIDATION_ERROR`.

- `401 UNAUTHORIZED`: anônimo.
