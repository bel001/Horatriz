import { DIAS, type Dia } from "../model";
import { combinar, type Encuentro, type Plan } from "./compatibilidad";
import type { Disponible, Reglas } from "./modelo";

// "Hazlo con IA": optimización automática que coordina todos los objetivos a la vez.
// Es determinista: cada dispositivo de la sala calcula el mismo resultado con los mismos datos.

export type Coordinacion =
  | { tipo: "entrada" | "salida"; dia: Dia; hora: number; personas: number[] }
  | { tipo: "clase"; clave: string; personas: number[] };

export const PESOS = {
  minutoJuntos: 1, // por minuto compartido, hasta 2 h por encuentro
  minutoAlmuerzo: 1, // extra por minuto compartido entre 12:00 y 15:00, hasta 90 por día
  diaJuntos: 20,
  viaje: 25, // por cada persona extra que entra o sale con otra
  clase: 40, // por cada persona extra en el mismo curso y NRC
  calidad: 2, // por punto del puntaje personal promedio
  sacrificio: 1, // por punto que pierde la persona más perjudicada
};
const TOLERANCIA = 20; // minutos de diferencia para considerar que llegan o salen juntos
const ALMUERZO = [720, 900] as const;
const RONDAS = 6;

function iguales(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export function encuentrosDe(elegidas: Disponible[], reglas: Reglas): Encuentro[] {
  const minimo = reglas.minimo || elegidas.length;
  const res: Encuentro[] = [];
  for (const dia of DIAS) {
    if (reglas.dia && reglas.dia !== dia) continue;
    const franjas = elegidas.map(o => o.libres.filter(f => f.dia === dia)
      .map(f => ({ inicio: f.inicio + reglas.margen, fin: f.fin - reglas.margen }))
      .filter(f => f.fin > f.inicio));
    const cortes = [...new Set(franjas.flat().flatMap(f => [f.inicio, f.fin]))].sort((a, b) => a - b);
    let actual: Encuentro | null = null;
    const cerrar = () => {
      if (actual && actual.fin - actual.inicio >= reglas.minutos) res.push(actual);
      actual = null;
    };
    for (let i = 1; i < cortes.length; i++) {
      const inicio = cortes[i - 1], fin = cortes[i];
      const personas = franjas.flatMap((l, p) => l.some(f => f.inicio <= inicio && f.fin >= fin) ? [p] : []);
      if (personas.length < minimo) { cerrar(); continue; }
      const previo = actual as Encuentro | null;
      if (previo && previo.fin === inicio && iguales(previo.personas, personas)) previo.fin = fin;
      else { cerrar(); actual = { dia, inicio, fin, personas }; }
    }
    cerrar();
  }
  return res;
}

// Agrupa a quienes llegan (o salen) con menos de TOLERANCIA minutos de diferencia.
function viajes(elegidas: Disponible[], tipo: "entrada" | "salida", diaRegla: Reglas["dia"]): Coordinacion[] {
  const res: Coordinacion[] = [];
  for (const dia of DIAS) {
    if (diaRegla && diaRegla !== dia) continue;
    const horas = elegidas.flatMap((o, p) => {
      const j = o.jornadas?.find(f => f.dia === dia);
      return j ? [{ p, hora: tipo === "entrada" ? j.inicio : j.fin }] : [];
    }).sort((a, b) => a.hora - b.hora || a.p - b.p);
    let mejor: typeof horas = [];
    for (let i = 0; i < horas.length; i++) {
      const grupo = horas.filter(h => h.hora >= horas[i].hora && h.hora - horas[i].hora <= TOLERANCIA);
      if (grupo.length > mejor.length) mejor = grupo;
    }
    if (mejor.length >= 2) res.push({ tipo, dia, hora: mejor[0].hora, personas: mejor.map(h => h.p).sort((a, b) => a - b) });
  }
  return res;
}

function clasesComunes(elegidas: Disponible[]): Coordinacion[] {
  const mapa = new Map<string, Set<number>>();
  elegidas.forEach((o, p) => {
    for (const c of o.clases ?? []) {
      if (!c.codigo || !c.nrc) continue;
      const clave = c.codigo.trim().toUpperCase() + " · NRC " + c.nrc.trim();
      (mapa.get(clave) ?? mapa.set(clave, new Set()).get(clave)!).add(p);
    }
  });
  return [...mapa].filter(([, s]) => s.size >= 2).sort(([a], [b]) => a.localeCompare(b))
    .map(([clave, s]) => ({ tipo: "clase", clave, personas: [...s].sort((a, b) => a - b) }));
}

export function evaluarConjunto(grupo: Disponible[][], indices: number[], reglas: Reglas, mejores: number[]): Plan {
  const elegidas = indices.map((i, p) => grupo[p][i]);
  const encuentros = encuentrosDe(elegidas, reglas);
  const coordinacion = [...viajes(elegidas, "entrada", reglas.dia), ...viajes(elegidas, "salida", reglas.dia), ...clasesComunes(elegidas)];
  const n = grupo.length;
  let minutos = 0;
  let valor = 0;
  const almuerzoDia = new Map<string, number>();
  for (const f of encuentros) {
    const duracion = f.fin - f.inicio;
    minutos += duracion;
    valor += Math.min(120, duracion) * PESOS.minutoJuntos * (f.personas.length / n);
    const almuerzo = Math.max(0, Math.min(f.fin, ALMUERZO[1]) - Math.max(f.inicio, ALMUERZO[0]));
    almuerzoDia.set(f.dia, (almuerzoDia.get(f.dia) ?? 0) + almuerzo);
  }
  for (const m of almuerzoDia.values()) valor += Math.min(90, m) * PESOS.minutoAlmuerzo;
  valor += new Set(encuentros.map(f => f.dia)).size * PESOS.diaJuntos;
  for (const c of coordinacion) valor += (c.personas.length - 1) * (c.tipo === "clase" ? PESOS.clase : PESOS.viaje);
  // Cada puntaje personal ya refleja las preferencias de esa persona: docentes, huecos, madrugar y días libres.
  const calidad = elegidas.reduce((s, o) => s + o.puntos, 0) / n;
  const sacrificio = Math.max(...elegidas.map((o, p) => mejores[p] - o.puntos));
  valor += calidad * PESOS.calidad - sacrificio * PESOS.sacrificio;
  return { indices, encuentros, coordinacion, minutos, calidad: Math.round(calidad), valor };
}

export function optimizarTodo(grupo: Disponible[][], reglas: Reglas): Plan[] {
  if (grupo.length < 2 || grupo.some(lista => !lista.length)) return [];
  const mejores = grupo.map(lista => Math.max(...lista.map(o => o.puntos)));
  const cache = new Map<string, Plan>();
  const evaluar = (indices: number[]) => {
    const id = indices.join(",");
    let plan = cache.get(id);
    if (!plan) cache.set(id, plan = evaluarConjunto(grupo, indices, reglas, mejores));
    return plan;
  };

  // Puntos de partida: el mejor horario de cada uno y las propuestas del buscador de tiempo juntos.
  const base = grupo.map((lista, p) => lista.findIndex(o => o.puntos === mejores[p]));
  const inicios = [base, ...combinar(grupo, { ...reglas, objetivo: "libre" }).map(p => p.indices)];

  // Descenso por coordenadas: cambiar la opción de una persona a la vez mientras el grupo mejore.
  for (const inicio of inicios) {
    let actual = evaluar(inicio);
    for (let ronda = 0; ronda < RONDAS; ronda++) {
      let mejoro = false;
      for (let p = 0; p < grupo.length; p++) {
        for (let i = 0; i < grupo[p].length; i++) {
          if (i === actual.indices[p]) continue;
          const indices = [...actual.indices];
          indices[p] = i;
          const plan = evaluar(indices);
          if (plan.valor > actual.valor + 1e-9) { actual = plan; mejoro = true; }
        }
      }
      if (!mejoro) break;
    }
  }

  // Tres planes que se vean distintos para el grupo.
  const vistos = new Set<string>();
  return [...cache.values()]
    .sort((a, b) => b.valor - a.valor || a.indices.join().localeCompare(b.indices.join()))
    .filter(p => {
      const llave = JSON.stringify([p.encuentros, p.coordinacion]);
      if (vistos.has(llave)) return false;
      vistos.add(llave);
      return true;
    })
    .slice(0, 3);
}
