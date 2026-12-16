// Fundo de galáxia: nebulosa, estrelas piscando e estrelas cadentes.
// O jogo chama window.ceuDialetra.estrelaCadente() e .chuva() para comemorar.
(function () {
    const canvas = document.getElementById("spaceCanvas");
    const ctx = canvas.getContext("2d");
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CORES_ESTRELA = ["255,255,255", "214,222,255", "255,236,204"];

    const nebulosa = document.createElement("canvas");
    let largura = 0;
    let altura = 0;
    let estrelas = [];
    let cadentes = [];

    function redimensionar() {
        const escala = Math.min(window.devicePixelRatio || 1, 2);
        largura = window.innerWidth;
        altura = window.innerHeight;
        canvas.width = nebulosa.width = Math.round(largura * escala);
        canvas.height = nebulosa.height = Math.round(altura * escala);
        ctx.setTransform(escala, 0, 0, escala, 0, 0);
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

    // Várias estrelas cadentes seguidas, para comemorar uma vitória
    function chuva(quantidade = 18) {
        for (let i = 0; i < quantidade; i++) {
            setTimeout(() => estrelaCadente(), i * 110 + Math.random() * 80);
        }
    }

    function desenharQuadro() {
        ctx.drawImage(nebulosa, 0, 0, largura, altura);

        for (const e of estrelas) {
            if (!reduzirMovimento) {
                e.brilho += e.variacao;
                if (e.brilho <= 0.05 || e.brilho >= 1) e.variacao *= -1;
            }
            ctx.fillStyle = `rgba(${e.cor},${Math.max(0, Math.min(1, e.brilho))})`;
            ctx.beginPath();
            ctx.arc(e.x * largura, e.y * altura, e.tamanho, 0, Math.PI * 2);
            ctx.fill();
        }

        cadentes = cadentes.filter(c => c.vida > 0 && c.x < largura + 200 && c.y < altura + 200);
        for (const c of cadentes) {
            c.x += c.vx;
            c.y += c.vy;
            c.vida -= 0.012;
            const fimX = c.x - (c.vx / Math.hypot(c.vx, c.vy)) * c.cauda;
            const fimY = c.y - (c.vy / Math.hypot(c.vx, c.vy)) * c.cauda;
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

    function animar() {
        desenharQuadro();
        requestAnimationFrame(animar);
    }

    window.addEventListener("resize", redimensionar);
    redimensionar();
    if (!reduzirMovimento) animar();

    window.ceuDialetra = { estrelaCadente, chuva };
})();
