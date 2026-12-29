/**
 * Fila de mensagens, processo principal: nada. A fila vive na janela (`pagina.ts`), junto da conversa. O contrato pede
 * os dois lados; este existe para o core ter o que ativar e encerrar.
 */
import type { AtivarRecurso } from "meu-bot/recurso-main";

export const ativar: AtivarRecurso = () => ({ encerrar() { /* nada foi iniciado */ } });
