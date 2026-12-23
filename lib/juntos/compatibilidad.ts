import { DIAS } from "../model";
import { esViaje, type Disponible, type Franja, type Reglas } from "./modelo";
import type { Coordinacion } from "./ia";

type Ventana = Franja & { clave?: string };
export type Encuentro = Ventana & { personas: number[] };
export interface Plan {
  indices: number[];
  encuentros: Encuentro[];
  minutos: number;
  calidad: number;
  valor: number;
  // Solo en los planes de "Hazlo con IA": entradas, salidas y clases compartidas.
  coordinacion?: Coordinacion[];
}

export function ventanas(opcion: Disponible, reglas: Reglas): Ventana[] {
  const { objetivo, dia, margen } = reglas;
  let lista: Ventana[];
  if (esViaje(objetivo)) {
    // Un minuto representa la hora exacta de entrada o salida, no un descanso.
    lista = (opcion.jornadas ?? []).map(j => {
      const inicio = objetivo === "entrada" ? j.inicio : j.fin;
      return { dia: j.dia, inicio, fin: inicio + 1 };
    });
  } else if (objetivo === "clase") {
    lista = (opcion.clases ?? []).filter(c => c.codigo && c.nrc).map(c => ({
      dia: c.dia, inicio: c.inicio, fin: c.fin, clave: c.codigo.trim().toUpperCase() + " · NRC " + c.nrc.trim(),
    }));
  } else {
    const [desde, hasta] = objetivo === "almuerzo" ? [720, 900] :
      objetivo === "personalizado" ? [reglas.desde, reglas.hasta] : [0, 1440];
    lista = opcion.libres.map(f => ({
      dia: f.dia, inicio: Math.max(f.inicio + margen, desde), fin: Math.min(f.fin - margen, hasta),
    }));
  }
  return lista.filter(v => (!dia || v.dia === dia) && v.fin > v.inicio);
}

function ordenar(a: Ventana, b: Ventana) {
  return DIAS.indexOf(a.dia) - DIAS.indexOf(b.dia) || a.inicio - b.inicio || b.fin - a.fin;
}

type Candidato = Ventana & { persona: number; indice: number };

// Cada posible encuentro empieza cuando empieza la disponibilidad de alguien.
// Por persona basta conservar la alternativa que llega más lejos desde ese instante.
function recorrer(opciones: Ventana[][][], duracion: number, minimo: number,
  visitar: (inicio: number, presentes: Candidato[]) => void) {
  const grupos = new Map<string, Candidato[]>();
  opciones.forEach((lista, persona) => lista.forEach((franjas, indice) => {
    for (const f of franjas) {
      if (f.fin - f.inicio < duracion) continue;
      const clave = f.dia + "|" + (f.clave ?? "");
      const grupo = grupos.get(clave) ?? [];
      grupo.push({ ...f, persona, indice });
      grupos.set(clave, grupo);
    }
  }));
  for (const grupo of grupos.values()) {
    grupo.sort(ordenar);
    const activas: (Candidato | undefined)[] = Array(opciones.length).fill(undefined);
    for (let i = 0; i < grupo.length; ) {
      const inicio = grupo[i].inicio;
      while (i < grupo.length && grupo[i].inicio === inicio) {
        const f = grupo[i++];
        const anterior = activas[f.persona];
        if (!anterior || f.fin > anterior.fin || (f.fin === anterior.fin && f.indice < anterior.indice)) activas[f.persona] = f;
      }
      const personas = activas.filter((a): a is Candidato => !!a && a.fin - inicio >= duracion);
      if (personas.length >= minimo) visitar(inicio, personas);
    }
  }
}

export function combinar(grupo: Disponible[][], reglas: Reglas): Plan[] {
  if (grupo.length < 2 || grupo.some(lista => !lista.length)) return [];
  const minimo = reglas.minimo || grupo.length;
  const viaje = esViaje(reglas.objetivo);
  const duracion = viaje || reglas.objetivo === "clase" ? 1 : reglas.minutos;
  const opciones = grupo.map(lista => lista.map(o => ventanas(o, reglas)));
  const evaluadas = new Set<string>();
  const mejores = new Map<string, Plan>();

  function evaluar(indices: number[]) {
    const id = indices.join(",");
    if (evaluadas.has(id)) return;
    evaluadas.add(id);
    const encuentros: Encuentro[] = [];
    const ultimos = new Map<string, number>();
    recorrer(indices.map((i, p) => [opciones[p][i]]), duracion, minimo, (inicio, presentes) => {
      // Si se une otra persona a mitad del hueco, conservar también el tramo de mayor asistencia.
      for (const fin of new Set(presentes.map(p => p.fin))) {
        const personas = presentes.filter(p => p.fin >= fin).map(f => f.persona);
        if (personas.length < minimo) continue;
        const { dia, clave } = presentes[0];
        const llave = [dia, clave, ...personas].join("/");
        if ((ultimos.get(llave) ?? -1) >= fin) continue;
        ultimos.set(llave, fin);
        encuentros.push({ dia, inicio, fin, personas, clave });
      }
    });
    if (!encuentros.length) return;
    encuentros.sort(ordenar);
    // Calcular la unión por día para no contar dos veces un tramo compartido.
    let minutos = 0;
    let valor = 0;
    const finDia = new Map<string, number>();
    for (const f of encuentros) {
      const fin = finDia.get(f.dia) ?? 0;
      const nuevos = Math.max(0, f.fin - Math.max(f.inicio, fin));
      finDia.set(f.dia, Math.max(fin, f.fin));
      minutos += nuevos;
      valor += (viaje ? 60 : Math.min(120, nuevos)) + (f.personas.length / grupo.length) * 15;
    }
    const calidad = Math.round(indices.reduce((s, i, p) => s + grupo[p][i].puntos, 0) / grupo.length);
    valor += calidad * (reglas.objetivo === "equilibrio" ? 3 : 0.25) + finDia.size * 20;
    const llave = JSON.stringify(encuentros);
    const previo = mejores.get(llave);
    if (!previo || valor > previo.valor) mejores.set(llave, { indices, encuentros, minutos: viaje ? 0 : minutos, calidad, valor });
  }

  const base = grupo.map(lista => lista.reduce((mejor, o, i) => o.puntos > lista[mejor].puntos ? i : mejor, 0));
  evaluar(base);
  // Una propuesta por inicio viable en lugar de enumerar hasta 60^8 combinaciones.
  recorrer(opciones, duracion, minimo, (_, presentes) => {
    const indices = [...base];
    for (const f of presentes) indices[f.persona] = f.indice;
    evaluar(indices);
  });
  const ordenarPlanes = () => [...mejores.values()].sort((a, b) => b.valor - a.valor || b.minutos - a.minutos);
  // Refinar sólo las mejores candidatas, respetando todas las decisiones de cada alumno.
  for (const plan of ordenarPlanes().slice(0, 3)) {
    grupo.forEach((lista, p) => lista.forEach((_, i) => {
      const indices = [...plan.indices];
      indices[p] = i;
      evaluar(indices);
    }));
  }
  return ordenarPlanes().slice(0, 3);
}
