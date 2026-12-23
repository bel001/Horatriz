import { DIAS, type Dia, type HorarioResult, type BloquePersonal } from "../model";

export const objetivos = {
  libre: "Tiempo juntos", almuerzo: "Almorzar juntos", estudio: "Estudiar juntos",
  equilibrio: "Equilibrar horarios", personalizado: "Elegir una franja",
  entrada: "Llegar juntos", salida: "Salir juntos", clase: "Mismo curso y NRC",
  ia: "Hazlo con IA (todo a la vez)",
};
export type Objetivo = keyof typeof objetivos;
export interface Reglas {
  objetivo: Objetivo;
  dia: Dia | "";
  minutos: number;
  minimo: number;
  desde: number;
  hasta: number;
  margen: number;
}

export const inicial: Reglas = {
  objetivo: "libre", dia: "", minutos: 30, minimo: 0, desde: 720, hasta: 900, margen: 0,
};

export type Privacidad = "libres" | "cursos" | "completo";
export type Franja = { dia: Dia; inicio: number; fin: number };
export type Clase = Franja & {
  curso: string; codigo: string; nrc: string; seccion: string; docente?: string; aula?: string;
};
export interface Disponible {
  libres: Franja[];
  puntos: number;
  jornadas?: Franja[];
  clases?: Clase[];
}
export interface Participante {
  id: string;
  nombre: string;
  conectado: boolean;
  opciones: Disponible[];
  voto: number | null;
}
export interface Sala {
  codigo: string;
  version: number;
  revision: number;
  reglas: Reglas;
  miembros: Participante[];
}
// `desde` ordena a los participantes. El primero que entró organiza la sala.
export type Acceso = { codigo: string; id: string; nombre: string; desde: number };
export type Cambio =
  | { accion: "publicar"; opciones: Disponible[] }
  | { accion: "reglas"; reglas: Reglas }
  | { accion: "votar"; revision: number; voto: number | null }
  | { accion: "pedirIA" }
  | { accion: "salir" }
  | { accion: "quitar"; idMiembro: string };

export function esViaje(objetivo: Objetivo) {
  return objetivo === "entrada" || objetivo === "salida";
}

// Los días sin clases presenciales no cuentan como tiempo disponible en el campus.
export function disponibilidad(h: HorarioResult, ocupados: BloquePersonal[], privacidad: Privacidad, viajes: boolean): Disponible {
  const libres: Franja[] = [];
  const jornadas: Franja[] = [];
  for (const dia of DIAS) {
    const clases = h.sesiones.filter(s => s.dia === dia).sort((a, b) => a.inicio - b.inicio);
    const presenciales = clases.filter(s => !s.esVirtual);
    if (!presenciales.length) continue;
    const inicio = presenciales[0].inicio;
    const fin = presenciales[presenciales.length - 1].fin;
    jornadas.push({ dia, inicio, fin });
    let hora = inicio;
    const bloques = [...clases, ...ocupados.filter(b => b.dia === dia)].sort((a, b) => a.inicio - b.inicio);
    for (const bloque of bloques) {
      if (bloque.inicio >= fin) break;
      if (bloque.inicio > hora) libres.push({ dia, inicio: hora, fin: bloque.inicio });
      hora = Math.max(hora, bloque.fin);
    }
  }
  const opcion: Disponible = { libres, puntos: Math.round(h.score) };
  if (viajes) opcion.jornadas = jornadas;
  if (privacidad !== "libres") {
    opcion.clases = h.sesiones.map(({ dia, inicio, fin, curso, codigo, seccion, nrc, aula, docente }) => ({
      dia, inicio, fin, curso, codigo, seccion, nrc,
      ...(privacidad === "completo" ? { aula, docente } : {}),
    }));
  }
  return opcion;
}
