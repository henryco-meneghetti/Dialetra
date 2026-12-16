document.addEventListener("DOMContentLoaded", () => {
    const { TAMANHO, verificarPalavra, numeroDoDia, msAteAmanha, palavrasDoDia, sortearPalavras } = window.DialetraLogica;

    // Tentativas de cada modo em cada dificuldade. No desafio diário vale sempre o fácil,
    // para todo mundo jogar com as mesmas regras e poder comparar o resultado.
    const TENTATIVAS = {
        solo: { facil: 6, medio: 5, dificil: 4 },
        dueto: { facil: 7, medio: 6, dificil: 5 },
        quarteto: { facil: 9, medio: 8, dificil: 7 }
    };
    const QUANTIDADE = { solo: 1, dueto: 2, quarteto: 4 };
    const NOMES_MODO = { solo: "Solo", dueto: "Dueto", quarteto: "Quarteto" };
    const NOMES_DIFICULDADE = { facil: "Fácil", medio: "Médio", dificil: "Difícil" };
    const NOMES_TIPO = { diario: "Diário", livre: "Livre" };
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const app = document.querySelector(".app");
    const areaJogo = document.getElementById("tabuleiro");
    const teclado = document.querySelectorAll("#keyboard .key");
    const aviso = document.getElementById("aviso");
    const btnNovaPartida = document.getElementById("novaPartida");
    const seletorModo = document.getElementById("modoJogo");
    const seletorDificuldade = document.getElementById("dificuldade");
    const botoesTipo = document.querySelectorAll(".opcao-tipo");
    const contagemTopo = document.getElementById("contagemTopo");

    // Escolhas do jogador, lembradas entre visitas. A dificuldade ficava em "dialetraModo"
    // nas versões antigas, então ela ainda é lida de lá na primeira vez.
    let tipo = valorValido(lerLocal("dialetraTipo", "diario"), NOMES_TIPO, "diario");
    let modo = valorValido(lerLocal("dialetraModoJogo", "solo"), NOMES_MODO, "solo");
    let dificuldade = valorValido(
        lerLocal("dialetraDificuldade", lerLocal("dialetraModo", "facil")),
        NOMES_DIFICULDADE,
        "facil"
    );

    // Partida em andamento
    let partida = null;     // { tipo, modo, dificuldade, dia, maxTentativas, secretas, palpites, resolvidas, fim, venceu }
    let tabuleiros = [];    // um por palavra secreta: { el, linhas }
    let estadoTeclas = [];  // para cada tabuleiro, a melhor cor já vista de cada letra
    let rascunho = [];      // letras digitadas na linha atual
    let linhaAtual = 0;
    let colunaAtual = 0;
    let jogoAtivo = false;
    let revelando = false;
    let ultimasSecretas = [];

    // Palavras aceitas como palpite: as secretas e a lista grande de dados/palpites.txt.
    // Se a lista não carregar (por exemplo, abrindo o index.html direto do computador),
    // o jogo continua aceitando as palavras secretas.
    const palavrasAceitas = new Set(palavras);
    if (location.protocol !== "file:") {
        fetch("dados/palpites.txt")
            .then(resposta => (resposta.ok ? resposta.text() : ""))
            .then(texto => texto.split(/\s+/).forEach(p => { if (p) palavrasAceitas.add(p); }))
            .catch(() => {});
    }

    // ---------------- ESTATÍSTICAS ---------------- //
    // Cada combinação de tipo (diário ou livre) e modo (solo, dueto, quarteto) tem as suas.

    function chaveEstatisticas(t, m) {
        // O solo livre usa a chave antiga, para manter as estatísticas de quem já jogava
        return t === "livre" && m === "solo" ? "dialetraStats" : `dialetraStats-${t}-${m}`;
    }

    function carregarEstatisticas(t, m, diaReferencia = numeroDoDia()) {
        const s = {
            partidas: 0,
            vitorias: 0,
            derrotas: 0,
            streak: 0,
            bestStreak: 0,
            distribuicao: new Array(TENTATIVAS[m].facil).fill(0),
            ultimoDia: null
        };
        const data = lerLocal(chaveEstatisticas(t, m), null);
        if (data && typeof data === "object") {
            for (const chave of ["partidas", "vitorias", "derrotas", "streak", "bestStreak", "ultimoDia"]) {
                if (typeof data[chave] === "number") s[chave] = data[chave];
            }
            if (Array.isArray(data.distribuicao)) {
                s.distribuicao = s.distribuicao.map((_, i) => data.distribuicao[i] || 0);
            }
        }
        // No diário, a sequência acaba se o jogador pulou um dia
        if (t === "diario" && (s.ultimoDia === null || s.ultimoDia < diaReferencia - 1)) s.streak = 0;
        return s;
    }

    function registrarEstatistica(venceu) {
        const s = carregarEstatisticas(partida.tipo, partida.modo, partida.dia || numeroDoDia());
        s.partidas++;
        if (venceu) {
            s.vitorias++;
            const continua = partida.tipo === "livre" || s.ultimoDia === partida.dia - 1;
            s.streak = (continua ? s.streak : 0) + 1;
            s.bestStreak = Math.max(s.bestStreak, s.streak);
            s.distribuicao[linhaAtual] = (s.distribuicao[linhaAtual] || 0) + 1;
        } else {
            s.derrotas++;
            s.streak = 0;
        }
        if (partida.tipo === "diario") s.ultimoDia = partida.dia;
        salvarLocal(chaveEstatisticas(partida.tipo, partida.modo), s);
    }

    function montarEstatisticas(container, t, m, tentativaDestaque) {
        const s = carregarEstatisticas(t, m);
        const taxa = s.partidas ? Math.round((s.vitorias / s.partidas) * 100) : 0;
        // Com 2 ou 4 palavras não dá para acertar todas antes da 2ª ou da 4ª tentativa
        const primeira = QUANTIDADE[m] - 1;
        const faixa = s.distribuicao.slice(primeira);
        const maior = Math.max(1, ...faixa);
        const barras = faixa.map((qtd, k) => {
            const tentativa = k + primeira + 1;
            const largura = Math.max(8, Math.round((qtd / maior) * 100));
            const destaque = tentativaDestaque === tentativa ? " destaque" : "";
            return `<div class="barra${destaque}"><span>${tentativa}</span><div style="width:${largura}%">${qtd}</div></div>`;
        }).join("");

        container.innerHTML = `
            <p class="rotulo-estatisticas">${NOMES_TIPO[t]} · ${NOMES_MODO[m]}</p>
            <div class="numeros">
                <div class="numero"><strong>${s.partidas}</strong><span>Partidas</span></div>
                <div class="numero"><strong>${taxa}%</strong><span>Vitórias</span></div>
                <div class="numero"><strong>${s.streak}</strong><span>Sequência</span></div>
                <div class="numero"><strong>${s.bestStreak}</strong><span>Melhor sequência</span></div>
            </div>
            <div class="distribuicao">
                <h3>${QUANTIDADE[m] > 1 ? "Tentativas para acertar todas" : "Acertos por tentativa"}</h3>
                ${barras}
            </div>`;
    }

    // ---------------- SOM ---------------- //
    // Sons gerados pelo navegador, sem precisar de arquivos de áudio

    let somLigado = lerLocal("dialetraSom", true);
    let audio = null;
    const btnSom = document.getElementById("som");

    function atualizarBotaoSom() {
        btnSom.textContent = somLigado ? "🔊" : "🔇";
        const texto = somLigado ? "Desligar som" : "Ligar som";
        btnSom.setAttribute("aria-label", texto);
        btnSom.title = texto;
    }
    atualizarBotaoSom();

    btnSom.addEventListener("click", () => {
        somLigado = !somLigado;
        salvarLocal("dialetraSom", somLigado);
        atualizarBotaoSom();
        btnSom.blur();
    });

    function tocar(notas, duracao, volume, forma) {
        if (!somLigado) return;
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            if (audio.state === "suspended") audio.resume();
            notas.forEach((freq, i) => {
                const inicio = audio.currentTime + i * duracao;
                const osc = audio.createOscillator();
                const ganho = audio.createGain();
                osc.type = forma;
                osc.frequency.value = freq;
                ganho.gain.setValueAtTime(volume, inicio);
                ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
                osc.connect(ganho).connect(audio.destination);
                osc.start(inicio);
                osc.stop(inicio + duracao);
            });
        } catch (e) {
            // Sem suporte a áudio: o jogo segue sem som
        }
    }

    const tocarTecla = () => tocar([520], 0.05, 0.04, "square");
    const tocarParcial = () => tocar([659, 880], 0.1, 0.06, "triangle");
    const tocarAcerto = () => tocar([523, 659, 784, 1047], 0.12, 0.08, "triangle");
    const tocarErro = () => tocar([220, 180], 0.12, 0.05, "sawtooth");

    // Vibração no celular (Android), ligada e desligada junto com o som
    function vibrar(padrao) {
        if (!somLigado || !navigator.vibrate) return;
        try {
            navigator.vibrate(padrao);
        } catch (e) {
            // Sem suporte: segue sem vibrar
        }
    }

    // ---------------- MODAIS ---------------- //

    const modalFim = document.getElementById("fimJogoModal");
    const modalComoJogar = document.getElementById("comojogarModal");
    const modalSobre = document.getElementById("sobreModal");
    const modalEstatisticas = document.getElementById("estatisticasModal");
    const modais = [modalFim, modalComoJogar, modalSobre, modalEstatisticas];

    function abrirModal(modal) {
        modais.forEach(m => { m.hidden = true; });
        modal.hidden = false;
        const botaoFechar = modal.querySelector(".fechar");
        if (botaoFechar) botaoFechar.focus();
    }

    function fecharModais() {
        modais.forEach(m => { m.hidden = true; });
    }

    const algumModalAberto = () => modais.some(m => !m.hidden);

    modais.forEach(modal => {
        modal.addEventListener("click", e => {
            if (e.target === modal || e.target.closest(".fechar")) fecharModais();
        });
    });

    document.getElementById("comojogar").addEventListener("click", () => abrirModal(modalComoJogar));
    document.getElementById("sobre").addEventListener("click", () => abrirModal(modalSobre));
    document.getElementById("estatisticas").addEventListener("click", () => {
        montarEstatisticas(document.getElementById("estatisticasGerais"), tipo, modo, null);
        abrirModal(modalEstatisticas);
    });

    // Primeira visita: mostra como jogar (quem já tem estatísticas não vê de novo)
    if (!lerLocal("dialetraJaJogou", false) && !lerLocal("dialetraStats", null)) {
        salvarLocal("dialetraJaJogou", true);
        abrirModal(modalComoJogar);
    }

    // ---------------- TIPO, MODO E DIFICULDADE ---------------- //

    botoesTipo.forEach(botao => {
        botao.addEventListener("click", () => {
            botao.blur();
            if (botao.dataset.tipo === tipo) return;
            tipo = botao.dataset.tipo;
            salvarLocal("dialetraTipo", tipo);
            iniciarPartida();
        });
    });

    seletorModo.addEventListener("change", () => {
        modo = seletorModo.value;
        salvarLocal("dialetraModoJogo", modo);
        seletorModo.blur();
        iniciarPartida();
    });

    seletorDificuldade.addEventListener("change", () => {
        dificuldade = seletorDificuldade.value;
        salvarLocal("dialetraDificuldade", dificuldade);
        seletorDificuldade.blur();
        iniciarPartida();
    });

    function atualizarControles() {
        botoesTipo.forEach(botao => {
            const ativo = botao.dataset.tipo === tipo;
            botao.classList.toggle("ativo", ativo);
            botao.setAttribute("aria-pressed", ativo);
        });
        seletorModo.value = modo;
        seletorDificuldade.value = dificuldade;

        const acabou = Boolean(partida && partida.fim);
        seletorDificuldade.hidden = tipo === "diario" || acabou;
        btnNovaPartida.hidden = tipo === "diario" || !acabou;
        contagemTopo.hidden = tipo !== "diario" || !acabou;
        atualizarContagem();
    }

    // ---------------- ENTRADA ---------------- //

    teclado.forEach(tecla => {
        tecla.addEventListener("click", () => {
            const letra = tecla.dataset.letter;
            const acao = tecla.dataset.key;
            if (letra) digitarLetra(letra);
            else if (acao === "backspace") apagarLetra();
            else if (acao === "enter") enviarPalavra();
            tecla.blur();
        });
    });

    document.addEventListener("keydown", event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        if (algumModalAberto()) {
            if (event.key === "Escape") fecharModais();
            return;
        }
        if (event.target.tagName === "SELECT") return;

        if (!jogoAtivo) {
            if (event.key === "Enter" && partida && partida.fim) {
                event.preventDefault();
                if (partida.tipo === "livre") iniciarPartida();
                else mostrarFimJogo();
            }
            return;
        }

        // Aceita letras com acento ou cedilha digitadas no teclado físico
        const letra = event.key.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
        if (/^[A-Z]$/.test(letra)) {
            digitarLetra(letra);
        } else if (event.key === "Backspace") {
            apagarLetra();
        } else if (event.key === "Enter") {
            event.preventDefault();
            enviarPalavra();
        } else if (event.key === "ArrowLeft") {
            moverCursor(-1);
        } else if (event.key === "ArrowRight") {
            moverCursor(1);
        }
    });

    // Clicar numa célula da linha atual move o cursor para ela
    areaJogo.addEventListener("click", e => {
        const celula = e.target.closest(".celula");
        if (!celula || !jogoAtivo || revelando) return;
        if (!celula.parentElement.classList.contains("atual")) return;
        colunaAtual = Number(celula.dataset.coluna);
        atualizarAtiva();
    });

    btnNovaPartida.addEventListener("click", () => {
        btnNovaPartida.blur();
        iniciarPartida();
    });
    document.getElementById("btnReiniciar").addEventListener("click", () => {
        fecharModais();
        // Depois do desafio diário, o botão leva para o modo livre
        if (tipo === "diario") {
            tipo = "livre";
            salvarLocal("dialetraTipo", tipo);
        }
        iniciarPartida();
    });
    document.getElementById("btnCompartilhar").addEventListener("click", compartilhar);

    // ---------------- PARTIDA ---------------- //

    function iniciarPartida() {
        const diario = tipo === "diario";
        const quantidade = QUANTIDADE[modo];
        const dia = diario ? numeroDoDia() : null;
        const secretas = diario
            ? palavrasDoDia(palavras, quantidade, dia)
            : sortearPalavras(palavras, quantidade, ultimasSecretas);
        if (!diario) ultimasSecretas = secretas;

        const dificuldadePartida = diario ? "facil" : dificuldade;
        partida = {
            tipo,
            modo,
            dificuldade: dificuldadePartida,
            dia,
            maxTentativas: TENTATIVAS[modo][dificuldadePartida],
            secretas,
            palpites: [],
            resolvidas: secretas.map(() => null), // linha em que cada palavra foi descoberta
            fim: false,
            venceu: false
        };
        linhaAtual = 0;
        colunaAtual = 0;
        jogoAtivo = true;
        revelando = false;
        rascunho = new Array(TAMANHO).fill("");
        estadoTeclas = secretas.map(() => ({}));

        montarTabuleiros();
        atualizarControles();

        // No diário, refaz os palpites já feitos hoje (o jogador pode ter fechado a página)
        if (diario) {
            const salvo = lerLocal(chaveDiario(modo), null);
            if (salvo && salvo.dia === dia && Array.isArray(salvo.palpites)) {
                for (const palpite of salvo.palpites) {
                    if (!jogoAtivo) break;
                    if (typeof palpite === "string" && /^[a-z]{5}$/.test(palpite)) {
                        aplicarPalpite(palpite, { restaurando: true });
                    }
                }
                if (partida.fim) mostrarAviso("Você já jogou o desafio de hoje");
            }
        }

        desenharTeclado();
        atualizarAtiva();
    }

    function montarTabuleiros() {
        app.dataset.modo = partida.modo;
        app.style.setProperty("--tentativas", partida.maxTentativas);
        areaJogo.innerHTML = "";

        const varios = partida.secretas.length > 1;
        tabuleiros = partida.secretas.map((_, t) => {
            const el = document.createElement("div");
            el.className = "grade";
            if (varios) {
                el.setAttribute("role", "group");
                el.setAttribute("aria-label", `Palavra ${t + 1}`);
            }
            const linhas = [];
            for (let l = 0; l < partida.maxTentativas; l++) {
                const linha = document.createElement("div");
                linha.className = "linha";
                for (let c = 0; c < TAMANHO; c++) {
                    const celula = document.createElement("div");
                    celula.className = "celula";
                    celula.dataset.coluna = c;
                    linha.appendChild(celula);
                }
                el.appendChild(linha);
                linhas.push(linha);
            }
            areaJogo.appendChild(el);
            return { el, linhas };
        });
    }

    // Índices dos tabuleiros cuja palavra ainda não foi descoberta
    function abertos() {
        return partida.resolvidas.map((r, t) => (r === null ? t : -1)).filter(t => t >= 0);
    }

    function digitarLetra(letra) {
        if (!jogoAtivo || revelando) return;
        rascunho[colunaAtual] = letra;
        desenharRascunho(colunaAtual);
        tocarTecla();
        if (colunaAtual < TAMANHO - 1) colunaAtual++;
        atualizarAtiva();
    }

    function apagarLetra() {
        if (!jogoAtivo || revelando) return;
        if (rascunho[colunaAtual] === "" && colunaAtual > 0) colunaAtual--;
        rascunho[colunaAtual] = "";
        desenharRascunho();
        tocarTecla();
        atualizarAtiva();
    }

    function moverCursor(passo) {
        if (revelando) return;
        colunaAtual = Math.min(TAMANHO - 1, Math.max(0, colunaAtual + passo));
        atualizarAtiva();
    }

    // Escreve as letras digitadas na linha atual de cada tabuleiro aberto
    function desenharRascunho(colunaAnimada) {
        abertos().forEach(t => {
            const celulas = tabuleiros[t].linhas[linhaAtual].children;
            rascunho.forEach((letra, c) => { celulas[c].textContent = letra; });
            if (colunaAnimada !== undefined && rascunho[colunaAnimada]) {
                reiniciarAnimacao(celulas[colunaAnimada], "preenchida");
            }
        });
    }

    function enviarPalavra() {
        if (!jogoAtivo || revelando) return;

        const palavra = rascunho.join("").toLowerCase();
        if (palavra.length !== TAMANHO) {
            mostrarAviso("Faltam letras");
            tremerLinha();
            return;
        }
        if (!palavrasAceitas.has(palavra)) {
            mostrarAviso("Essa palavra não está na lista");
            tremerLinha();
            return;
        }
        aplicarPalpite(palavra);
    }

    // Revela o palpite em todos os tabuleiros que ainda não foram resolvidos
    function aplicarPalpite(palavra, { restaurando = false } = {}) {
        const esta = partida;
        const linha = linhaAtual;
        const alvos = abertos();
        const animar = !restaurando && !reduzirMovimento;

        partida.palpites.push(palavra);
        salvarProgresso();

        revelando = true;
        atualizarAtiva();
        let pendentes = alvos.length;
        alvos.forEach(t => {
            const celulas = Array.from(tabuleiros[t].linhas[linha].children);
            celulas.forEach((celula, c) => { celula.textContent = palavra[c].toUpperCase(); });
            const resultado = verificarPalavra(palavra, partida.secretas[t]);
            resultado.forEach((cor, c) => guardarCorTecla(t, palavra[c].toUpperCase(), cor));
            revelarLinha(celulas, resultado, animar, () => {
                pendentes--;
                // Se o jogador trocou de modo durante a animação, a partida antiga é ignorada
                if (pendentes === 0 && esta === partida) depoisDeRevelar(palavra, linha, alvos, restaurando);
            });
        });
    }

    function depoisDeRevelar(palavra, linha, alvos, restaurando) {
        revelando = false;
        let descobriuAlguma = false;
        alvos.forEach(t => {
            if (palavra !== partida.secretas[t]) return;
            partida.resolvidas[t] = linha;
            tabuleiros[t].el.classList.add("resolvida");
            if (!restaurando) comemorar(tabuleiros[t].linhas[linha]);
            descobriuAlguma = true;
        });
        desenharTeclado();

        const venceu = partida.resolvidas.every(r => r !== null);
        if (venceu || linha >= partida.maxTentativas - 1) {
            encerrar(venceu, restaurando);
            return;
        }

        if (descobriuAlguma && !restaurando) {
            tocarParcial();
            vibrar(25);
            if (window.ceuDialetra) window.ceuDialetra.estrelaCadente();
        }
        linhaAtual++;
        colunaAtual = 0;
        rascunho = new Array(TAMANHO).fill("");
        atualizarAtiva();
    }

    // Vira as células uma por uma, mostrando a cor de cada letra
    function revelarLinha(celulas, resultado, animar, depois) {
        if (!animar) {
            celulas.forEach((celula, i) => celula.classList.add(resultado[i]));
            depois();
            return;
        }
        const passo = 220;
        celulas.forEach((celula, i) => {
            setTimeout(() => {
                reiniciarAnimacao(celula, "virando");
                setTimeout(() => celula.classList.add(resultado[i]), 225);
            }, i * passo);
        });
        setTimeout(() => {
            celulas.forEach(c => c.classList.remove("virando"));
            depois();
        }, (TAMANHO - 1) * passo + 470);
    }

    function comemorar(linha) {
        if (reduzirMovimento) return;
        Array.from(linha.children).forEach((celula, i) => {
            setTimeout(() => reiniciarAnimacao(celula, "comemorando"), i * 100);
        });
    }

    function encerrar(venceu, restaurando) {
        jogoAtivo = false;
        partida.fim = true;
        partida.venceu = venceu;
        if (!restaurando) registrarEstatistica(venceu);
        atualizarControles();
        atualizarAtiva();
        desenharTeclado();
        if (restaurando) return;

        const esta = partida;
        if (venceu) {
            tocarAcerto();
            vibrar([30, 60, 30]);
            if (window.ceuDialetra) window.ceuDialetra.chuva();
        } else {
            tocarErro();
        }
        const espera = venceu ? (reduzirMovimento ? 300 : 1300) : 500;
        setTimeout(() => { if (esta === partida) mostrarFimJogo(); }, espera);
    }

    function mostrarFimJogo() {
        const venceu = partida.venceu;
        const varias = partida.secretas.length > 1;
        const sobra = partida.maxTentativas - 1 - linhaAtual;

        let titulo;
        if (!venceu) titulo = "Não foi dessa vez";
        else if (sobra === 0) titulo = "Na última!";
        else if (!varias) titulo = ["Genial!", "Incrível!", "Muito bem!", "Boa!", "Ufa!"][linhaAtual];
        else titulo = sobra >= 3 ? "Incrível!" : sobra === 2 ? "Muito bem!" : "Boa!";
        document.getElementById("mensagemFim").textContent = titulo;
        document.getElementById("subtituloFim").textContent = varias ? "As palavras eram" : "A palavra era";

        const caixa = document.getElementById("palavrasFim");
        caixa.classList.toggle("varias", varias);
        caixa.innerHTML = partida.secretas.map((secreta, t) => {
            const cor = partida.resolvidas[t] !== null ? "verde" : "";
            const letras = secreta
                .toUpperCase()
                .split("")
                .map(l => `<div class="celula ${cor}">${l}</div>`)
                .join("");
            return `<div class="linha linha-mini">${letras}</div>`;
        }).join("");

        montarEstatisticas(
            document.getElementById("estatisticasFim"),
            partida.tipo,
            partida.modo,
            venceu ? linhaAtual + 1 : null
        );

        const diario = partida.tipo === "diario";
        document.getElementById("contagemFim").hidden = !diario;
        document.getElementById("btnReiniciar").textContent = diario ? "Jogar livre" : "Jogar de novo";
        atualizarContagem();
        abrirModal(modalFim);
    }

    // ---------------- DESAFIO DIÁRIO ---------------- //

    function chaveDiario(m) {
        return `dialetraDiario-${m}`;
    }

    function salvarProgresso() {
        if (partida.tipo !== "diario") return;
        salvarLocal(chaveDiario(partida.modo), { dia: partida.dia, palpites: partida.palpites });
    }

    function formatarTempo(ms) {
        const total = Math.max(0, Math.floor(ms / 1000));
        const partes = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
        return partes.map(n => String(n).padStart(2, "0")).join(":");
    }

    function atualizarContagem() {
        const texto = formatarTempo(msAteAmanha());
        document.querySelectorAll(".contagem").forEach(el => { el.textContent = texto; });

        // Virou o dia com o desafio terminado: começa o desafio novo
        if (partida && partida.tipo === "diario" && partida.fim && numeroDoDia() !== partida.dia && !algumModalAberto()) {
            iniciarPartida();
        }
    }
    setInterval(atualizarContagem, 1000);

    // ---------------- COMPARTILHAR ---------------- //

    function textoCompartilhar() {
        const emojis = { verde: "🟩", amarelo: "🟨", vermelho: "🟥" };
        const { secretas, palpites, resolvidas, maxTentativas } = partida;
        const nome = partida.modo === "solo" ? "Dialetra" : `Dialetra ${NOMES_MODO[partida.modo]}`;
        const placar = resolvidas.map(r => `${r === null ? "X" : r + 1}/${maxTentativas}`).join(" ");
        const cabecalho = partida.tipo === "diario"
            ? `${nome} #${partida.dia} ${placar}`
            : `${nome} ${placar} (${NOMES_DIFICULDADE[partida.dificuldade]})`;

        // Depois de acertar uma palavra, o tabuleiro dela fica com quadrados pretos
        const linhaEmojis = (t, i) => {
            const ultima = resolvidas[t] === null ? palpites.length - 1 : resolvidas[t];
            if (i > ultima) return "⬛".repeat(TAMANHO);
            return verificarPalavra(palpites[i], secretas[t]).map(c => emojis[c]).join("");
        };

        // Tabuleiros lado a lado, de dois em dois
        const grupos = [];
        for (let t = 0; t < secretas.length; t += 2) grupos.push(secretas.slice(t, t + 2).map((_, k) => t + k));
        const grade = grupos
            .map(grupo => palpites.map((_, i) => grupo.map(t => linhaEmojis(t, i)).join("  ")).join("\n"))
            .join("\n\n");

        return `${cabecalho}\n\n${grade}\n\nhttps://dialetra.netlify.app`;
    }

    async function compartilhar() {
        const texto = textoCompartilhar();
        if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
            try {
                await navigator.share({ text: texto });
                return;
            } catch (e) {
                // Compartilhamento cancelado: tenta copiar
            }
        }
        try {
            await navigator.clipboard.writeText(texto);
        } catch (e) {
            const campo = document.createElement("textarea");
            campo.value = texto;
            document.body.appendChild(campo);
            campo.select();
            document.execCommand("copy");
            campo.remove();
        }
        mostrarAviso("Resultado copiado");
    }

    // ---------------- TECLADO NA TELA ---------------- //

    const CORES_TECLA = { verde: "var(--verde)", amarelo: "var(--amarelo)", cinza: "var(--tecla-ausente)" };

    function guardarCorTecla(t, letra, status) {
        const cor = status === "vermelho" ? "cinza" : status;
        const atual = estadoTeclas[t][letra];
        if (atual === "verde") return;
        if (atual === "amarelo" && cor === "cinza") return;
        estadoTeclas[t][letra] = cor;
    }

    function desenharTeclado() {
        const n = tabuleiros.length;
        teclado.forEach(tecla => {
            const letra = tecla.dataset.letter;
            if (!letra) return;
            tecla.classList.remove("verde", "amarelo", "cinza", "dividida-2", "dividida-4");

            if (n === 1) {
                const cor = estadoTeclas[0][letra];
                if (cor) tecla.classList.add(cor);
                return;
            }

            // Com várias palavras, cada parte da tecla mostra a cor de um tabuleiro.
            // Durante a partida, as palavras já descobertas não precisam de pistas e ficam neutras.
            const conta = t => !jogoAtivo || partida.resolvidas[t] === null;
            const cores = tabuleiros.map((_, t) => (conta(t) ? estadoTeclas[t][letra] || null : null));
            const relevantes = cores.filter((_, t) => conta(t));
            if (relevantes.every(c => c === null)) return;
            if (relevantes.every(c => c === "cinza")) {
                tecla.classList.add("cinza");
                return;
            }
            tecla.classList.add(`dividida-${n}`);
            cores.forEach((c, t) => tecla.style.setProperty(`--c${t + 1}`, c ? CORES_TECLA[c] : "var(--cinza)"));
        });
    }

    // ---------------- FUNÇÕES AUXILIARES ---------------- //

    function atualizarAtiva() {
        tabuleiros.forEach((tabuleiro, t) => {
            const aberto = partida.resolvidas[t] === null;
            tabuleiro.linhas.forEach((linha, l) => {
                const atual = jogoAtivo && aberto && l === linhaAtual;
                linha.classList.toggle("atual", atual);
                Array.from(linha.children).forEach((celula, c) => {
                    celula.classList.toggle("ativa", atual && c === colunaAtual && !revelando);
                });
            });
        });
    }

    let temporizadorAviso;
    function mostrarAviso(texto) {
        aviso.textContent = texto;
        aviso.classList.add("visivel");
        clearTimeout(temporizadorAviso);
        temporizadorAviso = setTimeout(() => aviso.classList.remove("visivel"), 1800);
    }

    function tremerLinha() {
        abertos().forEach(t => reiniciarAnimacao(tabuleiros[t].linhas[linhaAtual], "tremendo"));
        vibrar(40);
    }

    function reiniciarAnimacao(elemento, classe) {
        elemento.classList.remove(classe);
        void elemento.offsetWidth; // força o navegador a reiniciar a animação
        elemento.classList.add(classe);
    }

    function valorValido(valor, opcoes, padrao) {
        return Object.prototype.hasOwnProperty.call(opcoes, valor) ? valor : padrao;
    }

    function lerLocal(chave, padrao) {
        try {
            const valor = localStorage.getItem(chave);
            return valor === null ? padrao : JSON.parse(valor);
        } catch (e) {
            return padrao;
        }
    }

    function salvarLocal(chave, valor) {
        try {
            localStorage.setItem(chave, JSON.stringify(valor));
        } catch (e) {
            // Navegador sem armazenamento: as estatísticas valem só nesta visita
        }
    }

    iniciarPartida();
});
