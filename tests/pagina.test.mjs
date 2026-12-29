// O recurso inteiro do lado da janela, montado como o app monta: `montar(api)` sobre uma conversa de mentira (os
// mesmos nomes do contrato) e um DOM de mentira. O teste faz o papel do app e da pessoa: manda durante a resposta,
// termina o turno, clica nos botões, troca de conversa, fecha, desliga.
import test from "node:test";
import assert from "node:assert/strict";
import { botoes, comClasse, criarDocumento } from "./dom.mjs";

globalThis.document = criarDocumento();
const { montar } = await import("../.compilado/pagina/codigo/pagina.js");

/** O app de mentira: guarda o que o recurso inscreveu, o que ele mandou e o que pôs na caixa de cada conversa. */
function app(abertas = ["c1"]) {
  const ouvintes = { mudou: [], terminou: [], liberou: [], mandou: [], fechou: [] };
  const s = { ativa: abertas[0] ?? null, abertas: new Set(abertas), ocupadas: new Set(), enviados: [], caixas: new Map(), focos: 0, durante: null, acima: null, recusa: null };
  const avisar = (quais, ...args) => { for (const f of [...quais]) f(...args); };
  const conversa = {
    ativa: () => s.ativa,
    ocupada: (c) => s.ocupadas.has(c),
    aoMudar: (f) => { ouvintes.mudou.push(f); },
    aoMandarDuranteAResposta: (dica, ficar) => { assert.equal(s.durante, null, "um recurso se inscreve uma vez"); s.durante = { dica, ficar }; },
    aoTerminarTurno: (f) => { ouvintes.terminou.push(f); },
    aoLiberar: (f) => { ouvintes.liberou.push(f); },
    aoMandarAMao: (f) => { ouvintes.mandou.push(f); },
    aoFechar: (f) => { ouvintes.fechou.push(f); },
    // Como no app: recusa o que não dá, avisa o envio antes de a mensagem sair e repinta a caixa quando a resposta começa.
    enviar: (c, texto) => {
      if (s.recusa !== null) return s.recusa;
      if (!s.abertas.has(c)) return "fechada";
      if (s.ocupadas.has(c)) return "ocupada";
      avisar(ouvintes.mandou, c);
      s.enviados.push(`${c}: ${texto}`);
      s.ocupadas.add(c);
      avisar(ouvintes.mudou);
      return "ok";
    },
    porNaCaixa: (c, texto) => {
      if (!s.abertas.has(c)) return false;
      const antes = s.caixas.get(c) ?? "";
      s.caixas.set(c, antes.trim() === "" ? texto : `${antes}\n${texto}`);
      return true;
    },
    focarCaixa: () => { s.focos++; },
    acimaDaCaixa: () => (s.acima ??= document.createElement("div")),
  };
  const semUso = () => { throw new Error("a fila não usa isto"); };
  const pagina = montar({ invocar: semUso, aoEvento: semUso, navegador: { botao: semUso, abaAtiva: semUso, aoMudarAba: semUso, nota: semUso }, conversa });
  return {
    s, pagina,
    bloco: () => s.acima,
    /** A pessoa (ou algo por ela) manda uma mensagem com a conversa livre: a resposta começa. */
    mandar(c, texto) { assert.equal(conversa.enviar(c, texto), "ok"); },
    /** A pessoa aperta Enter enquanto a conversa responde: o app entrega ao recurso em vez de mandar. */
    mandarDurante(c, texto) { assert.ok(s.ocupadas.has(c), "só durante a resposta"); s.durante.ficar(c, texto); },
    /** O aviso do fim do turno: a conversa ainda está ocupada. */
    terminar(c, fim) { avisar(ouvintes.terminou, c, fim); },
    /** A conversa é liberada: a caixa é repintada e os recursos são avisados, nessa ordem. */
    liberar(c, fim) { s.ocupadas.delete(c); avisar(ouvintes.mudou); avisar(ouvintes.liberou, c, fim); },
    /** O turno inteiro acabou: o aviso do fim e a liberação. */
    acabar(c, fim) { this.terminar(c, fim); this.liberar(c, fim); },
    trocarPara(c) { s.ativa = c; avisar(ouvintes.mudou); },
    fechar(c) { s.abertas.delete(c); s.ocupadas.delete(c); avisar(ouvintes.fechou, c); if (s.ativa === c) { s.ativa = [...s.abertas][0] ?? null; avisar(ouvintes.mudou); } },
    titulo: () => comClasse(s.acima, "fila-titulo")[0]?.textContent ?? null,
    itens: () => comClasse(s.acima, "fila-texto").map((e) => e.textContent),
    botao: (rotulo) => botoes(s.acima).find((b) => b.textContent === rotulo) ?? null,
    acao: (i, rotulo) => botoes(comClasse(s.acima, "fila-item")[i]).find((b) => b.textContent === rotulo),
  };
}

