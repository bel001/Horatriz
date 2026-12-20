import { inicial, type Acceso, type Disponible, type Reglas, type Sala } from "./modelo";

// Lo que cada participante publica en el canal. No existe un servidor propio:
// la sala es la unión de lo que publican las personas conectadas.
export interface Presencia {
  id: string;
  nombre: string;
  desde: number;
  opciones: Disponible[];
  version: number;
  voto: number | null;
  votoRevision: number;
  reglas: Reglas;
}

export const MAX_MIEMBROS = 8;
// Margen por debajo del límite de mensajes de Supabase Realtime en el plan gratuito.
export const LIMITE_BYTES = 200_000;
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generarCodigo() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => ALFABETO[n % 32]).join("");
}

function hash(texto: string) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return h >>> 0;
}

function esPresencia(p: unknown): p is Presencia {
  const v = p as Presencia;
  return !!v && typeof v.id === "string" && typeof v.nombre === "string" && typeof v.desde === "number" &&
    Array.isArray(v.opciones) && typeof v.version === "number" && !!v.reglas;
}

// presenceState() agrupa por clave. Una misma persona puede aparecer dos veces tras reconectar.
export function presencias(estado: Record<string, unknown[]>): Presencia[] {
  const porId = new Map<string, Presencia>();
  for (const lista of Object.values(estado)) {
    for (const p of lista) {
      if (!esPresencia(p)) continue;
      const previa = porId.get(p.id);
      if (!previa || p.version >= previa.version) porId.set(p.id, p);
    }
  }
  return [...porId.values()].sort((a, b) => a.desde - b.desde || a.id.localeCompare(b.id)).slice(0, MAX_MIEMBROS);
}

export function construirSala(codigo: string, lista: Presencia[], version: number): Sala {
  const reglas = lista[0]?.reglas ?? inicial;
  // Cambiar el objetivo, entrar, salir o publicar otras opciones invalida los votos.
  const revision = hash(JSON.stringify([reglas, lista.map((p) => [p.id, p.version])]));
  return {
    codigo, version, revision, reglas,
    miembros: lista.map((p) => ({
      id: p.id, nombre: p.nombre, conectado: true, opciones: p.opciones,
      voto: p.votoRevision === revision && Number.isInteger(p.voto) ? p.voto : null,
    })),
  };
}

export function validarIngreso(lista: Presencia[], yo: Acceso, modo: "crear" | "unir" | "volver") {
  const otros = lista.filter((p) => p.id !== yo.id);
  if (modo === "crear" && otros.length) return "Ese código ya está en uso. Inténtalo de nuevo.";
  if (modo === "unir" && !otros.length) return "No encontramos la sala. Revisa el código o pide una nueva invitación.";
  if (otros.length >= MAX_MIEMBROS) return "La sala ya tiene 8 participantes.";
  const nombre = yo.nombre.trim().toLowerCase();
  if (otros.some((p) => p.nombre.trim().toLowerCase() === nombre)) return "Ese nombre ya está en la sala. Elige otro.";
  return "";
}
