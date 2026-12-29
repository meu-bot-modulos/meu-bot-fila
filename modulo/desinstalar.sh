#!/bin/sh
# Desliga o módulo da Fila de mensagens. Não há o que tirar da máquina: o instalador não grava nada além da pasta do
# módulo, que é do meu-bot. Quem tira a fila das conversas é o app, ao ver o módulo desligado: o que esperava nela
# volta para a caixa de escrever.
set -eu
: "${MODULO_DIR:?rode pelo meu-bot (página Módulos): falta MODULO_DIR}"
echo "fila=desligado (o que esperava na fila volta para a caixa de escrever)"
