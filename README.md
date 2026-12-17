<p align="center">
  <img src="docs/banner.png" alt="Dialetra, jogo de palavras em português" width="800">
</p>

<p align="center">
  <strong>Descubra palavras secretas de 5 letras sob um céu que muda com a hora do dia.</strong><br>
  Desafio diário, modo livre e partidas com uma, duas ou quatro palavras ao mesmo tempo.<br>
  Inspirado no <a href="https://term.ooo/">Termo</a> e no <a href="https://www.nytimes.com/games/wordle/index.html">Wordle</a>.
</p>

<p align="center">
  <a href="https://dialetra.netlify.app"><img src="https://img.shields.io/badge/Jogar%20agora-dialetra.netlify.app-1fb862?style=for-the-badge" alt="Jogar agora em dialetra.netlify.app"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Canvas_2D-0b1230" alt="Canvas 2D">
  <img src="https://img.shields.io/badge/testes-node_----test-339933?logo=nodedotjs&logoColor=white" alt="Testes com node --test">
</p>

---

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/jogando.jpg" alt="Partida no Solo, com o sol da manhã no céu" width="240"><br><sub>Solo, de manhã</sub></td>
    <td align="center"><img src="docs/quarteto.jpg" alt="Partida no Quarteto, com o sol se pondo atrás das montanhas" width="240"><br><sub>Quarteto, no fim da tarde</sub></td>
    <td align="center"><img src="docs/constelacao.jpg" alt="As letras da palavra certa viram uma constelação" width="240"><br><sub>Constelação da vitória</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/buraco-negro.jpg" alt="Buraco negro engolindo as letras e mostrando a palavra certa" width="240"><br><sub>Buraco negro na derrota</sub></td>
    <td align="center"><img src="docs/meu-ceu.jpg" alt="Tela Ver meu céu, com as estrelas das palavras acertadas" width="240"><br><sub>Seu céu, com as palavras acertadas</sub></td>
    <td align="center"><img src="docs/computador.jpg" alt="Partida no Dueto no computador, à tarde" width="240"><br><sub>Dueto, no computador</sub></td>
  </tr>
</table>

## Como jogar

