# Fila de mensagens do meu-bot

[![MBP 1](https://img.shields.io/badge/MBP-1-2f6feb)](https://github.com/meu-bot-modulos/meu-bot-protocol)

Um **adicional** do [meu-bot](https://github.com/diegofornalha/meu-bot): enquanto o agente responde, a caixa de
escrever segue livre. O que você manda entra numa fila acima da caixa e sai sozinho, uma mensagem de cada vez, quando a
resposta termina.

- A fila só anda depois de uma resposta que terminou bem. Se você parar a resposta, ou ela for recusada ou der erro, a
  fila **pausa**: as mensagens ficam, e você manda quando quiser, com "Enviar agora" ou mandando outra à mão.
- Cada mensagem tem o ✎ (volta para a caixa, para editar) e o ✕ (sai da fila). "Limpar" esvazia a fila.
- Cada conversa tem a sua fila. A conversa que não está à frente manda a dela do mesmo jeito.
- A fila leva só texto: com anexos na caixa, a mensagem espera a resposta acabar.
- A fila vive na janela: fechar a conversa ou o app descarta o que esperava. Desligar ou remover o módulo devolve as
  mensagens à caixa de escrever de cada conversa.

## Como instalar

No meu-bot (e nos apps feitos dele, como o Claude Code Compartilhado), abra **Módulos › Adicionais** e use o cartão
"Fila de mensagens":

1. **Assinar** leva ao pagamento. No teste grátis do Pro a Fila já vem incluída.
2. Com o adicional na conta, o cartão mostra "Falta instalar". **Instalar** abre a prévia deste repositório em Meus
   módulos; instalar já liga o módulo.
3. Nas conversas daquela máquina, mande uma mensagem enquanto o agente responde: ela espera na fila.

A Fila vale **por máquina**: para tê-la em outra máquina, instale o módulo nela também. Instalado, o módulo aparece em
**Módulos › Meus módulos**, onde se atualiza e se remove. Também dá para importá-lo por lá, colando o link deste
repositório.

## As duas partes deste repositório

| Parte | Onde | Como chega |
|---|---|---|
| **O módulo** | `modulos.json` e `modulo/` | O cartão (ou Meus módulos) o instala na máquina, do último commit daqui. Ele não grava regras nem sobe serviço: o módulo ligado é o que diz ao app para mostrar a fila nas conversas daquela máquina |
| **O código da janela** | `recurso.json` e `codigo/` | Vem **dentro do app**: entra no empacotamento, do commit aprovado no `recursos.json` do meu-bot. Com o app aberto, nada daqui é baixado para rodar na janela |

Por isso "Atualizar" o módulo não muda a fila: o comportamento novo chega com a versão do app que trouxer o commit
novo. E a fila só roda com as duas coisas, o adicional na conta e o módulo ligado na máquina; sem uma delas, a caixa de
escrever espera a resposta acabar.

## Quem libera não é este repositório

Aqui moram o **módulo** e o **código** da fila. O preço, o teste grátis e quem tem o adicional ficam no meu-bot
(`src/shared/adicionais.ts`) e na conta da pessoa. O `recurso.json` só diz qual é o add-on (`meu-bot-fila`), e o app
recusa o recurso que cite um add-on que não é o dele. Importar o módulo sem ter o adicional não libera nada: o módulo
liga, e a fila não aparece.

## Para quem mexe no código

O código da janela é um **recurso** do meu-bot: mora num repositório próprio e entra no app **no empacotamento**, do
commit aprovado no `recursos.json` do core. A regra inteira está no guia do core, `docs/guia/recursos.md` (a parte do
adicional: "Recurso que é um adicional"); o contrato do módulo, em `docs/guia/modulos.md`.

```
modulos.json            a ficha do módulo (um só): o que a página Módulos mostra e os scripts que ela roda
modulo/instalar.sh      liga o módulo na máquina. Não grava nada: a fila é da janela
modulo/desinstalar.sh   desliga
recurso.json            id, api (2), rótulo, descrição, versão e o `adicional`: o add-on e as frases do cartão
codigo/pagina.ts        janela: `montar(api)`. Guarda a fila de cada conversa e desenha o bloco acima da caixa
codigo/fila-core.ts     a regra da fila: quando anda, quando pausa, o título (puro)
codigo/main.ts          processo principal: `ativar(api)`, vazio. A fila é só da janela
codigo/estilo.css       o estilo do bloco
contrato/               cópia dos dois arquivos de tipos do core (api 2), para o `tsc` daqui
tests/                  node --test
```

O código só faz `import type` do contrato (`meu-bot/recurso-main`, `meu-bot/recurso-pagina`): tudo o que usa do app
chega por argumento. A conversa, a caixa de escrever e o espaço acima dela vêm em `api.conversa`. Fora isso, só os
arquivos da própria `codigo/`. Sem dependência npm, sem `electron`.

O desenho usa os tokens e as classes de botão do app (`--s-*`, `--r-*`, `--muted`, `--line`, `--fg`; `btn btn-ghost
btn-small`), que valem no claro e no escuro. O bloco é pensado primeiro para a janela estreita (iPhone Duo fechado e
360 px): o título cabe numa linha, com "Pausada" na frente, e o texto que não cabe vira reticência.

O `id` do módulo (`fila`) e o `produto` (`meu-bot-fila`) são os que a tabela do core espera: o cartão procura esse
módulo na máquina para saber se a fila vale nela. O empacotamento do core recusa este repositório se eles mudarem.

### Testar

```sh
npm ci
npm test
```

`tests/pagina.test.mjs` monta o recurso como o app monta, sobre uma conversa de mentira e um DOM de mentira
(`tests/dom.mjs`): mandar durante a resposta, a fila que anda sozinha, a pausa, "Enviar agora", editar, tirar, limpar,
duas conversas, fechar e desligar. `tests/fila-core.test.mjs` cobre a regra pura. `tests/modulo.test.mjs` confere a
ficha do módulo e roda os dois scripts numa casa de mentira; `tests/manifesto.test.mjs`, as frases do cartão.

### Ver no app

Com o repositório do core ao lado:

```sh
cd ../meu-bot
npm run build
node scripts/recursos.mjs --pasta ../meu-bot-fila     # compila contra o contrato do core e confere o módulo
npm start
```

No app, em Módulos › Meus módulos, cole o caminho desta pasta no campo do link e instale: vale o último commit dela.
Para ver no pacote, sem instalar o app: `node scripts/package.mjs --variant client-staging --recurso ../meu-bot-fila`.

### Publicar uma versão

1. Suba a versão no `recurso.json`, no `modulos.json` e no `package.json` (é uma só, e o teste confere), escreva o item
   no `CHANGELOG.md` e crie a tag (`v0.1.0`).
2. No core, um PR troca o `commit` deste recurso no `recursos.json` pelo **hash inteiro** do commit da tag. É esse PR
   que leva o código novo da janela para os apps.

O que muda só no módulo (`modulos.json`, `modulo/`) chega quando a pessoa clica em Atualizar, em Meus módulos; o que
muda em `codigo/`, só com o app.

A pasta `contrato/` é cópia de `src/shared/ipc/recurso.ts` e `src/renderer/recursos/api.ts` do core. Quem vale é o
core: o CI deste repositório compila o recurso com o compilador de lá, confere o `modulos.json` com o leitor do app e
avisa se as cópias ficaram para trás.

## Limites conhecidos

- A fila não sobrevive a fechar o app nem a recarregar a janela.
- Só texto: mensagem com anexo não entra na fila.
- O que chega pela entrada rápida ou pelo Acervo, numa conversa que já tem fila pausada, não tira a pausa.
- Por máquina: o módulo ligado numa máquina não liga a fila nas conversas de outra.

## Licença

MIT. Veja [LICENSE](LICENSE).
