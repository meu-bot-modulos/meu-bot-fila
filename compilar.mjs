// Compila codigo/ para .compilado/, de onde os testes deste repositório leem: o lado do processo principal como
// CommonJS e o da janela como módulo ES, com as mesmas opções de rigor do core. No app quem compila é o core
// (scripts/recursos.mjs de lá), contra o contrato dele; isto aqui é só para o recurso se conferir sozinho.
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

rmSync(".compilado", { recursive: true, force: true });
for (const projeto of ["tsconfig.main.json", "tsconfig.pagina.json"]) {
  const r = spawnSync("tsc", ["-p", projeto], { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
// O compilado da janela é módulo ES: o Node precisa saber disso para os testes o importarem.
writeFileSync(".compilado/pagina/package.json", '{ "type": "module" }\n');
