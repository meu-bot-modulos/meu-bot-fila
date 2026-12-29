// O módulo que o cartão da Fila instala na máquina (`modulos.json` e a pasta `modulo/`): a ficha que a página Módulos
// mostra e os dois scripts, rodados aqui numa casa de mentira. Quem confere o formato de verdade é o leitor do meu-bot
// (no CI, o job "Encaixa no meu-bot"); aqui fica o que é deste repositório.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const R = fileURLToPath(new URL("..", import.meta.url));
const ler = (f) => readFileSync(join(R, f), "utf8");
const MANIFESTO = JSON.parse(ler("modulos.json"));
const M = MANIFESTO.modulos[0];
const recurso = JSON.parse(ler("recurso.json")), pacote = JSON.parse(ler("package.json"));
const SCRIPTS = ["instalar.sh", "desinstalar.sh"];

/** Uma casa de mentira, com espaço e aspa no caminho: os scripts não podem depender de caminho "limpo". */
function casa(t) {
  const h = mkdtempSync(join(tmpdir(), "fi la'-"));
  t.after(() => rmSync(h, { recursive: true, force: true }));
  return { h, dir: join(h, ".local/share/meu-bot/modulos/fila") };
}
/** Roda um script do módulo como o meu-bot roda: com `sh`, a casa em HOME e a pasta do módulo em MODULO_DIR. */
function sh(script, c, comPasta = true) {
  const env = { PATH: process.env.PATH, HOME: c.h, ...(comPasta ? { MODULO_DIR: c.dir } : {}) };
  const r = spawnSync("sh", [join(R, M.pasta, script)], { env, encoding: "utf8" });
  return { codigo: r.status, s: `${r.stdout}${r.stderr}` };
}
const tudoEm = (d) => (existsSync(d) ? readdirSync(d, { recursive: true }).map(String).sort() : []);

