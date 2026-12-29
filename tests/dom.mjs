// Um DOM de mentira, só com o que a página da fila usa (o Node não tem `document`): criar elemento, classe, texto,
// atributo, filhos e clique. O teste lê a árvore como a pessoa leria a tela.

class Elemento {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.className = "";
    this.textContent = "";
    this.title = "";
    this.type = "";
    this.hidden = false;
    this.children = [];
    this.atributos = new Map();
    this.ouvintes = [];
  }
  get classList() {
    const el = this;
    return { add(...nomes) { el.className = [...new Set([...el.className.split(" ").filter(Boolean), ...nomes])].join(" "); }, contains: (nome) => el.className.split(" ").includes(nome) };
  }
  setAttribute(nome, valor) { this.atributos.set(nome, String(valor)); }
  getAttribute(nome) { return this.atributos.get(nome) ?? null; }
  addEventListener(tipo, ouvinte) { this.ouvintes.push({ tipo, ouvinte }); }
  append(...filhos) { this.children.push(...filhos); }
  replaceChildren(...filhos) { this.children = [...filhos]; }
  click() { for (const o of this.ouvintes) if (o.tipo === "click") o.ouvinte({ type: "click" }); }
}

export const criarDocumento = () => ({ createElement: (tag) => new Elemento(tag) });

/** Todos os elementos debaixo de `raiz` (ela não entra) com a classe `classe`, na ordem da tela. */
export function comClasse(raiz, classe) {
  const achados = [];
  const descer = (el) => { for (const f of el.children) { if (f.className.split(" ").includes(classe)) achados.push(f); descer(f); } };
  descer(raiz);
  return achados;
}

/** Os botões debaixo de `raiz`, na ordem da tela. */
export function botoes(raiz) {
  const achados = [];
  const descer = (el) => { for (const f of el.children) { if (f.tagName === "BUTTON") achados.push(f); descer(f); } };
  descer(raiz);
  return achados;
}
