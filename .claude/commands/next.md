---
description: Pega o próximo bloco do TASKS.md, cria a branch, implementa em commits pequenos e entrega um handoff
argument-hint: "[ID do bloco opcional, ex.: B07]"
---

Você vai executar o próximo bloco de trabalho do Tauker. Siga as etapas na ordem. Não pule o gate de qualidade e nunca faça push.

Argumento recebido: `$ARGUMENTS` (se vazio, use o próximo bloco pendente).

## 1. Contexto

1. Leia `CLAUDE.md` inteiro, `TASKS.md` e `docs/progress.md` (se existir). O handoff em `docs/progress.md` tem prioridade para entender o estado atual, decisões já tomadas e pendências.
2. Rode `git status` e `git branch --show-current`.
   - Se houver alterações não commitadas: **pare** e reporte quais são. Não descarte nada.
3. Vá para `main` e, se existir remote, rode `git pull --ff-only`. Se falhar, pare e reporte.
4. Se você estava numa branch de bloco: confira se as tasks desse bloco aparecem como `[x]` no `TASKS.md` da `main` atualizada. Se não aparecem, o PR provavelmente ainda não foi mergeado: **pare** e pergunte ao Eduardo antes de seguir (não compare por hash de commit; o merge pode ter sido squash).
5. Se algo marcado como `[x]` não estiver de fato no código, registre e reporte antes de seguir.

## 2. Escolha do bloco

1. Se `$ARGUMENTS` tiver um ID, use esse bloco. Senão, pegue o **primeiro bloco** com tasks `[ ]`, na ordem do arquivo.
2. Verifique o "Depende de": todos os blocos citados precisam estar com todas as tasks `[x]`. Se não estiverem, pare e diga qual falta.
3. Se o bloco for **[MANUAL]** ou tiver task [MANUAL] pendente: **não execute**. Explique ao Eduardo o passo a passo, diga como confirmar o DONE e pare. Ele marca `[x]` (ou pede para você marcar depois de confirmar).
4. Se o bloco parecer grande demais para um PR revisável (muitos arquivos, várias telas), proponha dividir: execute só as primeiras tasks coerentes e deixe o resto para o próximo `/next`, registrando isso no handoff.
5. Antes de codar, mostre em poucas linhas: bloco escolhido, branch, tasks que serão feitas e o plano de commits.

## 3. Branch

- Crie a branch a partir de `main` com o nome do título do bloco (ex.: `feat/session-domain`). Se já existir, pare e pergunte.

## 4. Execução (task por task)

Para cada task do bloco, em ordem:

1. Releia a descrição e o **DONE** da task.
2. Implemente seguindo o `CLAUDE.md`: camadas, convenções, sem over-engineering, sem sair do escopo da task.
3. Escreva/atualize os testes pedidos.
4. Rode o gate: `npm run lint && npm run typecheck && npm run test`. Rode também `npm run build` quando mexer em config, rotas, env, dependências ou ao terminar o bloco.
   - Se falhar, corrija a causa (nunca desative regra nem pule teste). Se não conseguir resolver após tentativas razoáveis, pare, faça commit apenas do que está verde e reporte o bloqueio.
5. Confira cada item do **DONE**. Itens que dependem de verificação manual (ex.: "aparece no navegador") devem ser descritos no relatório como "verificar no PR".
6. Marque a task como `[x]` no `TASKS.md`.
7. Faça commit(s):
   - Conventional Commits em inglês, escopo curto: `feat(chat): add message composer with turn counter`.
   - Commits pequenos e com um propósito cada (ex.: schema, depois service, depois testes, depois UI). Uma task pode ter mais de um commit; o commit que conclui a task inclui a marcação `[x]`.
   - Nunca commite `.env` ou segredos. Confira `git diff --staged` antes de cada commit.

Se encontrar algo que falta no `TASKS.md` ou uma decisão não especificada: escolha a opção mais simples coerente com o `CLAUDE.md`, siga, e registre em "Decisões" no handoff. Se a decisão for difícil de reverter (schema, contrato de API, segurança), pare e pergunte.

## 5. Documentação e handoff

1. Atualize as docs que o bloco pede e qualquer doc afetada pela mudança.
2. Atualize `docs/progress.md` substituindo a seção "Último bloco" e acumulando "Decisões" e "Pendências" (mantenha o arquivo curto: remova pendências resolvidas, resuma decisões antigas). Formato:

```markdown
# Progresso

## Último bloco
- Bloco: B07 · feat/auth-backend
- Data: YYYY-MM-DD
- Feito: <resumo em 2–4 linhas>
- Não feito / adiado: <o que ficou de fora do escopo do bloco e por quê>
- Verificar no PR: <itens de DONE que exigem checagem manual>

## Próximo
- Bloco: <ID · branch>
- Atenção: <o que a próxima execução precisa saber antes de começar>

## Decisões
- <data> · <decisão> — <motivo curto>

## Pendências e dúvidas em aberto
- <item> — <contexto>

## Ações manuais necessárias
- <ex.: copiar nova variável X para o .env local>
```

3. Commit: `docs: update progress after <bloco>`.

## 6. Verificação final

1. Rode o gate completo + `npm run build` uma última vez na branch.
2. `git log main..HEAD --oneline` para listar os commits.
3. `git status` deve estar limpo.

## 7. Relatório para o Eduardo

Responda no chat, em pt-BR, curto e direto:

- **Bloco e branch**
- **Commits** (lista do `git log main..HEAD --oneline`)
- **O que foi feito** (2–5 bullets)
- **O que não foi feito dentro do escopo** e por quê
- **Verificar no PR** (checagens manuais)
- **Ações manuais** (ex.: nova env, `npm run db:migrate`, `npm install`)
- **Decisões tomadas** e **dúvidas** que precisam de resposta
- **Próximo bloco** sugerido
- **PR**: título sugerido + descrição pronta para colar (resumo, mudanças, como testar)
- Comando para ele: `git push -u origin <branch>`

## Regras absolutas

- Nunca `git push`, merge, rebase de `main`, `reset --hard`, `--force` ou alteração de commits que já estão em `main`.
- Nunca ler, imprimir, criar ou editar `.env` (só `.env.example`).
- Nunca executar tasks [MANUAL].
- Nunca implementar algo fora do bloco atual ou do Backlog.
- Um bloco por execução do `/next`.
