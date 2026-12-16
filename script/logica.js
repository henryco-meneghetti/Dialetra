// Regras do jogo que não dependem da página: verificação dos palpites e escolha das palavras.
// Ficam separadas do script.js para poderem ser testadas com o Node (veja testes/logica.test.js).
(function (raiz) {
    const TAMANHO = 5;

    // Data do desafio diário #1 (o mês começa em 0: 11 é dezembro)
    const INICIO_DIARIO = { ano: 2026, mes: 11, dia: 16 };
    const UM_DIA = 24 * 60 * 60 * 1000;

    // Devolve "verde", "amarelo" ou "vermelho" para cada letra do palpite.
    // Os verdes são marcados primeiro, para letras repetidas serem contadas certo.
    function verificarPalavra(palavra, secreta) {
        const resultado = [];
        const letrasDisponiveis = {};

        for (const letra of secreta)
            letrasDisponiveis[letra] = (letrasDisponiveis[letra] || 0) + 1;

        for (let i = 0; i < TAMANHO; i++) {
            if (palavra[i] === secreta[i]) {
                resultado[i] = "verde";
                letrasDisponiveis[palavra[i]]--;
            }
        }
        for (let i = 0; i < TAMANHO; i++) {
            if (resultado[i]) continue;
            const letra = palavra[i];
            if (letrasDisponiveis[letra] > 0) {
                resultado[i] = "amarelo";
                letrasDisponiveis[letra]--;
            } else {
                resultado[i] = "vermelho";
            }
        }
        return resultado;
    }

    // Número do desafio diário na data do relógio do jogador.
    // As datas são convertidas para UTC só para a conta não sofrer com o horário de verão.
    function numeroDoDia(data = new Date()) {
        const hoje = Date.UTC(data.getFullYear(), data.getMonth(), data.getDate());
        const inicio = Date.UTC(INICIO_DIARIO.ano, INICIO_DIARIO.mes, INICIO_DIARIO.dia);
        return Math.round((hoje - inicio) / UM_DIA) + 1;
    }

    // Milissegundos que faltam para a meia-noite, quando muda o desafio diário
    function msAteAmanha(data = new Date()) {
        const amanha = new Date(data.getFullYear(), data.getMonth(), data.getDate() + 1);
        return amanha - data;
    }

    // Gerador de números pseudoaleatórios com semente (algoritmo mulberry32).
    // A mesma semente gera sempre a mesma sequência, em qualquer navegador:
    // é isso que faz todo mundo receber as mesmas palavras no desafio diário.
    function geradorComSemente(semente) {
        let estado = semente >>> 0;
        return function () {
            estado = (estado + 0x6d2b79f5) >>> 0;
            let t = estado;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    // Embaralhamento de Fisher-Yates
    function embaralhar(lista, aleatorio) {
        const copia = lista.slice();
        for (let i = copia.length - 1; i > 0; i--) {
            const j = Math.floor(aleatorio() * (i + 1));
            [copia[i], copia[j]] = [copia[j], copia[i]];
        }
        return copia;
    }

    const ordensDiarias = new Map();

    // Palavras do desafio diário. Cada quantidade de palavras (1, 2 ou 4) tem a própria
    // ordem embaralhada, e cada dia pega as próximas da fila: uma palavra só volta a
    // aparecer no mesmo modo depois que a lista inteira for usada.
    // Atenção: incluir ou tirar palavras secretas muda os desafios dos dias seguintes.
    function palavrasDoDia(lista, quantidade, dia) {
        const chave = quantidade + "|" + lista.length;
        if (!ordensDiarias.has(chave)) {
            const unicas = Array.from(new Set(lista)).sort();
            ordensDiarias.set(chave, embaralhar(unicas, geradorComSemente(20261216 + quantidade)));
        }
        const ordem = ordensDiarias.get(chave);
        const inicio = (dia - 1) * quantidade;
        const escolhidas = [];
        for (let i = 0; i < quantidade; i++) {
            const posicao = (((inicio + i) % ordem.length) + ordem.length) % ordem.length;
            escolhidas.push(ordem[posicao]);
        }
        return escolhidas;
    }

    // Sorteia palavras diferentes entre si para o modo livre, evitando as da partida anterior
    function sortearPalavras(lista, quantidade, evitar = [], aleatorio = Math.random) {
        const unicas = Array.from(new Set(lista));
        let candidatas = unicas.filter(p => !evitar.includes(p));
        if (candidatas.length < quantidade) candidatas = unicas;
        return embaralhar(candidatas, aleatorio).slice(0, quantidade);
    }

    // Fase da lua entre 0 e 1: 0 é lua nova, 0,25 quarto crescente, 0,5 cheia e 0,75 quarto minguante.
    // Conta os dias desde uma lua nova conhecida (6/1/2000, 18h14 UTC) e divide pelo mês lunar.
    const LUA_NOVA_REFERENCIA = Date.UTC(2000, 0, 6, 18, 14);
    const MES_LUNAR = 29.530588853;

    function faseDaLua(data = new Date()) {
        const dias = (data.getTime() - LUA_NOVA_REFERENCIA) / UM_DIA;
        return (((dias / MES_LUNAR) % 1) + 1) % 1;
    }

    const api = {
        TAMANHO,
        faseDaLua,
        verificarPalavra,
        numeroDoDia,
        msAteAmanha,
        geradorComSemente,
        palavrasDoDia,
        sortearPalavras
    };

    if (typeof module !== "undefined" && module.exports) module.exports = api;
    else raiz.DialetraLogica = api;
})(typeof window !== "undefined" ? window : globalThis);
