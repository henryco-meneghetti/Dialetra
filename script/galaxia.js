// Fundo do jogo: um céu que muda com a hora do dia (degradê, sol, lua na fase real,
// montanhas e grão de filme), estrelas, estrelas cadentes, o "seu céu" com as palavras
// acertadas e as animações de fim de partida (constelação e buraco negro).
// O jogo usa window.ceuDialetra (veja o fim do arquivo).
(function () {
    const canvas = document.getElementById("spaceCanvas");
    const ctx = canvas.getContext("2d");
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CORES_ESTRELA = ["255,255,255", "214,222,255", "255,236,204"];
    const { geradorComSemente, faseDaLua } = window.DialetraLogica;

    // O jogo é brasileiro: a lua é desenhada como se vê do hemisfério sul,
    // onde a lua crescente tem o lado iluminado à esquerda
    const HEMISFERIO_SUL = true;

    // Camada por cima do jogo, usada só durante a constelação e o buraco negro.
    // Fica escondida no resto do tempo, para o navegador não ter uma tela a mais para juntar.
    const camada = document.createElement("canvas");
    camada.id = "constelacaoCanvas";
    camada.setAttribute("aria-hidden", "true");
    camada.hidden = true;
    document.body.appendChild(camada);
    const ctxCamada = camada.getContext("2d");

    // O que só muda a cada minuto fica pronto em telas fora da página: o "fundo" (degradê,
    // nebulosa, sol e lua) e a "frente" (montanhas e grão). A cada quadro, a tela visível só
    // junta o fundo, as estrelas já desenhadas e a frente, o que custa pouco.
    const fundo = document.createElement("canvas");
    const frente = document.createElement("canvas");

    // Resolução do céu: no máximo 1,5x, mesmo em celulares com tela de densidade 3, e no
    // máximo LIMITE_PIXELS no total. Numa tela grande de computador o céu é desenhado um pouco
    // menor e esticado, o que não se nota num degradê com grão, e cada quadro custa o mesmo
    // que num celular.
    const LIMITE_PIXELS = 1200000;
    const LIMITE_PIXELS_PARADO = 600000; // céu parado (economia): pode ser ainda menor
    const LIMITE_PIXELS_CAMADA = 2500000; // constelação e buraco negro têm letras: um pouco mais nítidos
    let escala = 1;
    let escalaCamada = 1;

    let largura = 0;
    let altura = 0;
    let estrelas = [];
    let cadentes = [];
    let especiais = [];     // estrelas do seu céu: { x, y, fase, registro, chegada }
    let animacoes = [];     // constelações e buraco negro acontecendo agora
    let modoCeu = false;    // tela "Ver meu céu" aberta
    let brilhoEstrelas = 1; // as estrelas ficam mais fracas de dia
    let horaFixa = null;    // para testes: força um horário
    let economia = false;   // aparelho com dificuldade: céu parado, sem estrelas cadentes

    // Quando nada se mexe (reduzir movimento ou economia), o céu é desenhado só quando muda
    const parado = () => reduzirMovimento || economia;

    // ---------------- CORES DE CADA HORÁRIO ---------------- //
    // ceu: alto, meio e horizonte do degradê; montanhas: do fundo para a frente

    const FASES = {
        madrugada: { ceu: ["#03040a", "#070814", "#0d1024"], montanhas: ["#0b0d1c", "#080915", "#05060d"], nebulosa: 0.7, estrelas: 1 },
        manha: { ceu: ["#0e1a3d", "#24467a", "#e9a37a"], montanhas: ["#3c5a8c", "#2a4170", "#1a2a4d"], nebulosa: 0.1, estrelas: 0.25 },
        tarde: { ceu: ["#102a52", "#1f5a86", "#5fb3c9"], montanhas: ["#2f6a8f", "#214f72", "#153652"], nebulosa: 0.05, estrelas: 0.15 },
        fimDeTarde: { ceu: ["#241445", "#6b2a66", "#e7733d"], montanhas: ["#5a2a63", "#3d1c4b", "#241031"], nebulosa: 0.3, estrelas: 0.5 },
        noite: { ceu: ["#1d1540", "#070814", "#0f3550"], montanhas: ["#1a1838", "#110f27", "#0a0918"], nebulosa: 1, estrelas: 1 }
    };

    // Em que hora cada fase está completa. Entre dois pontos, as cores se misturam aos poucos.
    const ROTEIRO = [
        [0.5, "madrugada"], [4.5, "madrugada"], [6, "manha"], [10.5, "manha"],
        [12, "tarde"], [16, "tarde"], [17.5, "fimDeTarde"], [18.5, "fimDeTarde"],
        [19.5, "noite"], [23, "noite"], [24.5, "madrugada"]
    ];

    function paraRgb(cor) {
        if (cor.startsWith("rgb")) return cor.match(/\d+/g).map(Number);
        const n = parseInt(cor.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function misturarCor(a, b, t) {
        const [r1, g1, b1] = paraRgb(a);
        const [r2, g2, b2] = paraRgb(b);
        const m = (x, y) => Math.round(x + (y - x) * t);
        return `rgb(${m(r1, r2)},${m(g1, g2)},${m(b1, b2)})`;
    }

    function comTransparencia(cor, alfa) {
        const [r, g, b] = paraRgb(cor);
        return `rgba(${r},${g},${b},${alfa})`;
    }

    function horaAgora() {
        const agora = horaFixa || new Date();
        return agora.getHours() + agora.getMinutes() / 60;
    }

    function faseDoCeu(hora) {
        const h = hora < ROTEIRO[0][0] ? hora + 24 : hora;
        for (let i = 0; i < ROTEIRO.length - 1; i++) {
            const [inicio, nomeA] = ROTEIRO[i];
            const [fim, nomeB] = ROTEIRO[i + 1];
            if (h >= inicio && h <= fim) {
                const t = (h - inicio) / (fim - inicio);
                const a = FASES[nomeA];
                const b = FASES[nomeB];
                return {
                    ceu: a.ceu.map((cor, k) => misturarCor(cor, b.ceu[k], t)),
                    montanhas: a.montanhas.map((cor, k) => misturarCor(cor, b.montanhas[k], t)),
                    nebulosa: a.nebulosa + (b.nebulosa - a.nebulosa) * t,
                    estrelas: a.estrelas + (b.estrelas - a.estrelas) * t
                };
            }
        }
        return FASES.noite;
    }

    // ---------------- TAMANHO DA TELA ---------------- //

    function redimensionar() {
        const densidade = window.devicePixelRatio || 1;
        largura = window.innerWidth;
        altura = window.innerHeight;
        const area = Math.max(1, largura * altura);
        escala = Math.min(densidade, 1.5, Math.sqrt((economia ? LIMITE_PIXELS_PARADO : LIMITE_PIXELS) / area));
        escalaCamada = Math.min(densidade, 2, Math.sqrt(LIMITE_PIXELS_CAMADA / area));
        const ajustar = (tela, e) => {
            tela.width = Math.round(largura * e);
            tela.height = Math.round(altura * e);
        };
        for (const tela of [canvas, fundo, frente]) ajustar(tela, escala);
        ajustar(camada, escalaCamada);
        ctx.setTransform(escala, 0, 0, escala, 0, 0);
        ctxCamada.setTransform(escalaCamada, 0, 0, escalaCamada, 0, 0);
        if (!estrelas.length) criarEstrelas();
        atualizarCeu();
    }

    // As posições ficam entre 0 e 1, para as estrelas não pularem quando a tela muda de tamanho
    function criarEstrelas() {
        const quantidade = Math.min(400, Math.round((largura * altura) / 2600));
        estrelas = Array.from({ length: quantidade }, () => ({
            x: Math.random(),
            y: Math.random() * 0.85,
            tamanho: Math.random() * 1.4 + 0.3,
            brilho: 0.35 + Math.random() * 0.65,
            cor: Math.floor(Math.random() * CORES_ESTRELA.length),
            velocidade: 0.5 + Math.random() * 1.5,
            fase: Math.random() * Math.PI * 2
        }));
    }

    // Cada estrela é uma imagem pequena já pronta (um ponto de luz em cada cor),
    // carimbada no lugar dela com a transparência do momento. É bem mais barato que
    // desenhar um círculo novo a cada quadro.
    const pontosDeLuz = CORES_ESTRELA.map(cor => {
        const tela = document.createElement("canvas");
        tela.width = tela.height = 16;
        const c = tela.getContext("2d");
        const luz = c.createRadialGradient(8, 8, 0, 8, 8, 8);
        luz.addColorStop(0, `rgba(${cor},1)`);
        luz.addColorStop(0.35, `rgba(${cor},0.9)`);
        luz.addColorStop(1, `rgba(${cor},0)`);
        c.fillStyle = luz;
        c.fillRect(0, 0, 16, 16);
        return tela;
    });

    // Redesenha o fundo e a frente com as cores e a posição do sol ou da lua de agora
    function atualizarCeu() {
        if (!largura) return;
        const hora = horaAgora();
        const fase = faseDoCeu(hora);
        brilhoEstrelas = fase.estrelas;
        desenharFundo(fase, hora);
        desenharFrente(fase);
        if (parado()) desenharQuadro();
    }

    // ---------------- FUNDO: DEGRADÊ, NEBULOSA, SOL E LUA ---------------- //

    const HORIZONTE = 0.8; // altura relativa onde o céu encontra as montanhas

    function desenharFundo(fase, hora) {
        const f = fundo.getContext("2d");
        f.setTransform(escala, 0, 0, escala, 0, 0);

        const degrade = f.createLinearGradient(0, 0, 0, altura);
        degrade.addColorStop(0, fase.ceu[0]);
        degrade.addColorStop(0.5, fase.ceu[1]);
        degrade.addColorStop(HORIZONTE, fase.ceu[2]);
        degrade.addColorStop(1, fase.ceu[2]);
        f.fillStyle = degrade;
        f.fillRect(0, 0, largura, altura);

        // Nebulosa: forte à noite, quase invisível de dia
        const maior = Math.max(largura, altura);
        const manchas = [
            [0.18, 0.12, 0.65, "59,42,122", 0.55],
            [0.88, 0.62, 0.6, "15,76,110", 0.5],
            [0.75, 0.28, 0.4, "90,31,94", 0.28]
        ];
        for (const [x, y, raio, cor, forca] of manchas) {
            const g = f.createRadialGradient(x * largura, y * altura, 0, x * largura, y * altura, raio * maior);
            g.addColorStop(0, `rgba(${cor},${forca * fase.nebulosa})`);
            g.addColorStop(1, `rgba(${cor},0)`);
            f.fillStyle = g;
            f.fillRect(0, 0, largura, altura);
        }

        // O sol aparece das 6h às 18h e a lua das 18h às 6h, cada um fazendo um arco pelo céu
        const sol = posicaoNoArco((hora - 6) / 12);
        if (sol) desenharSol(f, sol);
        const lua = posicaoNoArco(hora >= 12 ? (hora - 18) / 12 : (hora + 6) / 12);
        if (lua) desenharLua(f, lua, hora);
    }

    // progresso 0 = nascendo à esquerda, 0,5 = no alto, 1 = se pondo à direita.
    // O arco sobe rápido e fica alto quase o dia todo, para o sol e a lua aparecerem
    // acima do tabuleiro em vez de ficarem escondidos atrás das peças.
    function posicaoNoArco(progresso) {
        if (progresso < -0.06 || progresso > 1.06) return null;
        const horizonte = altura * (HORIZONTE + 0.02);
        const topo = altura * 0.07;
        const altitude = Math.sin(Math.max(0, Math.min(1, progresso)) * Math.PI);
        return {
            x: largura * (0.08 + progresso * 0.84),
            y: horizonte - Math.sqrt(altitude) * (horizonte - topo),
            altitude
        };
    }

    function desenharSol(f, { x, y, altitude }) {
        // Perto do horizonte o sol fica maior e alaranjado; no alto, branco-amarelado
        const raio = 26 - altitude * 6;
        const cor = misturarCor("#ff8a3d", "#fff1c9", Math.min(1, altitude * 1.6));
        const halo = f.createRadialGradient(x, y, raio * 0.6, x, y, raio * 6);
        halo.addColorStop(0, comTransparencia(cor, 0.45));
        halo.addColorStop(1, "rgba(255,200,140,0)");
        f.fillStyle = halo;
        f.fillRect(x - raio * 6, y - raio * 6, raio * 12, raio * 12);
        f.fillStyle = cor;
        f.beginPath();
        f.arc(x, y, raio, 0, Math.PI * 2);
        f.fill();
    }

    function desenharLua(f, { x, y }, hora) {
        const raio = 17;
        const fase = faseDaLua(horaFixa || new Date());
        // De dia (perto das 6h e das 18h) a lua fica mais pálida
        const palidez = hora > 6 && hora < 18 ? 0.5 : 1;
        const iluminada = (1 - Math.cos(fase * Math.PI * 2)) / 2; // 0 na nova, 1 na cheia

        const halo = f.createRadialGradient(x, y, raio * 0.8, x, y, raio * 5);
        halo.addColorStop(0, `rgba(220,226,255,${0.3 * iluminada * palidez + 0.04})`);
        halo.addColorStop(1, "rgba(200,210,255,0)");
        f.fillStyle = halo;
        f.fillRect(x - raio * 5, y - raio * 5, raio * 10, raio * 10);

        // Disco apagado, para a lua nova ainda aparecer como um contorno fraco
        f.fillStyle = `rgba(200,210,255,${0.08 * palidez})`;
        f.beginPath();
        f.arc(x, y, raio, 0, Math.PI * 2);
        f.fill();

        // Parte iluminada: meio disco do lado aceso mais meia elipse no limite entre luz e sombra
        const crescente = fase < 0.5;
        const ladoDireito = crescente !== HEMISFERIO_SUL;
        const curvaParaDireita = ladoDireito === (fase < 0.25 || fase > 0.75);
        const larguraElipse = raio * Math.abs(Math.cos(fase * Math.PI * 2));
        f.fillStyle = `rgba(240,243,255,${0.95 * palidez})`;
        f.beginPath();
        f.arc(x, y, raio, -Math.PI / 2, Math.PI / 2, !ladoDireito);
        f.ellipse(x, y, larguraElipse, raio, 0, Math.PI / 2, -Math.PI / 2, curvaParaDireita);
        f.fill();
    }

    // ---------------- FRENTE: MONTANHAS E GRÃO ---------------- //

    // Três camadas de montanhas, sempre com o mesmo desenho
    function perfilMontanha(camadaIndice) {
        const aleatorio = geradorComSemente(7 + camadaIndice * 31);
        const ondas = [0, 1, 2].map(k => ({
            frequencia: (0.004 + aleatorio() * 0.006) * (k + 1) * 0.8,
            fase: aleatorio() * Math.PI * 2,
            peso: [1, 0.45, 0.2][k]
        }));
        const base = altura * (HORIZONTE - 0.03 + camadaIndice * 0.055);
        const amplitude = altura * (0.06 - camadaIndice * 0.012);
        const pontos = [];
        for (let x = 0; x <= largura + 8; x += 8) {
            const soma = ondas.reduce((total, o) => total + o.peso * Math.sin(x * o.frequencia + o.fase), 0) / 1.65;
            pontos.push([x, base - amplitude * (0.5 + 0.5 * soma)]);
        }
        return pontos;
    }

    let grao = null;
    function texturaDeGrao() {
        if (grao) return grao;
        const tamanho = 128;
        grao = document.createElement("canvas");
        grao.width = grao.height = tamanho;
        const g = grao.getContext("2d");
        const imagem = g.createImageData(tamanho, tamanho);
        for (let i = 0; i < imagem.data.length; i += 4) {
            const v = Math.random() < 0.5 ? 0 : 255;
            imagem.data[i] = imagem.data[i + 1] = imagem.data[i + 2] = v;
            imagem.data[i + 3] = Math.random() * 16;
        }
        g.putImageData(imagem, 0, 0);
        return grao;
    }

    function desenharFrente(fase) {
        const f = frente.getContext("2d");
        f.setTransform(escala, 0, 0, escala, 0, 0);
        f.clearRect(0, 0, largura, altura);

        for (let c = 0; c < 3; c++) {
            const pontos = perfilMontanha(c);
            f.fillStyle = fase.montanhas[c];
            f.beginPath();
            f.moveTo(0, altura);
            for (const [x, y] of pontos) f.lineTo(x, y);
            f.lineTo(largura, altura);
            f.closePath();
            f.fill();
        }

        f.setTransform(1, 0, 0, 1, 0, 0);
        f.fillStyle = f.createPattern(texturaDeGrao(), "repeat");
        f.fillRect(0, 0, frente.width, frente.height);
    }

    // ---------------- ESTRELAS CADENTES ---------------- //

    function estrelaCadente(x, y) {
        if (parado()) return;
        const angulo = Math.PI * (0.15 + Math.random() * 0.2);
        const velocidade = 9 + Math.random() * 7;
        cadentes.push({
            x: x ?? Math.random() * largura * 0.8,
            y: y ?? Math.random() * altura * 0.4,
            vx: Math.cos(angulo) * velocidade,
            vy: Math.sin(angulo) * velocidade,
            vida: 1,
            cauda: 90 + Math.random() * 80
        });
    }

    // ---------------- SEU CÉU ---------------- //

    // Número a partir de um texto (FNV-1a), para usar como semente
    function numeroDoTexto(texto) {
        let h = 2166136261;
        for (const letra of texto) {
            h ^= letra.codePointAt(0);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    // Cada palavra tem sempre o mesmo lugar no céu, calculado a partir dela, da data e do
    // número do registro (n), que nunca se repete. Fica acima das montanhas.
    function lugarNoCeu(registro) {
        const aleatorio = geradorComSemente(numeroDoTexto(`${registro.p}|${registro.d}|${registro.n}`));
        return { x: 0.04 + aleatorio() * 0.92, y: 0.04 + aleatorio() * 0.66, fase: aleatorio() * Math.PI * 2 };
    }

    function definirEstrelas(registros) {
        especiais = registros.map(registro => ({ ...lugarNoCeu(registro), registro, chegada: 0 }));
        if (parado()) desenharQuadro();
    }

    function adicionarEstrela(registro, comBrilho) {
        especiais.push({ ...lugarNoCeu(registro), registro, chegada: comBrilho ? 1 : 0 });
        if (parado()) desenharQuadro();
    }

    function verCeu(ligado) {
        modoCeu = ligado;
        if (parado()) desenharQuadro();
    }

    // Estrela do seu céu mais perto de um ponto da tela, dentro do raio
    function estrelaPerto(x, y, raio) {
        let melhor = null;
        let menor = raio;
        for (const e of especiais) {
            const distancia = Math.hypot(e.x * largura - x, e.y * altura - y);
            if (distancia <= menor) {
                menor = distancia;
                melhor = { registro: e.registro, x: e.x * largura, y: e.y * altura };
            }
        }
        return melhor;
    }

    // Desenho de uma estrela do seu céu (brilho, cruz de luz e centro), feito uma vez e reaproveitado
    const desenhosDeEstrela = {};
    function desenhoDeEstrela(grande) {
        const chave = grande ? "grande" : "normal";
        if (desenhosDeEstrela[chave]) return desenhosDeEstrela[chave];
        const raio = grande ? 11 : 7;
        const lado = Math.ceil(raio * 2.8);
        const tela = document.createElement("canvas");
        tela.width = tela.height = lado * 2;
        const c = tela.getContext("2d");
        c.scale(2, 2);
        const meio = lado / 2;

        const brilho = c.createRadialGradient(meio, meio, 0, meio, meio, raio);
        brilho.addColorStop(0, "rgba(225,230,255,0.75)");
        brilho.addColorStop(1, "rgba(160,170,255,0)");
        c.fillStyle = brilho;
        c.beginPath();
        c.arc(meio, meio, raio, 0, Math.PI * 2);
        c.fill();

        // Cruz de luz, para diferenciar das estrelas comuns
        c.strokeStyle = "rgba(235,238,255,0.55)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(meio - raio * 1.3, meio);
        c.lineTo(meio + raio * 1.3, meio);
        c.moveTo(meio, meio - raio * 1.3);
        c.lineTo(meio, meio + raio * 1.3);
        c.stroke();

        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(meio, meio, grande ? 2.2 : 1.7, 0, Math.PI * 2);
        c.fill();

        desenhosDeEstrela[chave] = { tela, lado };
        return desenhosDeEstrela[chave];
    }

    function desenharEstrelaEspecial(e, tempo) {
        const x = e.x * largura;
        const y = e.y * altura;
        const pulso = parado() ? 1 : 0.8 + 0.2 * Math.sin(tempo * 1.6 + e.fase);
        // De dia as suas estrelas também ficam mais fracas, mas nunca somem
        const forca = Math.max(0.55, brilhoEstrelas);
        const { tela, lado } = desenhoDeEstrela(modoCeu);
        ctx.globalAlpha = Math.min(1, pulso * forca);
        ctx.drawImage(tela, x - lado / 2, y - lado / 2, lado, lado);
        ctx.globalAlpha = 1;

        // Anel que se abre quando a estrela acaba de chegar (só com o céu animado)
        if (parado()) e.chegada = 0;
        if (e.chegada > 0) {
            ctx.strokeStyle = `rgba(220,226,255,${e.chegada})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, 6 + (1 - e.chegada) * 40, 0, Math.PI * 2);
            ctx.stroke();
            e.chegada = Math.max(0, e.chegada - 0.02);
        }
    }

    // ---------------- ANIMAÇÕES DE FIM DE PARTIDA ---------------- //

    const suave = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    const acelerar = t => t * t * t;
    const limitar = t => Math.max(0, Math.min(1, t));
    const misturar = (a, b, t) => a + (b - a) * t;

    function iniciarAnimacao(dados, duracao, aoTerminar) {
        camada.hidden = false;
        animacoes.push({ ...dados, inicio: performance.now(), duracao });
        setTimeout(() => { if (aoTerminar) aoTerminar(); }, duracao + 150);
    }

    // ----- Constelação da vitória -----
    // grupos: [{ registro, pontos: [{ x, y }] }], com os pontos no centro das peças da linha
    // certa. Cada palavra desenha a própria constelação, que depois voa para o lugar dela no céu.

    const DURACAO_CONSTELACAO = 2700;

    function constelacao(grupos, aoTerminar) {
        if (reduzirMovimento || !grupos.length) {
            grupos.forEach(g => adicionarEstrela(g.registro, false));
            if (aoTerminar) aoTerminar();
            return;
        }
        const desenhos = grupos.map(g => {
            const xs = g.pontos.map(p => p.x);
            const abertura = Math.min(180, (Math.max(...xs) - Math.min(...xs)) * 0.95);
            const centroX = xs.reduce((a, b) => a + b, 0) / xs.length;
            const centroY = g.pontos[0].y - Math.min(70, abertura * 0.45);
            // O desenho da constelação depende só da palavra
            const aleatorio = geradorComSemente(numeroDoTexto(g.registro.p));
            const forma = g.pontos.map((_, i) => ({
                x: centroX + (i / (g.pontos.length - 1) - 0.5) * abertura + (aleatorio() - 0.5) * abertura * 0.14,
                y: centroY + (aleatorio() - 0.5) * abertura * 0.42
            }));
            const lugar = lugarNoCeu(g.registro);
            return { ...g, forma, destino: { x: lugar.x * largura, y: lugar.y * altura }, chegou: false };
        });
        iniciarAnimacao({ tipo: "constelacao", desenhos }, DURACAO_CONSTELACAO, aoTerminar);
    }

    function desenharConstelacao(animacao, t) {
        const aparecer = suave(limitar(t / 450));
        const formar = suave(limitar((t - 450) / 600));
        const ligar = limitar((t - 850) / 600);
        const letras = limitar((t - 950) / 400);
        const voar = suave(limitar((t - 1900) / 800));

        for (const c of animacao.desenhos) {
            const pontos = c.pontos.map((p, i) => ({
                x: misturar(misturar(p.x, c.forma[i].x, formar), c.destino.x, voar),
                y: misturar(misturar(p.y, c.forma[i].y, formar), c.destino.y, voar)
            }));
            const visivel = aparecer * (1 - voar * 0.6);

            // Linhas entre as estrelas, desenhadas aos poucos
            const segmentos = (pontos.length - 1) * ligar;
            ctxCamada.strokeStyle = `rgba(200,210,255,${0.75 * (1 - voar)})`;
            ctxCamada.lineWidth = 1.5;
            ctxCamada.beginPath();
            for (let i = 0; i < Math.ceil(segmentos); i++) {
                const parte = Math.min(1, segmentos - i);
                const a = pontos[i];
                const b = pontos[i + 1];
                ctxCamada.moveTo(a.x, a.y);
                ctxCamada.lineTo(misturar(a.x, b.x, parte), misturar(a.y, b.y, parte));
            }
            ctxCamada.stroke();

            for (let i = 0; i < pontos.length; i++) {
                const { x, y } = pontos[i];
                const raio = misturar(12, 6, voar);
                const brilho = ctxCamada.createRadialGradient(x, y, 0, x, y, raio);
                brilho.addColorStop(0, `rgba(235,240,255,${0.9 * visivel})`);
                brilho.addColorStop(1, "rgba(160,170,255,0)");
                ctxCamada.fillStyle = brilho;
                ctxCamada.beginPath();
                ctxCamada.arc(x, y, raio, 0, Math.PI * 2);
                ctxCamada.fill();
                ctxCamada.fillStyle = `rgba(255,255,255,${visivel})`;
                ctxCamada.beginPath();
                ctxCamada.arc(x, y, misturar(2.6, 1.6, voar), 0, Math.PI * 2);
                ctxCamada.fill();

                if (letras > 0 && voar < 1) {
                    ctxCamada.fillStyle = `rgba(238,240,255,${letras * (1 - voar)})`;
                    ctxCamada.font = "700 13px Orbitron, sans-serif";
                    ctxCamada.textAlign = "center";
                    ctxCamada.textBaseline = "alphabetic";
                    ctxCamada.fillText(c.registro.p[i].toUpperCase(), x, y - 14);
                }
            }

            if (t >= DURACAO_CONSTELACAO && !c.chegou) {
                c.chegou = true;
                adicionarEstrela(c.registro, true);
            }
        }
    }

    // ----- Buraco negro da derrota -----
    // centro: { x, y }; letras: [{ x, y, letra, cor, tamanho }] da última tentativa;
    // palavras: as palavras certas, que saem do buraco negro acendendo.

    // Com mais palavras para mostrar (Dueto e Quarteto), a cena dura um pouco mais
    const duracaoBuraco = quantidade => 3000 + (quantidade - 1) * 300;

    function buracoNegro({ centro, letras, palavras }, aoTerminar) {
        if (reduzirMovimento) {
            if (aoTerminar) aoTerminar();
            return;
        }
        const raio = Math.min(64, largura * 0.15);
        iniciarAnimacao({ tipo: "buraco", centro, letras, palavras, raio }, duracaoBuraco(palavras.length), aoTerminar);
    }

    function quadradoArredondado(c, x, y, lado, curva) {
        c.beginPath();
        c.moveTo(x + curva, y);
        c.arcTo(x + lado, y, x + lado, y + lado, curva);
        c.arcTo(x + lado, y + lado, x, y + lado, curva);
        c.arcTo(x, y + lado, x, y, curva);
        c.arcTo(x, y, x + lado, y, curva);
        c.closePath();
    }

    // Disco de gás em volta do buraco: uma elipse achatada com cores quentes que giram.
    // A metade da frente é desenhada de novo por cima do buraco, para parecer que o envolve.
    function desenharDisco(c, cx, cy, raio, giro, soFrente) {
        c.save();
        c.translate(cx, cy);
        c.scale(1, 0.32);
        c.lineWidth = raio * 0.42;
        if (c.createConicGradient) {
            const cores = c.createConicGradient(giro, 0, 0);
            cores.addColorStop(0, "rgba(255,170,90,0.95)");
            cores.addColorStop(0.25, "rgba(200,80,160,0.85)");
            cores.addColorStop(0.5, "rgba(255,210,140,0.95)");
            cores.addColorStop(0.75, "rgba(150,90,220,0.85)");
            cores.addColorStop(1, "rgba(255,170,90,0.95)");
            c.strokeStyle = cores;
        } else {
            c.strokeStyle = "rgba(255,170,90,0.9)";
        }
        c.beginPath();
        c.arc(0, 0, raio * 1.35, 0, soFrente ? Math.PI : Math.PI * 2);
        c.stroke();
        c.restore();
    }

    function desenharBuraco(animacao, t) {
        const { centro, letras, palavras, raio, duracao } = animacao;
        const tamanho = suave(limitar(t / 500)) * (1 - suave(limitar((t - (duracao - 500)) / 450)));
        const r = raio * tamanho;
        const giro = t / 380;

        if (r > 0.5) {
            // Brilho em volta, como luz entortada pela gravidade
            const brilho = ctxCamada.createRadialGradient(centro.x, centro.y, r * 0.5, centro.x, centro.y, r * 2.6);
            brilho.addColorStop(0, "rgba(255,150,90,0.35)");
            brilho.addColorStop(1, "rgba(120,80,200,0)");
            ctxCamada.fillStyle = brilho;
            ctxCamada.beginPath();
            ctxCamada.arc(centro.x, centro.y, r * 2.6, 0, Math.PI * 2);
            ctxCamada.fill();

            desenharDisco(ctxCamada, centro.x, centro.y, r, giro, false);
            ctxCamada.fillStyle = "#000000";
            ctxCamada.beginPath();
            ctxCamada.arc(centro.x, centro.y, r * 0.62, 0, Math.PI * 2);
            ctxCamada.fill();
            ctxCamada.strokeStyle = "rgba(255,220,180,0.85)";
            ctxCamada.lineWidth = 1.5;
            ctxCamada.stroke();
            desenharDisco(ctxCamada, centro.x, centro.y, r, giro, true);
        }

        // As letras da última tentativa giram em espiral e são engolidas
        ctxCamada.textAlign = "center";
        ctxCamada.textBaseline = "middle";
        letras.forEach((l, i) => {
            const s = acelerar(limitar((t - 300 - i * 70) / 1100));
            if (s >= 1) return;
            const dx = l.x - centro.x;
            const dy = l.y - centro.y;
            const distancia = Math.hypot(dx, dy) * (1 - s);
            const angulo = Math.atan2(dy, dx) + s * Math.PI * 2.6;
            const lado = l.tamanho * (1 - s * 0.85);
            ctxCamada.save();
            ctxCamada.globalAlpha = 1 - s * s;
            ctxCamada.translate(centro.x + Math.cos(angulo) * distancia, centro.y + Math.sin(angulo) * distancia);
            ctxCamada.rotate(s * 4);
            ctxCamada.fillStyle = l.cor;
            quadradoArredondado(ctxCamada, -lado / 2, -lado / 2, lado, lado * 0.2);
            ctxCamada.fill();
            ctxCamada.fillStyle = "#ffffff";
            ctxCamada.font = `700 ${Math.max(6, lado * 0.48)}px Orbitron, sans-serif`;
            ctxCamada.fillText(l.letra, 0, 1);
            ctxCamada.restore();
        });

        // A palavra certa sai do buraco negro, letra por letra, acendendo
        const lado = Math.min(34, (largura - 40) / 6);
        const espaco = 6;
        palavras.forEach((palavra, j) => {
            const larguraPalavra = palavra.length * lado + (palavra.length - 1) * espaco;
            // A primeira palavra fica em cima, na ordem dos tabuleiros
            const linhaY = centro.y - raio - 34 - (palavras.length - 1 - j) * (lado + 10);
            [...palavra.toUpperCase()].forEach((letra, k) => {
                const s = suave(limitar((t - 1450 - j * 300 - k * 100) / 420));
                if (s <= 0) return;
                const sumir = limitar((t - (duracao - 400)) / 350);
                const alvoX = centro.x - larguraPalavra / 2 + k * (lado + espaco) + lado / 2;
                const x = misturar(centro.x, alvoX, s);
                const y = misturar(centro.y, linhaY, s);
                const l = lado * (0.2 + 0.8 * s);
                ctxCamada.save();
                ctxCamada.globalAlpha = 1 - sumir;
                ctxCamada.shadowColor = "rgba(200,210,255,0.9)";
                ctxCamada.shadowBlur = 18;
                ctxCamada.fillStyle = "#e6e9ff";
                quadradoArredondado(ctxCamada, x - l / 2, y - l / 2, l, l * 0.22);
                ctxCamada.fill();
                ctxCamada.shadowBlur = 0;
                ctxCamada.fillStyle = "#12142c";
                ctxCamada.font = `700 ${Math.max(6, l * 0.5)}px Orbitron, sans-serif`;
                ctxCamada.fillText(letra, x, y + 1);
                ctxCamada.restore();
            });
        });
    }

    function desenharAnimacoes(agora) {
        ctxCamada.clearRect(0, 0, largura, altura);
        for (const a of animacoes) {
            const t = agora - a.inicio;
            if (a.tipo === "constelacao") desenharConstelacao(a, t);
            else desenharBuraco(a, t);
        }
        animacoes = animacoes.filter(a => agora - a.inicio < a.duracao + 50);
        if (!animacoes.length) {
            ctxCamada.clearRect(0, 0, largura, altura);
            camada.hidden = true;
        }
    }

    // ---------------- DESENHO DE CADA QUADRO ---------------- //

    function desenharQuadro() {
        ctx.drawImage(fundo, 0, 0, largura, altura);
        const tempo = performance.now() / 1000;
        // Na tela "Ver meu céu", as estrelas comuns ficam mais fracas
        const intensidade = brilhoEstrelas * (modoCeu ? 0.45 : 1);

        for (const e of estrelas) {
            const piscar = parado() ? 0.75 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tempo * e.velocidade + e.fase));
            const lado = e.tamanho * 3.2;
            ctx.globalAlpha = intensidade * e.brilho * piscar;
            ctx.drawImage(pontosDeLuz[e.cor], e.x * largura - lado / 2, e.y * altura - lado / 2, lado, lado);
        }
        ctx.globalAlpha = 1;

        for (const e of especiais) desenharEstrelaEspecial(e, tempo);

        cadentes = cadentes.filter(c => c.vida > 0 && c.x < largura + 200 && c.y < altura + 200);
        for (const c of cadentes) {
            c.x += c.vx;
            c.y += c.vy;
            c.vida -= 0.012;
            const velocidade = Math.hypot(c.vx, c.vy);
            const fimX = c.x - (c.vx / velocidade) * c.cauda;
            const fimY = c.y - (c.vy / velocidade) * c.cauda;
            const rastro = ctx.createLinearGradient(c.x, c.y, fimX, fimY);
            rastro.addColorStop(0, `rgba(255,255,255,${c.vida})`);
            rastro.addColorStop(1, "rgba(180,190,255,0)");
            ctx.strokeStyle = rastro;
            ctx.lineWidth = 2.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(fimX, fimY);
            ctx.stroke();

            // Cabeça brilhante da estrela
            const brilho = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 7);
            brilho.addColorStop(0, `rgba(255,255,255,${c.vida})`);
            brilho.addColorStop(1, "rgba(200,210,255,0)");
            ctx.fillStyle = brilho;
            ctx.beginPath();
            ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.drawImage(frente, 0, 0, largura, altura);
    }

    // O céu pisca devagar, então 30 quadros por segundo bastam. Com estrela cadente passando,
    // ele desenha todos os quadros, para ela correr lisa. Enquanto o jogo anima as peças
    // (ao digitar e ao revelar), o céu espera, para as letras terem toda a atenção do celular.
    let quadro = 0;
    let esperarAte = 0;
    function animar(agora) {
        quadro++;
        const jogoAnimando = agora < esperarAte;
        if (!economia && (cadentes.length || (!jogoAnimando && quadro % 2 === 0))) desenharQuadro();
        if (animacoes.length) desenharAnimacoes(agora);
        requestAnimationFrame(animar);
    }

    function segurar(ms) {
        esperarAte = Math.max(esperarAte, performance.now() + ms);
    }

    // Usado pela proteção de desempenho do jogo, em aparelhos que não dão conta:
    // o céu para de piscar, não passam estrelas cadentes e a resolução cai.
    function economizar(ligado) {
        if (economia === ligado) return;
        economia = ligado;
        cadentes = [];
        redimensionar();
        desenharQuadro();
    }

    window.addEventListener("resize", redimensionar);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) atualizarCeu(); });
    setInterval(atualizarCeu, 60 * 1000);
    redimensionar();
    if (!reduzirMovimento) requestAnimationFrame(animar);

    window.ceuDialetra = {
        estrelaCadente,
        constelacao,
        buracoNegro,
        definirEstrelas,
        adicionarEstrela,
        estrelaPerto,
        verCeu,
        segurar,
        economizar,
        // Para testes e para conferir as cores: força um horário (ou null para voltar ao relógio)
        mostrarHorario(data) {
            horaFixa = data ? new Date(data) : null;
            atualizarCeu();
        }
    };
})();