test("montar: o bloco acima da caixa nasce escondido e vazio; a caixa ganha a dica da fila durante a resposta", () => {
  const a = app();
  assert.equal(a.bloco().hidden, true);
  assert.deepEqual(a.bloco().children, []);
  assert.ok(a.bloco().classList.contains("fila"));
  assert.equal(a.bloco().getAttribute("aria-live"), "polite");
  assert.equal(a.s.durante.dica, "Escreva a próxima: Enter põe na fila…");
});

test("durante a resposta, o que a pessoa manda entra na fila, acima da caixa, e nada sai", () => {
  const a = app();
  a.mandar("c1", "primeira pergunta");
  a.mandarDurante("c1", "  segunda  ");
  assert.equal(a.bloco().hidden, false);
  assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar");
  assert.deepEqual(a.itens(), ["segunda"], "aparada");
  a.mandarDurante("c1", "terceira");
  assert.equal(a.titulo(), "2 na fila · saem quando a resposta terminar");
  assert.deepEqual(a.itens(), ["segunda", "terceira"]);
  assert.deepEqual(a.s.enviados, ["c1: primeira pergunta"]);
  assert.equal(a.botao("Enviar agora"), null, "sem pausa não há o que mandar à mão");
  assert.notEqual(a.botao("Limpar"), null);
  const item = comClasse(a.bloco(), "fila-texto")[0];
  assert.equal(item.title, "segunda", "o texto inteiro fica na dica, para a linha que não coube");
});

test("a resposta terminou bem: a fila anda sozinha, uma mensagem por resposta, até esvaziar", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.mandarDurante("c1", "segunda");
  a.mandarDurante("c1", "terceira");
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: primeira", "c1: segunda"]);
  assert.deepEqual(a.itens(), ["terceira"]);
  assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar");
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: primeira", "c1: segunda", "c1: terceira"]);
  assert.equal(a.bloco().hidden, true);
  assert.deepEqual(a.bloco().children, []);
  a.acabar("c1", "ok");
  assert.equal(a.s.enviados.length, 3, "fila vazia não manda nada");
});

for (const fim of ["cancelado", "recusado", "erro"]) {
  test(`a resposta não terminou bem (${fim}): a fila pausa, nada sai sozinho, e "Enviar agora" manda a próxima`, () => {
    const a = app();
    a.mandar("c1", "primeira");
    a.mandarDurante("c1", "segunda");
    a.mandarDurante("c1", "terceira");
    a.terminar("c1", fim);
    assert.equal(a.titulo(), "Pausada · 2 na fila");
    assert.equal(a.botao("Enviar agora"), null, "a conversa ainda está ocupada");
    a.liberar("c1", fim);
    assert.deepEqual(a.s.enviados, ["c1: primeira"], "nada saiu sozinho");
    assert.equal(a.titulo(), "Pausada · 2 na fila");
    a.botao("Enviar agora").click();
    assert.deepEqual(a.s.enviados, ["c1: primeira", "c1: segunda"]);
    assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar", "mandar tira a pausa");
    assert.equal(a.s.focos, 1, "o foco volta para a caixa");
    a.acabar("c1", "ok");
    assert.deepEqual(a.s.enviados, ["c1: primeira", "c1: segunda", "c1: terceira"], "depois de uma resposta boa a fila volta a andar");
  });
}

test("mensagem que entra na fila depois do aviso do fim: na liberação a fila pausa e mostra o Enviar agora", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.terminar("c1", "erro");
  assert.equal(a.bloco().hidden, true, "o fim chegou com a fila vazia");
  a.mandarDurante("c1", "segunda");
  assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar");
  a.liberar("c1", "erro");
  assert.equal(a.titulo(), "Pausada · 1 na fila");
  assert.notEqual(a.botao("Enviar agora"), null);
  assert.deepEqual(a.s.enviados, ["c1: primeira"]);
});

test("liberada sem se saber como o turno terminou: a fila pausa, em vez de travar ou mandar no escuro", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.mandarDurante("c1", "segunda");
  a.liberar("c1", null);
  assert.equal(a.titulo(), "Pausada · 1 na fila");
  assert.deepEqual(a.s.enviados, ["c1: primeira"]);
});

test("mandar à mão tira a pausa: a fila volta a andar depois dessa resposta", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.mandarDurante("c1", "segunda");
  a.acabar("c1", "cancelado");
  assert.equal(a.titulo(), "Pausada · 1 na fila");
  a.mandar("c1", "outra, à mão");
  assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar");
  assert.equal(a.botao("Enviar agora"), null);
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: primeira", "c1: outra, à mão", "c1: segunda"]);
});

