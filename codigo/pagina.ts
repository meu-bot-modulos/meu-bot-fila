/**
 * Fila de mensagens, janela. Enquanto uma conversa responde, o que a pessoa manda fica guardado acima da caixa de
 * escrever e sai sozinho, uma mensagem de cada vez, quando a resposta termina bem. Parar, recusa ou erro pausam a
 * fila: as mensagens ficam, e a pessoa manda quando quiser ("Enviar agora" ou um envio à mão). Cada conversa tem a
 * sua fila; ela vive só nesta janela e some quando a conversa fecha. A regra está em `fila-core.ts`; aqui fica o que
 * guarda as filas e o que mexe na tela.
 *
 * Do app, só `import type` do contrato: a conversa, a caixa de escrever e o espaço acima dela chegam em `api.conversa`.
 */
import type { MontarRecurso } from "meu-bot/recurso-pagina";
// Na janela o import relativo termina em .js: o arquivo é carregado como módulo ES, e o navegador não adivinha a extensão.
import { DICA_DA_CAIXA, deveDespachar, enfileirar, pausaAFila, pausaNaVolta, proximaDaFila, removerDaFila, textoDeVolta, tituloDaFila } from "./fila-core.js";

/** A fila de uma conversa. Só existe com mensagem esperando: fila que esvazia sai do mapa, e a pausa vai junto. */
interface Fila {
  itens: string[];
  /** A resposta anterior não terminou bem: nada sai sozinho até a pessoa mandar. */
  pausada: boolean;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe: string, texto?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe !== "") e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}
function botao(classe: string, texto: string, clique: () => void): HTMLButtonElement {
  const b = el("button", classe, texto);
  b.type = "button";
  b.addEventListener("click", clique);
  return b;
}

export const montar: MontarRecurso = (api) => {
  const c = api.conversa;
  const filas = new Map<string, Fila>();
  const bloco = c.acimaDaCaixa();
  bloco.classList.add("fila");
  bloco.setAttribute("aria-live", "polite");
  bloco.hidden = true;
  /**
   * O que o bloco mostra agora. A caixa de escrever é repintada muitas vezes sem a fila mudar: com o mesmo desenho
   * nada é refeito, e a lista não perde a rolagem nem o botão sai de baixo do ponteiro no meio de um clique.
   */
  let desenhado = "";

  /** Grava a fila da conversa; vazia, sai do mapa. */
  function guardar(conversa: string, itens: string[], pausada: boolean): void {
    if (itens.length === 0) filas.delete(conversa); else filas.set(conversa, { itens, pausada });
  }

  /** Manda a primeira da fila (a resposta anterior terminou bem, ou a pessoa clicou "Enviar agora"). */
  function despachar(conversa: string): void {
    const f = filas.get(conversa);
    if (f === undefined || c.ocupada(conversa)) return;
    const prox = proximaDaFila(f.itens);
    if (prox === null) return;
    // Sai da fila antes de sair para a conversa: o envio repinta a caixa, e a mensagem não pode aparecer nos dois lugares.
    guardar(conversa, prox.resto, false);
    // Não saiu (a conversa fechou, ou outra resposta começou): volta para a frente da fila, como estava.
    if (c.enviar(conversa, prox.texto) !== "ok") guardar(conversa, f.itens, f.pausada);
    pintar();
  }

  function pintar(): void {
    const conversa = c.ativa();
    const f = conversa === null ? undefined : filas.get(conversa);
    if (conversa === null || f === undefined) {
      if (desenhado !== "") { bloco.replaceChildren(); desenhado = ""; }
      bloco.hidden = true;
      return;
    }
    // "Enviar agora" só com a fila pausada e a conversa livre: durante a resposta não há o que mandar.
    const comEnviarAgora = f.pausada && !c.ocupada(conversa);
    const desenho = JSON.stringify([conversa, f.itens, f.pausada, comEnviarAgora]);
    if (desenho === desenhado) return;
    desenhado = desenho;
    const topo = el("div", "fila-topo");
    topo.append(el("span", "fila-titulo", tituloDaFila(f.itens.length, f.pausada)));
    if (comEnviarAgora) topo.append(botao("btn btn-ghost btn-small", "Enviar agora", () => { despachar(conversa); c.focarCaixa(); }));
    topo.append(botao("btn btn-ghost btn-small", "Limpar", () => { filas.delete(conversa); pintar(); c.focarCaixa(); }));
    const lista = el("ol", "fila-lista");
    f.itens.forEach((texto, i) => {
      const item = el("li", "fila-item");
      const t = el("span", "fila-texto", texto);
      t.title = texto;
      const editar = botao("fila-acao", "✎", () => {
        const agora = filas.get(conversa);
        // Só sai da fila o que chegou à caixa.
        if (agora !== undefined && c.porNaCaixa(conversa, texto)) guardar(conversa, removerDaFila(agora.itens, i), agora.pausada);
        pintar();
        c.focarCaixa();
      });
      editar.title = "Editar: volta para a caixa";
      editar.setAttribute("aria-label", "Editar esta mensagem da fila");
      const tirar = botao("fila-acao", "✕", () => {
        const agora = filas.get(conversa);
        if (agora !== undefined) guardar(conversa, removerDaFila(agora.itens, i), agora.pausada);
        pintar();
        c.focarCaixa();
      });
      tirar.title = "Tirar da fila";
      tirar.setAttribute("aria-label", "Tirar esta mensagem da fila");
      item.append(t, editar, tirar);
      lista.append(item);
    });
    bloco.replaceChildren(topo, lista);
    bloco.hidden = false;
  }

  // O que a pessoa manda durante a resposta: a caixa segue livre e a mensagem espera aqui.
  c.aoMandarDuranteAResposta(DICA_DA_CAIXA, (conversa, texto) => {
    const f = filas.get(conversa);
    guardar(conversa, enfileirar(f?.itens ?? [], texto), f?.pausada ?? false);
    pintar();
  });
  // Tudo que não terminou bem pausa a fila que houver (Parar mantém a fila).
  c.aoTerminarTurno((conversa, fim) => {
    const f = filas.get(conversa);
    if (f === undefined || !pausaAFila(fim)) return;
    f.pausada = true;
    pintar();
  });
  // A conversa aceita outra mensagem: a próxima sai, ou a fila fica pausada com o "Enviar agora" à vista.
  c.aoLiberar((conversa, fim) => {
    const f = filas.get(conversa);
    if (f === undefined) return;
    if (pausaNaVolta(fim, f.itens.length)) f.pausada = true;
    pintar();
    if (deveDespachar(fim, f.pausada)) despachar(conversa);
  });
  // Mandar à mão tira a pausa: a fila volta a andar depois desta resposta.
  c.aoMandarAMao((conversa) => {
    const f = filas.get(conversa);
    if (f === undefined || !f.pausada) return;
    f.pausada = false;
    pintar();
  });
  c.aoFechar((conversa) => { filas.delete(conversa); pintar(); });
  c.aoMudar(pintar);
  pintar();

  return {
    desmontar() {
      // Desligar a fila não some com o que esperava: cada conversa recebe de volta, na caixa dela, o que não saiu.
      for (const [conversa, f] of filas) c.porNaCaixa(conversa, textoDeVolta(f.itens));
      filas.clear();
      bloco.replaceChildren();
      bloco.hidden = true;
      desenhado = "";
    },
  };
};
