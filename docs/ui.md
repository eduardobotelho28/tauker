# UI

Tema dark único, visual de interface de chat: fundo liso, superfícies um tom acima, sem sombras pesadas nem gradientes. CSS puro, sem Tailwind nem UI kit.

## Tokens

Todos em `src/app/globals.css`. É o único arquivo onde um valor hex pode aparecer; componentes usam sempre `var(--token)`.

- **Cores:** `--bg` (fundo), `--surface` (cards, modais, composer), `--surface-2` (hover, inputs), `--border`, `--text`, `--text-muted`, `--primary` / `--primary-hover` (ações, foco, marca), `--primary-soft` (bolha do usuário, opção selecionada), `--accent`, `--warning`, `--danger`. Extras: `--on-primary` (texto sobre botão roxo) e `--overlay` (fundo do modal).
- **Espaçamento:** escala de 4px, `--space-1` (4px) até `--space-16` (64px).
- **Raios:** `--radius` (12px, cards e modais), `--radius-control` (8px, botões e inputs), `--radius-pill`.
- **Tipografia:** `--font-ui` (Inter) para tudo; `--font-brand` (Fredoka) só para a marca. Tamanhos `--text-xs` a `--text-2xl`. As fontes vêm do `next/font` no `layout.tsx`.
- **Foco:** `:focus-visible` global com `--focus-ring` (anel roxo com respiro). Não remova o foco em componente; se precisar mudar, troque o anel, não o esconda.

Tons do mascote (`--mascot-cap`, `--mascot-cap-band`, `--mascot-eye`, `--mascot-cheek`) existem só para o `Mascot`; não use em outros componentes.

O texto do botão primário usa `--on-primary` (escuro): branco sobre `--primary` não passa contraste AA.

## Uso de cor

- Roxo (`--primary`) é para ação e foco. Não use para texto decorativo.
- Verde, amarelo e vermelho têm significado: sucesso/nota boa, nota média, erro/nota baixa. Notas: `>= 8` accent, `5–7.9` warning, `< 5` danger.
- Mensagem da IA não tem bolha (texto direto no fundo); mensagem do usuário fica em bolha `--primary-soft`, à direita.

## Primitivos (`src/components/ui/`)

- `Button`: `variant` `primary` (padrão), `ghost` ou `danger`; `loading` desabilita, mostra spinner e marca `aria-busy`. `type` padrão é `button`.
- `TextField` e `TextArea`: `label` obrigatório (ligado ao input via `useId`), `error` (vermelho, `aria-invalid` + `aria-describedby`) e `showCount` para mostrar `atual/maxLength`. O contador só funciona com `value` controlado.
- `SegmentedControl`: grupo de opções exclusivas (ex.: dificuldade). É um `radiogroup` com um só tab stop; setas, Home e End mudam a seleção.
- `Modal`: `<dialog>` nativo aberto com `showModal()`, que já dá trap de foco, ESC e fundo inerte. Fecha também no clique fora e no botão "Fechar". Controlado por `open` + `onClose`; `wide` deixa o diálogo com 720px (usado no histórico).
- `Badge`: rótulo pequeno com `tone` `neutral`, `primary`, `accent`, `warning` ou `danger`.

## Marca (`src/components/brand/`)

- `Mascot`: SVG inline do `brand/mascot.svg`, com as cores ligadas aos tokens. Props `size` (largura em px; altura na proporção 4:5), `state` (`idle`, `thinking` ou `greeting`) e `label` (sem ele, é decorativo e fica `aria-hidden`). Em `thinking` o olho pisca, a borla balança e o corpo "respira"; tudo em CSS. Com `prefers-reduced-motion`, em vez de se mexer, ele pulsa a opacidade, porque é um indicador de espera. Use o `thinking` no lugar de spinner enquanto a IA responde. O `greeting` é o da tela inicial (`MascotGreeting`): flutua, de tempos em tempos dá um pulinho inclinado, pisca, balança a borla e pula ao passar o mouse. Ao lado, um balão alterna cumprimentos curtos em inglês.
- `Wordmark`: "tauk" em `--text` + "er" em `--primary`, em Fredoka. Prop `size` (font-size em px).
- `Logo`: mascote + wordmark lado a lado.
- Favicon (`src/app/icon.svg`) e apple icon (`src/app/apple-icon.png`) são servidos pelo Next a partir do `src/app/`. Demais assets ficam em `public/brand/` (versões on-light para fundo claro, PNGs em vários tamanhos). As fontes originais ficam em `brand/`.
- Não existe `mascot.png`; o `Mascot` usa sempre o SVG inline. Se um PNG for adicionado em `public/brand/`, ele pode ser usado só no estado `idle`.
- O `themeColor` do `layout.tsx` repete o hex de `--bg`: o metadata do Next não lê variáveis CSS.

