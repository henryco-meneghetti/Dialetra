// Testes das regras do jogo. Para rodar, na pasta do projeto:
//     node --test
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const logica = require("../script/logica.js");

// Lê as palavras secretas do script/palavras.js
const codigo = fs.readFileSync(path.join(__dirname, "..", "script", "palavras.js"), "utf8");
const palavras = new Function(codigo + "\nreturn palavras;")();

test("verde, amarelo e vermelho no lugar certo", () => {
    assert.deepEqual(logica.verificarPalavra("terra", "terra"), ["verde", "verde", "verde", "verde", "verde"]);
    assert.deepEqual(logica.verificarPalavra("campo", "terra"), ["vermelho", "amarelo", "vermelho", "vermelho", "vermelho"]);
});

test("letra repetida só fica amarela quantas vezes aparece na palavra", () => {
    // AMADA tem três A: no palpite AAAAA, só os três do lugar certo ficam verdes
    assert.deepEqual(logica.verificarPalavra("aaaaa", "amada"), ["verde", "vermelho", "verde", "vermelho", "verde"]);
    // ASSAR x CASAL: o segundo S é verde, então o primeiro não fica amarelo
    assert.deepEqual(logica.verificarPalavra("assar", "casal"), ["amarelo", "vermelho", "verde", "verde", "vermelho"]);
});

test("número do dia começa em 1 e avança à meia-noite", () => {
    assert.equal(logica.numeroDoDia(new Date(2026, 11, 16, 0, 0)), 1);
    assert.equal(logica.numeroDoDia(new Date(2026, 11, 16, 23, 59)), 1);
    assert.equal(logica.numeroDoDia(new Date(2026, 11, 17, 0, 0)), 2);
    assert.equal(logica.numeroDoDia(new Date(2027, 11, 16, 12, 0)), 366);
});

test("tempo até amanhã", () => {
    assert.equal(logica.msAteAmanha(new Date(2026, 11, 16, 23, 0, 0)), 60 * 60 * 1000);
});

test("desafio diário é sempre o mesmo para o mesmo dia", () => {
    for (const quantidade of [1, 2, 4]) {
        const a = logica.palavrasDoDia(palavras, quantidade, 30);
        const b = logica.palavrasDoDia(palavras.slice().reverse(), quantidade, 30);
        assert.deepEqual(a, b, "a ordem da lista não deve mudar o desafio");
        assert.equal(a.length, quantidade);
    }
});

test("palavras do mesmo desafio são diferentes entre si e da lista secreta", () => {
    for (let dia = 1; dia <= 400; dia++) {
        for (const quantidade of [2, 4]) {
            const escolhidas = logica.palavrasDoDia(palavras, quantidade, dia);
            assert.equal(new Set(escolhidas).size, quantidade);
            escolhidas.forEach(p => assert.ok(palavras.includes(p)));
        }
    }
});

test("o solo diário não repete palavra até a lista acabar", () => {
    const vistas = new Set();
    for (let dia = 1; dia <= palavras.length; dia++) vistas.add(logica.palavrasDoDia(palavras, 1, dia)[0]);
    assert.equal(vistas.size, palavras.length);
});

test("modo livre sorteia palavras diferentes e evita as anteriores", () => {
    const aleatorio = logica.geradorComSemente(42);
    const anteriores = ["terra", "campo", "livro", "amada"];
    for (let i = 0; i < 200; i++) {
        const escolhidas = logica.sortearPalavras(palavras, 4, anteriores, aleatorio);
        assert.equal(new Set(escolhidas).size, 4);
        escolhidas.forEach(p => assert.ok(!anteriores.includes(p)));
    }
});

test("fase da lua bate com luas nova e cheia conhecidas", () => {
    const distancia = (a, b) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
    // Lua nova em 11/1/2024 às 11h57 UTC e lua cheia em 25/1/2024 às 17h54 UTC
    assert.ok(distancia(logica.faseDaLua(new Date(Date.UTC(2024, 0, 11, 11, 57))), 0) < 0.02);
    assert.ok(distancia(logica.faseDaLua(new Date(Date.UTC(2024, 0, 25, 17, 54))), 0.5) < 0.02);
    // Lua cheia em 4/12/2025 às 23h14 UTC
    assert.ok(distancia(logica.faseDaLua(new Date(Date.UTC(2025, 11, 4, 23, 14))), 0.5) < 0.02);
});