test("um módulo só, e o id, o produto e a versão batem entre os arquivos", () => {
  assert.equal(MANIFESTO.modulos.length, 1, "um módulo só: é o que o importar pelo link aceita");
  // O produto é o add-on, e o id é o que o app procura na máquina para saber se a fila vale nela.
  assert.equal(MANIFESTO.produto, "meu-bot-fila");
  assert.equal(MANIFESTO.produto, recurso.adicional.addon);
  assert.equal(MANIFESTO.produto, pacote.name);
  assert.equal(M.id, "fila");
  assert.equal(M.id, recurso.id);
  assert.equal(M.rotulo, recurso.rotulo, "o cartão e a ficha do módulo têm o mesmo nome");
  // Uma versão só para o repositório: a do módulo, a do código da janela e a do pacote.
  assert.equal(M.versao, recurso.versao);
  assert.equal(M.versao, pacote.version);
  assert.equal(/^## (\d+\.\d+\.\d+)/m.exec(ler("CHANGELOG.md"))[1], M.versao, "a versão de cima do CHANGELOG é a do módulo");
});

test("a ficha cabe no que o meu-bot lê (o que passa do limite ele corta sem avisar)", () => {
  assert.match(M.id, /^[a-z][a-z0-9-]{1,40}$/);
  assert.match(M.versao, /^\d+\.\d+\.\d+$/);
  assert.match(M.pasta, /^[a-z0-9][a-z0-9._-]{0,60}$/);
  assert.deepEqual([M.instalar, M.desinstalar], SCRIPTS);
  assert.ok(M.rotulo.length <= 80 && M.descricao.length <= 600 && M.categoria.length <= 40);
  assert.ok(M.guia.paraQue.length <= 600 && M.guia.cuidados.length <= 8 && M.guia.cuidados.every((c) => c.length <= 300));
  assert.ok(M.guia.texto.length <= 20 && M.guia.texto.every((x) => x.length <= 1200));
  assert.ok(M.requisitos.every((r) => r.length <= 200));
  assert.ok(M.passos.length <= 10);
  for (const p of M.passos) {
    assert.match(p.id, /^[a-z][a-z0-9-]{0,40}$/);
    assert.match(p.conclui, /^(ligado|manual)$/);
    assert.ok(p.titulo.length <= 100 && p.texto.length <= 1200 && (p.botao ?? "").length <= 40);
  }
  assert.equal(new Set(M.passos.map((p) => p.id)).size, M.passos.length);
  assert.equal(M.passos[0].conclui, "ligado", "o primeiro passo se conclui sozinho quando o módulo liga");
  // Nada roda na máquina e nada é pedido à pessoa: sem página, sem teste de conexão, sem credencial e sem opção. Sem
  // o teste, o selo do módulo ligado é "Ligado" (com ele seria "Ligado · não testado", e não há o que testar).
  for (const campo of ["pagina", "testar", "credenciais", "opcoes", "requer", "gateways", "exemplos"]) assert.equal(M[campo], undefined, campo);
});

test("a pasta do módulo leva só os dois scripts, e eles não chamam nada de fora", () => {
  // O meu-bot copia esta pasta para a máquina: o código da janela (codigo/) não vai junto, ele vem dentro do app.
  assert.deepEqual(tudoEm(join(R, M.pasta)), [...SCRIPTS].sort());
  for (const s of SCRIPTS) {
    const texto = ler(join(M.pasta, s));
    assert.match(texto, /^#!\/bin\/sh\n/, s);
    assert.match(texto, /^set -eu$/m, s);
    assert.ok((statSync(join(R, M.pasta, s)).mode & 0o111) !== 0, `${s} é executável`);
    assert.doesNotMatch(texto.replace(/^#.*$/gm, ""), /\b(curl|wget|ssh|scp|npm|npx|node|python3?|sudo|git|systemctl|launchctl)\b/, `${s} não baixa, não instala e não sobe nada`);
    assert.doesNotMatch(texto, /\r/, `${s} sem fim de linha do Windows`);
  }
});

test("instalar: termina bem, diz que ligou e não grava nada além da pasta do módulo", (t) => {
  const c = casa(t);
  for (const vez of [1, 2]) {
    const r = sh("instalar.sh", c);
    assert.equal(r.codigo, 0, r.s);
    assert.match(r.s, /^fila=ligado \(mande uma mensagem enquanto o agente responde/, `vez ${vez}: pode rodar de novo à vontade`);
  }
  assert.deepEqual(tudoEm(c.dir), [], "a pasta do módulo fica vazia: quem marca o módulo como ligado é o meu-bot");
  assert.equal(statSync(c.dir).mode & 0o077, 0, "a pasta do módulo é só da pessoa");
  assert.deepEqual(tudoEm(c.h).filter((f) => !`${f}/`.startsWith(".local/")), [], "nada fora de ~/.local/share/meu-bot/modulos/fila");
});

test("desinstalar: termina bem, diz que desligou e não deixa nada para trás", (t) => {
  const c = casa(t);
  assert.equal(sh("instalar.sh", c).codigo, 0);
  const antes = tudoEm(c.h);
  const r = sh("desinstalar.sh", c);
  assert.equal(r.codigo, 0, r.s);
  assert.match(r.s, /^fila=desligado \(o que esperava na fila volta para a caixa de escrever\)/);
  assert.deepEqual(tudoEm(c.h), antes, "não apaga nem cria nada: a pasta do módulo é do meu-bot");
  // Desinstalar sem nunca ter instalado (o Remover de um módulo que não chegou a ligar) também termina bem.
  const outra = casa(t);
  assert.equal(sh("desinstalar.sh", outra).codigo, 0);
  assert.deepEqual(tudoEm(outra.h), []);
});

test("sem MODULO_DIR os scripts param com a frase, sem mexer em nada", (t) => {
  for (const s of SCRIPTS) {
    const c = casa(t);
    const r = sh(s, c, false);
    assert.notEqual(r.codigo, 0, s);
    assert.match(r.s, /rode pelo meu-bot \(página Módulos\): falta MODULO_DIR/, s);
    assert.deepEqual(tudoEm(c.h), [], s);
  }
});