## CSS Modules

- Cada componente tem seu `PascalCase.module.css` ao lado do `.tsx`. Classes em camelCase (`styles.labelLoading`).
- Variantes viram classes (`styles[variant]`); estado vem de atributos ARIA quando existe um (`[aria-checked="true"]`, `[aria-invalid="true"]`), para o estilo seguir a semântica.
- Nada de estilo global fora do `globals.css`. Utilitário global disponível: `.visually-hidden`.
- Animações respeitam `prefers-reduced-motion` (regra global no `globals.css`). A exceção são os indicadores de carregamento marcados com `data-motion="essential"` (spinner do `Button` e mascote em `thinking`): um spinner parado parece travamento, então eles continuam animando, numa versão mais calma. Enquanto a IA responde, aparece também um texto visível ("O professor está escrevendo…" no chat, "Preparando sua conversa…" ao iniciar).
- Layout precisa funcionar a partir de 360px de largura.

## Tela do chat

`ChatScreen` (`features/chat/components/`) é a tela principal. Ela recebe o estado de hoje carregado pelo servidor (`initialToday`) e muda de forma conforme o `state`:

- `none` ou `expired`: estado vazio. O aluno escolhe a dificuldade e clica em "Iniciar sessão de hoje". Se a última sessão expirou, aparece um aviso explicando. Se ainda não pode começar, o botão dá lugar à contagem regressiva.
- `active`: no topo, o tema (título em inglês e rótulo em pt-BR), o nível e o turno (`3/5`). Abaixo, a conversa e o composer fixo no rodapé.
- `evaluating`, `completed`, `evaluation_failed` e `terminated`: a conversa continua visível, o composer some e dá lugar a um aviso final com a contagem até a próxima sessão.
- `evaluating`: o cliente chama a avaliação automaticamente, tanto logo após o 5º turno quanto ao recarregar a página. Enquanto isso, aparece o mascote em `thinking` com "Seu professor está avaliando…". O endpoint é idempotente, e uma `ref` evita duas chamadas na mesma tela.
- `completed`: o `ResultCard` aparece no fim da conversa.
- `evaluation_failed`: o aviso final ganha o botão "Tentar avaliar novamente". Se o retry esbarrar no rate limit, aparece a mensagem de espera.

Detalhes que valem lembrar:

- As mensagens da IA aparecem como texto puro e as do aluno numa bolha `--primary-soft` à direita. A mensagem enviada aparece na hora, com o mascote em `thinking` logo abaixo. A lista rola até o fim sozinha, sem animação quando há `prefers-reduced-motion`.
- No composer, Enter envia e Shift+Enter quebra a linha. Ele cresce até 200px, mostra o contador de caracteres e bloqueia mensagem curta, mensagem acima de 500 caracteres e envio em andamento.
- Quando a mensagem é recusada, o texto volta para o composer e um aviso inline explica o motivo e quantas tentativas restam. Em erro de rede, 429 ou IA fora, o texto também volta e o aviso oferece "Tentar de novo". Todo código de erro da API tem mensagem pt-BR em `chat-messages.ts`, e o typecheck falha se faltar uma.
- O `Countdown` guarda o próprio estado. Só ele re-renderiza a cada segundo, não a lista. Ao zerar, recarrega o estado de hoje.
- Login e logout recarregam o estado de hoje e remontam a tela, porque a sessão é de outra identidade.

## Card de resultado

`ResultCard` (`features/evaluation/components/`) mostra, nesta ordem:

1. a nota geral em destaque, formatada em pt-BR (`7,4`);
2. o resumo;
3. os 5 critérios com o nome em pt-BR, uma barra e o valor;
4. as correções, com o original riscado (`<del>`), o corrigido (`<ins>`) e a explicação;
5. os pontos fortes e os pontos a melhorar.

A nota geral, as barras e os valores usam a cor de `scoreTone`. As barras são decorativas (`aria-hidden`): o leitor de tela lê "Nota geral: 7,4 de 10" e "Gramática 6 de 10". Para anônimos, o card termina com o convite para criar uma conta.

## Histórico

O modal "Histórico" (`features/history/components/HistoryModal.tsx`) abre pelo botão do header, que só aparece para quem está logado. Ele tem duas telas dentro do mesmo diálogo, sem rota nova:

