import { combinar } from "./compatibilidad";
import { optimizarTodo } from "./ia";
import type { Disponible, Reglas } from "./modelo";

self.onmessage = ({ data }: MessageEvent<{ grupo: Disponible[][]; reglas: Reglas }>) => {
  const { grupo, reglas } = data;
  self.postMessage(reglas.objetivo === "ia" ? optimizarTodo(grupo, reglas) : combinar(grupo, reglas));
};
