// Fundo de galáxia: nebulosa, estrelas piscando, estrelas cadentes e o "seu céu",
// onde cada palavra acertada vira uma estrela.
// O jogo usa window.ceuDialetra (veja o fim do arquivo).
(function () {
    const canvas = document.getElementById("spaceCanvas");
    const ctx = canvas.getContext("2d");
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CORES_ESTRELA = ["255,255,255", "214,222,255", "255,236,204"];
    const { geradorComSemente } = window.DialetraLogica;

    // Camada por cima do jogo, usada só enquanto uma constelação está na tela
    const camada = document.createElement("canvas");
    camada.id = "constelacaoCanvas";
    camada.setAttribute("aria-hidden", "true");
    document.body.appendChild(camada);
    const ctxCamada = camada.getContext("2d");

    const nebulosa = document.createElement("canvas");
    let largura = 0;
    let altura = 0;
    let estrelas = [];
    let cadentes = [];
    let especiais = [];     // estrelas do seu céu: { x, y, fase, registro, chegada }
    let constelacoes = [];  // constelações animando agora
    let modoCeu = false;    // tela "Ver meu céu" aberta

    function redimensionar() {
        const escala = Math.min(window.devicePixelRatio || 1, 2);
        largura = window.innerWidth;
        altura = window.innerHeight;
        for (const tela of [canvas, nebulosa, camada]) {
            tela.width = Math.round(largura * escala);
            tela.height = Math.round(altura * escala);
        }
        ctx.setTransform(escala, 0, 0, escala, 0, 0);
        ctxCamada.setTransform(escala, 0, 0, escala, 0, 0);
        desenharNebulosa(escala);
        if (!estrelas.length) criarEstrelas();
        if (reduzirMovimento) desenharQuadro();
    }

    // A nebulosa não muda, então é desenhada uma vez numa tela separada
    function desenharNebulosa(escala) {
        const n = nebulosa.getContext("2d");
        n.setTransform(escala, 0, 0, escala, 0, 0);
        n.fillStyle = "#070814";
        n.fillRect(0, 0, largura, altura);
        const maior = Math.max(largura, altura);
        const manchas = [
            [0.18, 0.12, 0.65, "59,42,122", 0.55],
            [0.88, 0.82, 0.6, "15,76,110", 0.5],
            [0.75, 0.28, 0.4, "90,31,94", 0.28]
        ];
        for (const [x, y, raio, cor, forca] of manchas) {
            const g = n.createRadialGradient(x * largura, y * altura, 0, x * largura, y * altura, raio * maior);
            g.addColorStop(0, `rgba(${cor},${forca})`);
            g.addColorStop(1, `rgba(${cor},0)`);
            n.fillStyle = g;
            n.fillRect(0, 0, largura, altura);
        }
    }

    // As posições ficam entre 0 e 1, para as estrelas não pularem quando a tela muda de tamanho
    function criarEstrelas() {
        const quantidade = Math.min(400, Math.round((largura * altura) / 2600));
        estrelas = Array.from({ length: quantidade }, () => ({
            x: Math.random(),
            y: Math.random(),
            tamanho: Math.random() * 1.4 + 0.2,
            brilho: Math.random(),
            variacao: (Math.random() * 0.015 + 0.003) * (Math.random() < 0.5 ? -1 : 1),
            cor: CORES_ESTRELA[Math.floor(Math.random() * CORES_ESTRELA.length)]
        }));
    }

    // ---------------- ESTRELAS CADENTES ---------------- //

    function estrelaCadente(x, y) {
        if (reduzirMovimento) return;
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
    // número do registro (n), que nunca se repete
    function lugarNoCeu(registro) {
        const aleatorio = geradorComSemente(numeroDoTexto(`${registro.p}|${registro.d}|${registro.n}`));
        return { x: 0.04 + aleatorio() * 0.92, y: 0.04 + aleatorio() * 0.92, fase: aleatorio() * Math.PI * 2 };
    }

    function definirEstrelas(registros) {
        especiais = registros.map(registro => ({ ...lugarNoCeu(registro), registro, chegada: 0 }));
        if (reduzirMovimento) desenharQuadro();
    }

    function adicionarEstrela(registro, comBrilho) {
        especiais.push({ ...lugarNoCeu(registro), registro, chegada: comBrilho ? 1 : 0 });
        if (reduzirMovimento) desenharQuadro();
    }

    function verCeu(ligado) {
        modoCeu = ligado;
        if (reduzirMovimento) desenharQuadro();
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

    function desenharEstrelaEspecial(e, tempo) {
        const x = e.x * largura;
        const y = e.y * altura;
        const pulso = reduzirMovimento ? 1 : 0.8 + 0.2 * Math.sin(tempo * 1.6 + e.fase);
        const raio = (modoCeu ? 11 : 7) * pulso;

        const brilho = ctx.createRadialGradient(x, y, 0, x, y, raio);
        brilho.addColorStop(0, `rgba(225,230,255,${0.75 * pulso})`);
        brilho.addColorStop(1, "rgba(160,170,255,0)");
        ctx.fillStyle = brilho;
        ctx.beginPath();
        ctx.arc(x, y, raio, 0, Math.PI * 2);
        ctx.fill();

        // Cruz de luz, para diferenciar das estrelas comuns
        ctx.strokeStyle = `rgba(235,238,255,${0.55 * pulso})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - raio * 1.3, y);
        ctx.lineTo(x + raio * 1.3, y);
        ctx.moveTo(x, y - raio * 1.3);
        ctx.lineTo(x, y + raio * 1.3);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, modoCeu ? 2.2 : 1.7, 0, Math.PI * 2);
        ctx.fill();

        // Anel que se abre quando a estrela acaba de chegar
        if (e.chegada > 0) {
            ctx.strokeStyle = `rgba(220,226,255,${e.chegada})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, 6 + (1 - e.chegada) * 40, 0, Math.PI * 2);
            ctx.stroke();
            e.chegada = Math.max(0, e.chegada - 0.02);
        }
    }

    // ---------------- CONSTELAÇÃO DA VITÓRIA ---------------- //

    const DURACAO_CONSTELACAO = 2700;

    const suave = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    const limitar = t => Math.max(0, Math.min(1, t));
    const misturar = (a, b, t) => a + (b - a) * t;

    // grupos: [{ registro, pontos: [{ x, y }] }], com os pontos no centro das
    // peças da linha certa. Cada palavra desenha a própria constelação, que depois voa
    // para o lugar dela no céu. aoTerminar é chamada quando todas chegam.
    function constelacao(grupos, aoTerminar) {
        if (reduzirMovimento || !grupos.length) {
            grupos.forEach(g => adicionarEstrela(g.registro, false));
            if (aoTerminar) aoTerminar();
            return;
        }
        const inicio = performance.now();
        for (const g of grupos) {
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
            constelacoes.push({
                ...g,
                inicio,
                forma,
                destino: { x: lugar.x * largura, y: lugar.y * altura },
                chegou: false
            });
        }
        setTimeout(() => { if (aoTerminar) aoTerminar(); }, DURACAO_CONSTELACAO + 200);
    }

    function desenharConstelacoes(agora) {
        ctxCamada.clearRect(0, 0, largura, altura);
        for (const c of constelacoes) {
            const t = agora - c.inicio;
            const aparecer = suave(limitar(t / 450));
            const formar = suave(limitar((t - 450) / 600));
            const ligar = limitar((t - 850) / 600);
            const letras = limitar((t - 950) / 400);
            const voar = suave(limitar((t - 1900) / 800));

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
                    ctxCamada.fillText(c.registro.p[i].toUpperCase(), x, y - 14);
                }
            }

            if (t >= DURACAO_CONSTELACAO && !c.chegou) {
                c.chegou = true;
                adicionarEstrela(c.registro, true);
            }
        }
        constelacoes = constelacoes.filter(c => !c.chegou);
        if (!constelacoes.length) ctxCamada.clearRect(0, 0, largura, altura);
    }

    // ---------------- DESENHO ---------------- //

    function desenharQuadro() {
        ctx.drawImage(nebulosa, 0, 0, largura, altura);
        const tempo = performance.now() / 1000;
        // Na tela "Ver meu céu", as estrelas comuns ficam mais fracas
        const intensidade = modoCeu ? 0.45 : 1;

        for (const e of estrelas) {
            if (!reduzirMovimento) {
                e.brilho += e.variacao;
                if (e.brilho <= 0.05 || e.brilho >= 1) e.variacao *= -1;
            }
            ctx.fillStyle = `rgba(${e.cor},${Math.max(0, Math.min(1, e.brilho)) * intensidade})`;
            ctx.beginPath();
            ctx.arc(e.x * largura, e.y * altura, e.tamanho, 0, Math.PI * 2);
            ctx.fill();
        }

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
    }

    function animar(agora) {
        desenharQuadro();
        if (constelacoes.length) desenharConstelacoes(agora);
        requestAnimationFrame(animar);
    }

    window.addEventListener("resize", redimensionar);
    redimensionar();
    if (!reduzirMovimento) requestAnimationFrame(animar);

    window.ceuDialetra = {
        estrelaCadente,
        constelacao,
        definirEstrelas,
        adicionarEstrela,
        estrelaPerto,
        verCeu
    };
})();
