# Mudanças

## 0.1.0 (29 dez 2026)

A Fila de mensagens sai do repositório do meu-bot e passa a morar aqui, com as duas partes dela: o módulo que o cartão
instala na máquina e o código da janela, que entra no app como recurso.

- **O cartão agora instala.** Em Módulos › Adicionais, com o adicional na conta, o cartão mostra "Falta instalar":
  Instalar importa este repositório, e o módulo aparece em Meus módulos, onde se atualiza e se remove. É o mesmo
  caminho do Tema pelo chat.
- **A Fila vale por máquina.** Ela aparece nas conversas da máquina em que o módulo está ligado. Quem já usava a Fila
  instala uma vez em cada máquina onde a quer.
- **Desligar ou remover o módulo com mensagens esperando** (ou perder o adicional) devolve as mensagens à caixa de
  escrever de cada conversa. Antes, as que já estavam na fila continuavam saindo.
- **A pausa é da fila.** Esvaziar à mão uma fila pausada não deixa a pausa para a próxima mensagem que entrar.

E uma melhoria que não se vê: o bloco só é redesenhado quando a fila muda, então a lista não perde a rolagem e um
clique não se perde enquanto a resposta chega.
