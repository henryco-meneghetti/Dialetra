<p align="center">
  <img src="docs/banner.png" alt="Dialetra, jogo de palavras em português" width="720">
</p>

<p align="center">
  Descubra palavras secretas de 5 letras, sozinhas ou de duas e quatro ao mesmo tempo. Inspirado no <a href="https://term.ooo/">Termo</a> e no <a href="https://www.nytimes.com/games/wordle/index.html">Wordle</a>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
</p>

---

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/jogando.png" alt="Partida em andamento no celular" width="240"><br><sub>Partida em andamento</sub></td>
    <td align="center"><img src="docs/vitoria.png" alt="Tela de vitória no celular" width="240"><br><sub>Acertou a palavra</sub></td>
  </tr>
</table>

## Como jogar

Você tem algumas tentativas para descobrir a palavra. Depois de cada palpite, as letras mudam de cor:

- 🟩 **Verde:** a letra está na palavra e no lugar certo
- 🟨 **Amarelo:** a letra está na palavra, mas em outro lugar
- 🟥 **Vermelho:** a letra não está na palavra

A palavra pode ter letras repetidas, como em *amada*.

## Modos de jogo

- **Diário:** um desafio por dia, o mesmo para todo mundo. O progresso fica salvo, então dá para fechar a página e continuar depois, e um novo desafio começa à meia-noite.
- **Livre:** quantas partidas quiser, com três níveis de dificuldade.
- **Solo, Dueto e Quarteto:** uma, duas ou quatro palavras ao mesmo tempo. Cada palpite vale para todas as palavras que faltam, e as teclas se dividem em partes, uma cor para cada palavra.

| Tentativas | Fácil e Diário | Médio | Difícil |
| --- | --- | --- | --- |
| Solo | 6 | 5 | 4 |
| Dueto | 7 | 6 | 5 |
| Quarteto | 9 | 8 | 7 |

## Funcionalidades

- Mais de 1.100 palavras secretas, todas comuns, e mais de 18 mil palavras aceitas como palpite, com plurais e conjugações
- Teclado na tela que mostra as letras já usadas, e o teclado do computador aceita letras com acento
- Um feixe de luz atravessa a linha ao revelar o palpite, acendendo cada letra na sua cor
- **Constelação da vitória:** ao acertar, as letras viram uma constelação que sobe para o céu
- **Seu céu:** cada palavra acertada vira uma estrela no fundo do jogo; em Estatísticas, "Ver meu céu" mostra todas, e tocar numa estrela mostra a palavra e a data
- Logo que acende letra por letra na abertura
- Estatísticas salvas no navegador, separadas por modo: partidas, vitórias, sequências e acertos por tentativa
- Botão para compartilhar o resultado em quadradinhos coloridos, sem entregar a palavra, com o número do desafio diário
- Sons gerados pelo próprio navegador, com botão para desligar
- Funciona no celular e no computador
- **Céu que muda com a hora:** degradê de madrugada, manhã, tarde, fim de tarde e noite, com o sol fazendo o caminho pelo céu de dia e a lua na fase real à noite (vista do hemisfério sul), montanhas em camadas e um grão leve de filme
- **Buraco negro na derrota:** as letras da última tentativa são engolidas e a palavra certa sai dele acendendo
- Estrelas cadentes ao descobrir uma palavra no Dueto e no Quarteto

## Como rodar

Não precisa instalar nada. Baixe o repositório e abra o `index.html` no navegador:

```bash
git clone https://github.com/henryco-meneghetti/Dialetra.git
```

Aberto direto do computador, o jogo aceita como palpite só as palavras secretas, porque o navegador bloqueia a leitura de `dados/palpites.txt`. Para testar com a lista completa, rode um servidor local na pasta do projeto, por exemplo com o Live Server do VS Code ou com:

```bash
python -m http.server
```

e abra `http://localhost:8000`.

## Palavras

- `script/palavras.js`: as palavras secretas, escolhidas para serem conhecidas
- `dados/palpites.txt`: todas as palavras de 5 letras aceitas como palpite, uma por linha

O desafio diário embaralha as palavras secretas com uma semente fixa, então todo mundo recebe as mesmas palavras no mesmo dia, e uma palavra só se repete no mesmo modo depois que a lista inteira for usada. Por isso, incluir ou tirar palavras secretas muda os desafios dos dias seguintes.

A lista de palpites vem do dicionário do corretor ortográfico do LibreOffice. Para gerar de novo, use `ferramentas/gerar_palpites.py`. As fontes e licenças estão em [`dados/CREDITOS.md`](dados/CREDITOS.md).

## Testes

As regras do jogo (cores das letras, número do dia, escolha das palavras e fase da lua) ficam em `script/logica.js`, separadas da página, e têm testes em `testes/`. Para rodar, com o Node.js 20 ou mais novo:

```bash
node --test
```

## Tecnologias

HTML, CSS e JavaScript puro, sem bibliotecas. O fundo, as estrelas cadentes e as constelações usam a API Canvas, e as estatísticas, o progresso do desafio diário e as estrelas do seu céu ficam no `localStorage`. Os testes usam o executor de testes que já vem no Node.js.

## Autor

Feito por [Henryco Meneghetti](https://www.linkedin.com/in/henryco-meneghetti-1659b035b/).