test("✎ devolve a mensagem à caixa e a tira da fila; ✕ só tira; Limpar esvazia; todos devolvem o foco à caixa", () => {
  const a = app();
  a.mandar("c1", "primeira");
  for (const t of ["um", "dois", "três", "quatro"]) a.mandarDurante("c1", t);
  const editar = a.acao(1, "✎"), tirar = a.acao(0, "✕");
  assert.equal(editar.title, "Editar: volta para a caixa"); assert.equal(editar.getAttribute("aria-label"), "Editar esta mensagem da fila");
  assert.equal(tirar.title, "Tirar da fila"); assert.equal(tirar.getAttribute("aria-label"), "Tirar esta mensagem da fila");
  for (const b of botoes(a.bloco())) assert.equal(b.type, "button");
  editar.click();
  assert.deepEqual(a.itens(), ["um", "três", "quatro"]);
  assert.equal(a.s.caixas.get("c1"), "dois");
  a.acao(2, "✎").click();
  assert.equal(a.s.caixas.get("c1"), "dois\nquatro", "numa linha nova depois do que já estava escrito");
  a.acao(0, "✕").click();
  assert.deepEqual(a.itens(), ["três"]);
  assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar");
  assert.equal(a.s.focos, 3);
  a.botao("Limpar").click();
  assert.equal(a.bloco().hidden, true);
  assert.equal(a.s.focos, 4);
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: primeira"], "o que saiu da fila não é mandado");
});

test("Limpar zera também a pausa; a fila esvaziada à mão não deixa pausa para a próxima", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.mandarDurante("c1", "segunda");
  a.acabar("c1", "erro");
  assert.equal(a.titulo(), "Pausada · 1 na fila");
  a.botao("Limpar").click();
  a.mandar("c1", "de novo");
  a.mandarDurante("c1", "terceira");
  assert.equal(a.titulo(), "1 na fila · sai quando a resposta terminar");
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: primeira", "c1: de novo", "c1: terceira"]);
});

test("cada conversa tem a sua fila: a de trás anda sem aparecer, e a da frente mostra só a dela", () => {
  const a = app(["c1", "c2"]);
  a.mandar("c1", "pergunta 1");
  a.mandarDurante("c1", "fila da 1");
  a.trocarPara("c2");
  assert.equal(a.bloco().hidden, true, "a conversa 2 não tem fila");
  a.mandar("c2", "pergunta 2");
  a.mandarDurante("c2", "fila da 2");
  assert.deepEqual(a.itens(), ["fila da 2"]);
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: pergunta 1", "c2: pergunta 2", "c1: fila da 1"], "a conversa de trás mandou a dela");
  assert.deepEqual(a.itens(), ["fila da 2"], "a tela segue na conversa da frente");
  a.trocarPara("c1");
  assert.equal(a.bloco().hidden, true);
  a.trocarPara("c2");
  assert.deepEqual(a.itens(), ["fila da 2"]);
});

test("fechar a conversa descarta a fila dela", () => {
  const a = app(["c1", "c2"]);
  a.mandar("c1", "pergunta");
  a.mandarDurante("c1", "ia depois");
  a.fechar("c1");
  assert.equal(a.bloco().hidden, true);
  a.liberar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: pergunta"]);
});

test("o envio foi recusado: a mensagem volta para a frente da fila, como estava", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.mandarDurante("c1", "segunda");
  a.mandarDurante("c1", "terceira");
  a.s.recusa = "fechada";
  a.acabar("c1", "ok");
  assert.deepEqual(a.s.enviados, ["c1: primeira"]);
  assert.deepEqual(a.itens(), ["segunda", "terceira"]);
  assert.equal(a.titulo(), "2 na fila · saem quando a resposta terminar");
});

test("a caixa repintada sem a fila mudar não refaz o bloco: a lista não perde a rolagem nem o botão sai de baixo do ponteiro", () => {
  const a = app();
  a.mandar("c1", "primeira");
  a.mandarDurante("c1", "segunda");
  const antes = [...a.bloco().children];
  a.trocarPara("c1");
  a.trocarPara("c1");
  assert.equal(a.bloco().children[0], antes[0]);
  assert.equal(a.bloco().children[1], antes[1]);
  a.mandarDurante("c1", "terceira");
  assert.notEqual(a.bloco().children[1], antes[1], "com a fila diferente, o bloco é refeito");
});

test("desligar a fila devolve à caixa de cada conversa o que esperava, e o bloco esvazia", () => {
  const a = app(["c1", "c2"]);
  a.mandar("c1", "pergunta 1");
  a.mandarDurante("c1", "primeira da 1");
  a.mandarDurante("c1", "segunda da 1\ncom duas linhas");
  a.trocarPara("c2");
  a.s.caixas.set("c2", "rascunho");
  a.mandar("c2", "pergunta 2");
  a.mandarDurante("c2", "da 2");
  a.pagina.desmontar();
  assert.equal(a.s.caixas.get("c1"), "primeira da 1\n\nsegunda da 1\ncom duas linhas");
  assert.equal(a.s.caixas.get("c2"), "rascunho\nda 2", "depois do que já estava escrito");
  assert.equal(a.bloco().hidden, true);
  assert.deepEqual(a.bloco().children, []);
  assert.deepEqual(a.s.enviados, ["c1: pergunta 1", "c2: pergunta 2"], "desligar não manda nada");
});
