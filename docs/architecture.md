# Arquitetura

## Visão geral

O Tauker é uma SPA dentro de um app Next.js (App Router). Existe uma página só, `/`, e o back-end são Route Handlers em `src/app/api/**` no mesmo projeto. Não há servidor separado.

- `src/app/page.tsx` é Server Component: carrega o estado inicial (usuário e sessão de hoje, a partir dos próximos blocos) e entrega para o client component raiz `App` (`src/features/app/App.tsx`).
- A tela principal é sempre o chat. Login, cadastro, histórico e detalhe do histórico abrem em modais por cima dela.
- O cliente nunca é fonte da verdade da conversa: o histórico da sessão vive no banco e o servidor o lê a cada mensagem.

## Camadas do back-end

O fluxo é sempre **route handler → service → repository / lib**.

- **Route handler** (`src/app/api/**/route.ts`): lê a request, valida com Zod, resolve quem está chamando (usuário logado ou anônimo), chama um service e monta a resposta. Não tem regra de negócio.
- **Service** (`features/*/x.service.ts`): regra de negócio. Recebe dados tipados e não conhece `Request`/`Response`. Pode chamar repositories e `lib/ai`.
- **Repository** (`features/*/x.repository.ts`): único lugar com queries Drizzle. Funções pequenas, sem lógica.
- **Rules** (`features/*/x.rules.ts`): funções puras (datas, transições de status, sorteio de tema, nota). Recebem tudo por parâmetro, inclusive `now` e `random`, para serem testáveis sem mocks.

Erros da API seguem um formato só: `{ error: { code, message } }` com o status HTTP certo. Os códigos ficam em `src/lib/http/error-codes.ts` e o `message` é uma dica em inglês para quem desenvolve; o texto em pt-BR para o usuário é escolhido no front a partir do `code`. `parseBody` valida o corpo com Zod e já devolve o 400; no cliente, `apiFetch` valida a resposta com um schema e transforma erros em `ApiError`.

Módulos que só rodam no servidor (env, db, ai, services, repositories) importam `server-only`, o que quebra o build se alguém os importar no cliente.

O provider de IA fica isolado em `src/lib/ai/client.ts`: é o único arquivo que importa SDK de provider. Fora isso, nada de interfaces ou camadas "para trocar depois".

## Estrutura de pastas

- `src/app/`: rotas do Next (`page.tsx`, `layout.tsx`, `api/`), `globals.css` com os tokens e os ícones.
- `src/components/`: componentes sem regra de negócio. `ui/` são os primitivos (Button, Modal…), `brand/` a marca, `layout/` a casca (AppShell, Header).
- `src/features/<feature>/`: tudo de uma feature junto: componentes, service, repository, schemas, rules e `api.ts` (chamadas fetch do cliente). `features/app/` guarda o client root e o gerenciador de modais.
- `src/lib/`: infraestrutura compartilhada (env, db, ai, http, rate limit, identidade do requester).
- `src/config/`: constantes de produto (limites, lista de temas).
- `drizzle/`: migrations geradas. `scripts/`: cleanup e eval. `brand/`: fontes originais dos assets.

Uma feature só cria os arquivos que usa; não há pasta vazia "para o futuro".

## Estado no cliente

`useState`/`useReducer` locais, mais um contexto pequeno para modais. Sem Redux, Zustand ou React Query. Preferências puramente locais (como a última dificuldade escolhida) ficam em `localStorage`, sempre com try/catch e lidas só depois da hidratação.

## Fluxo de modais

`ModalProvider` (`src/features/app/ModalProvider.tsx`) envolve o app e expõe `useModal()` com `openModal(name, props)` e `closeModal()`.

- Só existe um modal aberto por vez. Abrir outro substitui o atual.
- Cada nome de modal tem um tipo de props em `ModalPropsMap`; o TypeScript não deixa abrir um modal com as props de outro.
- O provider renderiza um único `Modal` (`<dialog>` nativo com `showModal()`), escolhendo título e conteúdo pelo nome. ESC, clique fora e o botão "Fechar" chamam `closeModal`.
- Ao abrir, o provider guarda o elemento focado; ao fechar, devolve o foco para ele. Se um modal for trocado por outro, o foco volta para quem abriu o primeiro.

Para adicionar um modal: inclua o nome e as props em `ModalPropsMap`, adicione o `case` em `renderModal` e chame `openModal("nome", props)` de onde precisar.
