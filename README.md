# Tauker

**Sua prática diária de inglês.** Uma conversa curta por dia com uma IA que puxa assunto, responde como gente e, no fim, te dá nota e dicas em português.

![Tela inicial do Tauker](docs/assets/home.png)

## A ideia

Fluência vem de constância, não de maratona. O Tauker propõe um hábito pequeno: **uma conversa por dia, de no máximo 5 mensagens suas**. Leva poucos minutos, cabe em qualquer rotina e, como cada dia traz um assunto diferente, você nunca sabe sobre o que vai falar. Isso faz o inglês sair de verdade, sem roteiro decorado.

## Como funciona

1. **Escolha o nível:** iniciante, intermediário ou avançado. O nível muda tanto o jeito como a IA conversa quanto o rigor da avaliação.
2. **Receba um assunto:** o Tauker sorteia um tema (sua rotina, uma viagem, um filme, "o dinheiro compra felicidade?"…) e a IA abre a conversa com uma pergunta.
3. **Converse:** você responde em inglês, e a IA reage ao que você disse e mantém o papo andando. São até 5 mensagens suas; na última, ela encerra a conversa.
4. **Veja sua nota:** um professor virtual lê só as suas mensagens e devolve a avaliação, em português.

A conversa é em inglês; a interface e todo o feedback são em português.

## Como você é avaliado

Ao fim da conversa, o professor dá uma nota de **0 a 10** em cinco critérios, todos com o mesmo peso:

- **Gramática:** tempos verbais, concordância, estrutura das frases.
- **Vocabulário:** variedade e precisão das palavras.
- **Coerência:** se as respostas fazem sentido e se conectam com a pergunta.
- **Engajamento:** se você desenvolve o assunto em vez de responder o mínimo.
- **Ortografia:** escrita correta das palavras.

A **nota geral** é a média dos cinco. A avaliação é sempre **relativa ao nível escolhido**: um iniciante não é cobrado como um avançado.

Junto com a nota vêm:

- **Correções:** trechos que você escreveu, a versão corrigida e uma explicação curta.
- **Pontos fortes** e **pontos a melhorar**.
- Um **resumo** da sua conversa.

![Resultado de uma sessão](docs/assets/result-mock.png)

## Regras do jogo

- **Uma sessão por dia**, contada no seu fuso horário. Começou e precisou sair? Dá para retomar no mesmo dia. Se o dia virar no meio, a sessão expira sem nota.
- **Só vale inglês de verdade.** Mensagens em outro idioma, sem sentido, ofensivas ou tentando "conversar com o sistema" são recusadas e **não gastam turno**. Depois de 3 recusas, a sessão é encerrada sem nota.
- **Fugir do assunto é permitido:** a IA puxa de volta ao tema, mas o critério de engajamento sente.

## Com conta ou sem conta

Dá para usar **sem cadastro**: você faz sua conversa diária normalmente, só não guarda nada.

Com uma **conta grátis** (nome, email e senha), você ganha:

- **Histórico** das suas últimas 10 conversas, com a transcrição, a nota e as correções.
- **Sequência de dias:** um foguinho no topo da tela conta quantos dias seguidos você praticou. Pulou um dia, volta para o zero.
- **Temas favoritos:** marque o que você curte (filmes, videogames, música, viagens, esportes e mais 10 opções) e o professor passa a puxar esses assuntos com mais frequência.

## Rodando localmente

Você precisa de **Node 22**, **npm** e **Docker**.

```bash
npm install
cp .env.example .env
npm run db:up        # sobe o Postgres no Docker
npm run db:migrate   # cria as tabelas
npm run dev
```

Abra http://localhost:3000.

O `.env` copiado já roda em **modo mock**: a IA é simulada com respostas fixas, então dá para usar o app inteiro sem chave e sem custo. Para conversar com a IA de verdade, crie uma chave no [Google AI Studio](https://aistudio.google.com/apikey) e, no `.env`, defina `AI_PROVIDER=google` e `GOOGLE_GENERATIVE_AI_API_KEY=<sua chave>`.

Todos os comandos, a configuração do Gemini e a solução de problemas comuns estão em [docs/development.md](docs/development.md). Arquitetura, banco, IA, segurança e deploy, na [documentação técnica](docs/README.md).