- **Lista:** as 10 últimas sessões, cada uma como um botão com o tema em pt-BR, a data (`3 de dez. de 2026`), o nível e a nota com a cor de `scoreTone`. Sem nota, mostra "Expirada", "Em andamento" ou "Sem nota". Sem sessões, mostra o mascote e uma mensagem de estado vazio.
- **Detalhe:** a conversa em modo leitura (o mesmo `MessageList` do chat, sem rolar para o fim) e o mesmo `ResultCard`. Sem avaliação, um aviso explica por que a sessão ficou sem nota. O botão "Voltar para a lista" recebe o foco ao abrir o detalhe, para quem navega por teclado.

O carregamento usa o mascote `thinking`, e um erro mostra o aviso com "Tentar de novo". A data vem do `localDate` gravado, formatado em UTC para não mudar de dia por causa do fuso do navegador.

## Telas de estado

`StatusScreen` (`components/layout/`) é a tela cheia com o mascote, um título, um texto e uma ação. É usada por:

- `loading.tsx` e pelo fallback do `<Suspense>` da página: mascote `thinking` e "Carregando…";
- `not-found.tsx`: "Página não encontrada", com link para o chat;
- `error.tsx`: "Algo deu errado", com "Tentar de novo" (`retry` do Next) e link para o início. Em produção, erro do servidor chega com mensagem genérica; a tela mostra só o `digest`, que liga o relato ao log do servidor.

## Acessibilidade

- O foco segue a ação do aluno: ao iniciar a sessão, vai para o campo de mensagem; quando o resultado aparece, vai para o título "Resultado da sessão" (o campo de mensagem some nesse momento). Ao recarregar a página, o foco não é movido.
- Uma região `role="status"` só para leitores de tela anuncia "Seu professor está avaliando…" e depois "Avaliação pronta. Nota geral 7,4 de 10.". A lista de mensagens é um `role="log"`, então cada resposta nova é anunciada.
- O contador da próxima sessão fica dentro de avisos `role="status"`: os dígitos que mudam a cada segundo são `aria-hidden`, e o leitor de tela ouve o horário fixo ("às 00:00").
- A tela do chat tem um `<h1>` só para leitores de tela ("Conversa de hoje"); a tela inicial usa o título visível.
- No histórico, cada linha tem um `aria-label` com as partes separadas por vírgula, e ao voltar do detalhe o foco retorna à linha aberta.
- O reset global (`* { margin: 0 }`) tira a centralização nativa do `<dialog>`; o `Modal` devolve `margin: auto`. Listas sem marcador zeram o `padding` padrão do `ul`.

## Fim da conversa e tela inicial

Quando a conversa do dia termina (`completed`, `evaluation_failed` ou `terminated`), o aviso final traz "Voltar ao início". A tela inicial entra no modo "já conversou hoje", com o countdown da próxima sessão e "Ver conversa de hoje" para voltar ao resultado. Ao recarregar com o dia já concluído, a página abre direto nesse modo. Para usuário logado, a tela inicial mostra o `HomeSidebar`, com a sequência (abre o mesmo modal do header) e os temas favoritos (lista os salvos e abre o modal de escolha). A partir de 1280px ele fica com `position: absolute` ao lado da coluna de 760px, como um painel; abaixo disso vira uma linha de duas pílulas logo depois do mascote, para não alongar a tela.

Na tela inicial, entre o texto de boas-vindas e os controles, toca uma conversa de exemplo (`DemoChat`, esmaecida e com o selo "Exemplo" para não parecer uma conversa real): roteiros fixos em `features/chat/demo-conversations.ts`, com abertura da IA e 5 respostas do aluno. Um é sorteado ao carregar (só no cliente, para não divergir do HTML do servidor) e, ao terminar, outro diferente começa. Não chama a API nem mostra avaliação. As duas partes aparecem letra a letra: o aluno num ritmo de pessoa, a IA mais rápida, como streaming. A digitação continua com `prefers-reduced-motion`, porque é só o texto mudando no lugar, sem movimento; só o cursor deixa de piscar.

## Visitante anônimo

No header, ao lado de "Entrar", um selo "Anônimo" (borda tracejada, ícone de incógnito; só o ícone abaixo de 480px) avisa que não há conta. Ao clicar em "Iniciar sessão de hoje" sem conta, abre antes o modal `invite` (`SignUpInvite`), curto: lista os benefícios da conta (histórico, sequência de dias e temas favoritos, este ainda "em breve") e agrupa "Criar conta grátis" e "Já tenho conta" lado a lado e, abaixo de um "ou", o botão maior e sólido "Continuar sem conta" (com o foco). O convite não pode desencorajar a prática: continuar sem conta é a opção mais visível. Se o início falhar, o erro aparece na tela inicial. Quem cria conta pelo convite volta para a tela inicial já logado e clica em iniciar de novo.