Jogue em **[dialetra.netlify.app](https://dialetra.netlify.app)**, no celular ou no computador. Você tem algumas tentativas para descobrir a palavra, e depois de cada palpite as letras mudam de cor:

- 🟩 **Verde:** a letra está na palavra e no lugar certo
- 🟨 **Amarelo:** a letra está na palavra, mas em outro lugar
- 🟥 **Vermelho:** a letra não está na palavra

A palavra pode ter letras repetidas, como em *amada*. Acentos e cedilha não contam: digite só as letras.

## Modos de jogo

- **Diário:** um desafio por dia, o mesmo para todo mundo. O progresso fica salvo, então dá para fechar a página e continuar depois, e um novo desafio começa à meia-noite.
- **Livre:** quantas partidas quiser, com três níveis de dificuldade.
- **Solo, Dueto e Quarteto:** uma, duas ou quatro palavras ao mesmo tempo. Cada palpite vale para todas as palavras que faltam, e as teclas se dividem em partes, uma cor para cada palavra.

| Tentativas | Fácil e Diário | Médio | Difícil |
| --- | --- | --- | --- |
| Solo | 6 | 5 | 4 |
| Dueto | 7 | 6 | 5 |
| Quarteto | 9 | 8 | 7 |

## O visual

- **Céu que muda com a hora:** o fundo passa por madrugada, manhã, tarde, fim de tarde e noite, seguindo o relógio de quem joga. De dia o sol faz o caminho pelo céu; à noite aparece a lua na fase real do dia, desenhada como se vê do hemisfério sul. Tudo isso sobre montanhas em camadas e um grão leve de filme.
- **Peças de vidro:** as casas vazias são translúcidas e acendem na cor da letra quando o palpite é revelado.
- **Revelação com luz:** um feixe de luz atravessa a linha da esquerda para a direita, acendendo cada letra quando passa por ela.
- **Constelação da vitória:** ao acertar, o tabuleiro escurece e as letras da palavra viram uma constelação, que depois voa para o céu.
- **Buraco negro na derrota:** as letras da última tentativa giram para dentro de um buraco negro, e a palavra certa sai dele, letra por letra.
- **Seu céu:** cada palavra acertada vira uma estrela no fundo do jogo, sempre no mesmo lugar. Em Estatísticas, "Ver meu céu" esconde o jogo e mostra só essas estrelas; tocar numa delas mostra a palavra, a data e o modo.
- **Detalhes:** o logo acende letra por letra na abertura, e uma estrela cadente passa quando você descobre uma palavra no Dueto ou no Quarteto.

## Funcionalidades

- Mais de 1.100 palavras secretas, todas comuns, e mais de 18 mil palavras aceitas como palpite, com plurais e conjugações
- Teclado na tela que mostra as letras já usadas; o teclado do computador também funciona e aceita letras com acento
- Estatísticas salvas no navegador, separadas por modo: partidas, vitórias, sequências e acertos por tentativa
- Botão para compartilhar o resultado em quadradinhos coloridos, sem entregar a palavra, com o número do desafio diário
- Sons gerados pelo próprio navegador e vibração no celular, com botão para desligar
- Respeita a opção do sistema de reduzir movimento: com ela ligada, o céu fica parado e as animações saem

## Desempenho

O jogo foi ajustado para rodar a 60 quadros por segundo no celular e no computador, mesmo com todos os efeitos:

- O céu é desenhado numa tela só, com no máximo 1,2 milhão de pixels. O degradê, o sol, a lua e as montanhas só são redesenhados a cada minuto; as estrelas são pontinhos de luz já prontos, que só mudam de brilho.
- O céu anima a 30 quadros por segundo e fica parado enquanto as peças animam, para as letras terem prioridade.
- As animações curtas (pulinho ao digitar, tremor de palavra inválida, pulo da vitória) usam a Web Animations API, sem forçar o navegador a recalcular a página a cada tecla.
- **Proteção invisível:** se o aparelho não der conta e o jogo cair para menos de uns 25 quadros por segundo, ele alivia o visual sozinho, sem aviso. Primeiro tira o brilho em volta das peças; se ainda não bastar, o céu para de piscar e saem o feixe de luz e as sombras das letras. Em aparelhos normais nada muda.

## Instalar como app

O Dialetra pode ser instalado no celular e no computador, sem loja de aplicativos. Instalado, ele ganha um ícone na tela inicial, abre em tela cheia e funciona sem internet.

- **Android e computador (Chrome ou Edge):** o navegador oferece "Instalar app", e o botão "Instalar o jogo" também aparece em "Sobre o jogo" (ⓘ).
- **iPhone (Safari):** toque em Compartilhar e depois em "Adicionar à Tela de Início".

Por trás, um service worker (`sw.js`) guarda uma cópia dos arquivos do jogo no aparelho já na primeira visita. Com internet, o jogo sempre busca a versão mais nova e atualiza essa cópia, então cada deploy chega na hora. Sem internet, ou com a rede lenta demais, ele usa a cópia guardada. As fontes ficam no próprio site, em `fontes/`, para o jogo não depender de outro servidor.

## Como rodar localmente

Não precisa instalar nada. Baixe o repositório e abra o `index.html` no navegador:

```bash
git clone https://github.com/henryco-meneghetti/Dialetra.git
```

Aberto direto do computador, o jogo aceita como palpite só as palavras secretas, porque o navegador bloqueia a leitura de `dados/palpites.txt`. Para testar com a lista completa, rode um servidor local na pasta do projeto, por exemplo com o Live Server do VS Code ou com:

```bash
python -m http.server
```

e abra `http://localhost:8000`. O service worker só funciona assim, com um servidor: aberto direto do computador, o jogo roda normalmente, só não fica disponível sem internet.

## Estrutura do projeto

```
index.html            página do jogo
css/style.css         visual: peças, teclado, telas e efeitos
script/script.js      partida, teclado, estatísticas, telas e proteção de desempenho
script/logica.js      regras: cores das letras, desafio diário e fase da lua
script/galaxia.js     céu, estrelas, constelação e buraco negro (Canvas 2D)
script/palavras.js    palavras secretas
dados/palpites.txt    palavras aceitas como palpite
ferramentas/          script que gera a lista de palpites
testes/               testes das regras do jogo
img/                  ícones e imagem de pré-visualização ao compartilhar o link
fontes/               fontes Orbitron e Exo 2, com as licenças
manifest.webmanifest  nome, ícones e telas do jogo instalado como app
sw.js                 service worker: guarda os arquivos para o jogo abrir sem internet
robots.txt            libera o site para os buscadores e aponta o sitemap
sitemap.xml           lista das páginas para o Google
docs/                 imagens deste README
```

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

HTML, CSS e JavaScript puro, sem bibliotecas e sem etapa de build. O céu, as estrelas cadentes, a constelação e o buraco negro são desenhados com a API Canvas 2D; as animações curtas usam a Web Animations API; as estatísticas, o progresso do desafio diário e as estrelas do seu céu ficam no `localStorage`. O jogo instalável usa um Web App Manifest e um service worker com a Cache API. Os testes usam o executor de testes que já vem no Node.js.

## Autor

Feito por [Henryco Meneghetti](https://www.linkedin.com/in/henryco-meneghetti-1659b035b/).
