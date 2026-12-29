import test from "node:test";
import assert from "node:assert/strict";
import { DICA_DA_CAIXA, deveDespachar, enfileirar, pausaAFila, pausaNaVolta, proximaDaFila, removerDaFila, textoDeVolta, tituloDaFila } from "../.compilado/pagina/codigo/fila-core.js";

test("enfileirar: põe no fim, aparado; texto vazio não entra; não mexe na fila de origem", () => {
  const fila = ["a"];
  assert.deepEqual(enfileirar(fila, "  b  "), ["a", "b"]);
  assert.deepEqual(enfileirar(fila, "   "), ["a"]);
  assert.deepEqual(enfileirar(fila, ""), ["a"]);
  assert.deepEqual(fila, ["a"]);
  assert.deepEqual(enfileirar([], "duas\nlinhas"), ["duas\nlinhas"], "as linhas de dentro ficam");
});

test("proximaDaFila: a primeira e o resto, na ordem em que entraram; null com a fila vazia", () => {
  assert.equal(proximaDaFila([]), null);
  assert.deepEqual(proximaDaFila(["a"]), { texto: "a", resto: [] });
  assert.deepEqual(proximaDaFila(["a", "b", "c"]), { texto: "a", resto: ["b", "c"] });
});

test("removerDaFila: tira só o item pedido; índice fora da fila não muda nada", () => {
  assert.deepEqual(removerDaFila(["a", "b", "c"], 1), ["a", "c"]);
  assert.deepEqual(removerDaFila(["a"], 0), []);
  assert.deepEqual(removerDaFila(["a", "b"], 5), ["a", "b"]);
  assert.deepEqual(removerDaFila(["a", "b"], -1), ["a", "b"]);
});

test("a fila só anda sozinha depois de uma resposta que terminou bem e sem pausa", () => {
  assert.equal(deveDespachar("ok", false), true);
  assert.equal(deveDespachar("ok", true), false, "pausada espera a pessoa");
  for (const fim of ["cancelado", "recusado", "erro", null]) assert.equal(deveDespachar(fim, false), false, String(fim));
});

test("Parar, recusa e erro pausam a fila; a resposta que terminou bem não", () => {
  assert.equal(pausaAFila("ok"), false);
  for (const fim of ["cancelado", "recusado", "erro"]) assert.equal(pausaAFila(fim), true, fim);
});

test("na volta do envio: a fila que houver pausa se o turno não terminou bem, inclusive com o fim desconhecido", () => {
  assert.equal(pausaNaVolta("ok", 2), false);
  assert.equal(pausaNaVolta("erro", 0), false, "fila vazia não tem o que pausar");
  for (const fim of ["cancelado", "recusado", "erro", null]) assert.equal(pausaNaVolta(fim, 1), true, String(fim));
});

test("título do bloco: a contagem e quando sai; pausada vem primeiro, para a reticência não cortar o que importa", () => {
  assert.equal(tituloDaFila(1, false), "1 na fila · sai quando a resposta terminar");
  assert.equal(tituloDaFila(3, false), "3 na fila · saem quando a resposta terminar");
  assert.equal(tituloDaFila(1, true), "Pausada · 1 na fila");
  assert.equal(tituloDaFila(4, true), "Pausada · 4 na fila");
});

test("o que volta para a caixa ao desligar: todas as mensagens, na ordem, com uma linha em branco entre elas", () => {
  assert.equal(textoDeVolta([]), "");
  assert.equal(textoDeVolta(["uma só"]), "uma só");
  assert.equal(textoDeVolta(["primeira", "segunda\ncom duas linhas", "terceira"]), "primeira\n\nsegunda\ncom duas linhas\n\nterceira");
});

test("a dica da caixa diz o que o Enter faz durante a resposta", () => {
  assert.equal(DICA_DA_CAIXA, "Escreva a próxima: Enter põe na fila…");
});
