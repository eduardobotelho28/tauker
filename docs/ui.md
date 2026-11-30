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
- `Modal`: `<dialog>` nativo aberto com `showModal()`, que já dá trap de foco, ESC e fundo inerte. Fecha também no clique fora e no botão "Fechar". Controlado por `open` + `onClose`.
- `Badge`: rótulo pequeno com `tone` `neutral`, `primary`, `accent`, `warning` ou `danger`.

## Marca (`src/components/brand/`)

- `Mascot`: SVG inline do `brand/mascot.svg`, com as cores ligadas aos tokens. Props `size` (largura em px; altura na proporção 4:5), `state` (`idle` ou `thinking`) e `label` (sem ele, é decorativo e fica `aria-hidden`). Em `thinking` o olho pisca, a borla balança e o corpo "respira"; tudo em CSS e desligado com `prefers-reduced-motion`. Use o `thinking` no lugar de spinner enquanto a IA responde.
- `Wordmark`: "tauk" em `--text` + "er" em `--primary`, em Fredoka. Prop `size` (font-size em px).
- `Logo`: mascote + wordmark lado a lado.
- Favicon (`src/app/icon.svg`) e apple icon (`src/app/apple-icon.png`) são servidos pelo Next a partir do `src/app/`. Demais assets ficam em `public/brand/` (versões on-light para fundo claro, PNGs em vários tamanhos). As fontes originais ficam em `brand/`.
- Não existe `mascot.png`; o `Mascot` usa sempre o SVG inline. Se um PNG for adicionado em `public/brand/`, ele pode ser usado só no estado `idle`.
- O `themeColor` do `layout.tsx` repete o hex de `--bg`: o metadata do Next não lê variáveis CSS.

## CSS Modules

- Cada componente tem seu `PascalCase.module.css` ao lado do `.tsx`. Classes em camelCase (`styles.labelLoading`).
- Variantes viram classes (`styles[variant]`); estado vem de atributos ARIA quando existe um (`[aria-checked="true"]`, `[aria-invalid="true"]`), para o estilo seguir a semântica.
- Nada de estilo global fora do `globals.css`. Utilitário global disponível: `.visually-hidden`.
- Animações respeitam `prefers-reduced-motion` (regra global no `globals.css`).
- Layout precisa funcionar a partir de 360px de largura.
