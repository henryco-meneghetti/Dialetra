// Service worker do Dialetra: guarda uma cópia dos arquivos do jogo no aparelho,
// para ele abrir e funcionar sem internet depois da primeira visita.
//
// Com internet, o jogo sempre busca a versão mais nova e atualiza a cópia guardada,
// então um deploy novo chega na hora, sem precisar trocar nada aqui.
// Sem internet, ou com a rede muito lenta, usa a cópia guardada.
//
// Só é preciso trocar VERSAO quando a lista ARQUIVOS mudar (um arquivo novo ou renomeado).

const VERSAO = "dialetra-v1";
const ESPERA_REDE = 4000; // ms até desistir da rede e usar a cópia guardada

const ARQUIVOS = [
    "./",
    "css/style.css",
    "script/palavras.js",
    "script/logica.js",
    "script/script.js",
    "script/galaxia.js",
    "dados/palpites.txt",
    "manifest.webmanifest",
    "favicon.ico",
    "img/favicon-48.png",
    "img/icone-192.png",
    "img/icone-512.png",
    "img/icone-mascara-192.png",
    "img/icone-mascara-512.png",
    "img/apple-touch-icon.png",
    "fontes/exo-2-latin-400-normal.woff2",
    "fontes/exo-2-latin-600-normal.woff2",
    "fontes/exo-2-latin-700-normal.woff2",
    "fontes/orbitron-latin-400-normal.woff2",
    "fontes/orbitron-latin-700-normal.woff2",
    "fontes/orbitron-latin-900-normal.woff2"
];

self.addEventListener("install", evento => {
    evento.waitUntil(
        caches.open(VERSAO)
            .then(cache => cache.addAll(ARQUIVOS))
            .then(() => self.skipWaiting())
    );
});

// Apaga as cópias de versões antigas
self.addEventListener("activate", evento => {
    evento.waitUntil(
        caches.keys()
            .then(nomes => Promise.all(
                nomes.filter(nome => nome !== VERSAO).map(nome => caches.delete(nome))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", evento => {
    const pedido = evento.request;
    if (pedido.method !== "GET") return;
    const url = new URL(pedido.url);

    // Só os arquivos do próprio jogo; o resto (links externos) segue direto para a rede
    if (url.origin === self.location.origin) evento.respondWith(redePrimeiro(evento));
});

// Arquivos do jogo: tenta a rede e guarda a resposta; se falhar ou demorar, usa a cópia
async function redePrimeiro(evento) {
    const pedido = evento.request;
    const navegacao = pedido.mode === "navigate";
    const cache = await caches.open(VERSAO);

    const daRede = fetch(pedido);
    evento.waitUntil(daRede.then(resposta => {
        if (resposta.status !== 200 || resposta.type !== "basic") return;
        // A página principal é guardada sempre no mesmo endereço, sem parâmetros
        const principal = navegacao && new URL(pedido.url).pathname === new URL("./", self.location).pathname;
        return cache.put(principal ? "./" : pedido, resposta.clone());
    }).catch(() => {}));

    const guardada = await cache.match(pedido, { ignoreSearch: navegacao })
        || (navegacao ? await cache.match("./") : undefined);

    if (!guardada) return daRede;

    // Com cópia guardada: usa a rede se ela responder a tempo, senão a cópia
    const tempoEsgotado = new Promise(resolver => setTimeout(() => resolver(guardada), ESPERA_REDE));
    return Promise.race([daRede.catch(() => guardada), tempoEsgotado]);
}
