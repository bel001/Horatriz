import { combinar } from "./compatibilidad";
import type { Disponible, Reglas } from "./modelo";

self.onmessage = ({ data }: MessageEvent<{ grupo: Disponible[][]; reglas: Reglas }>) => {
  self.postMessage(combinar(data.grupo, data.reglas));
};
