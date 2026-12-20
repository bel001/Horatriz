import type { Curso, Dia, Horario, Opcion, Preferencias, ResultadoGeneracion, Restricciones } from "./model";
import { DIA_INDEX } from "./parser";
import { puntuarHorario, calcularAdvertencias, buscarDocenteEsperado } from "./scoring";
import type { MetricasHorario } from "./scoring";

export interface GenerarOpciones {
  maxResultados?: number;
  diversificar?: boolean;
  maxMs?: number;
  onProgreso?: (hecho: number, considerados: number) => void;
  fijados?: Record<string, string>;
}

interface Ocupado {
  [dia: number]: { inicio: number; fin: number }[];
}

function filasOcupado(o: Ocupado, dia: Dia): { inicio: number; fin: number }[] {
  return (o[DIA_INDEX[dia]] ??= []);
}

function opcionConflicta(opcion: Opcion, ocupado: Ocupado): boolean {
  for (const s of opcion.sesiones) {
    const filas = filasOcupado(ocupado, s.dia);
    for (const f of filas) {
      if (f.inicio < s.fin && s.inicio < f.fin) return true;
    }
  }
  return false;
}

function opcionConflictoInterno(opcion: Opcion): boolean {
  const porDia = new Map<Dia, { inicio: number; fin: number }[]>();
  for (const s of opcion.sesiones) {
    const arr = porDia.get(s.dia) ?? [];
    arr.push({ inicio: s.inicio, fin: s.fin });
    porDia.set(s.dia, arr);
  }
  for (const arr of porDia.values()) {
    arr.sort((a, b) => a.inicio - b.inicio);
    for (let i = 1; i < arr.length; i++) {
      if (arr[i - 1].fin > arr[i].inicio) return true;
    }
  }
  return false;
}

function opcionViolaRestricciones(opcion: Opcion, rest: Restricciones): boolean {
  if (rest.sinTurnosLlenos && (opcion.esLleno || opcion.sesiones.some((s) => s.esLleno))) {
    return true;
  }
  const prohibeDia = rest.sinDias.length > 0;
  const topeHora = rest.horaMax > 0;
  const bloques = rest.bloquesPersonales ?? [];
  for (const s of opcion.sesiones) {
    if (prohibeDia && rest.sinDias.includes(s.dia)) return true;
    if (topeHora && s.fin > rest.horaMax) return true;
    for (const b of bloques) {
      if (b.dia === s.dia && b.inicio < s.fin && s.inicio < b.fin) return true;
    }
  }
  return false;
}

function rutaExcedeHorasDiarias(rest: Restricciones, ruta: Horario[]): boolean {
  if (rest.maxHorasDia <= 0) return false;
  const porDia = new Map<Dia, number>();
  for (const h of ruta) {
    for (const s of h.opcion.sesiones) {
      porDia.set(s.dia, (porDia.get(s.dia) ?? 0) + (s.fin - s.inicio));
    }
  }
  const tope = rest.maxHorasDia * 60;
  for (const m of porDia.values()) {
    if (m > tope) return true;
  }
  return false;
}

export function generarHorarios(
  cursos: Curso[],
  prefs: Preferencias,
  opciones?: GenerarOpciones
): ResultadoGeneracion {
  const t0 = Date.now();
  const maxResultados = opciones?.maxResultados ?? 100;
  const maxMs = opciones?.maxMs ?? 3000;
  const onProgreso = opciones?.onProgreso;
  const fijados = opciones?.fijados;

  const ordenados = [...cursos]
    .filter((c) => c.opciones.length > 0)
    .sort((a, b) => a.opciones.length - b.opciones.length);

  // Las opciones válidas de cada curso no dependen de la ruta.
  const candidatas = ordenados.map((curso) => {
    let opcionesCurso = curso.opciones.filter((o) => !opcionConflictoInterno(o));
    const pin = fijados?.[curso.codigo];
    if (pin) {
      const fijas = opcionesCurso.filter((o) => o.id === pin);
      if (fijas.length > 0) opcionesCurso = fijas;
    }

    const porCursoDoc = prefs.docentesPorCurso ?? {};
    if (Object.keys(porCursoDoc).length > 0) {
      const conDocente = opcionesCurso.filter((o) =>
        o.sesiones.every((s) => {
          const esp = buscarDocenteEsperado(porCursoDoc, s);
          return esp ? s.docente.toLowerCase().trim().includes(esp.toLowerCase().trim()) : true;
        })
      );
      if (conDocente.length > 0) {
        opcionesCurso = conDocente;
      }
    }
    return opcionesCurso.filter((o) => !opcionViolaRestricciones(o, prefs.restricciones));
  });

  const optimos: Array<{ horario: Horario[]; score: number; m: MetricasHorario }> = [];
  // En una sala reservamos parte del cupo para otros patrones de descanso.
  const alternativas = new Map<string, (typeof optimos)[number]>();
  const cupo = opciones?.diversificar ? Math.floor(maxResultados / 3) : 0;
  const ocupado: Ocupado = {};
  const ruta: Horario[] = [];
  let considerados = 0;
  let podados = 0;
  let limite = false;
  let ultimoReporte = 0;

  const pushMejor = (): void => {
    const { score, metricas } = puntuarHorario(ruta, prefs);
    // Inserción estable. En los empates se conserva el orden de búsqueda.
    let desde = 0;
    let hasta = optimos.length;
    while (desde < hasta) {
      const medio = (desde + hasta) >>> 1;
      const otro = optimos[medio];
      const ventaja = metricas.coincidenciasEspecificas - otro.m.coincidenciasEspecificas ||
        score - otro.score || otro.m.minutosHuecos - metricas.minutosHuecos;
      if (ventaja > 0) hasta = medio;
      else desde = medio + 1;
    }
    let candidata: (typeof optimos)[number] | undefined;
    if (cupo && metricas.minutosHuecos >= 15) {
      for (const [dia, sesiones] of Object.entries(ocupado)) {
        if (sesiones.length < 2) continue;
        const lista = [...sesiones].sort((a, b) => a.inicio - b.inicio);
        for (let i = 1; i < lista.length; i++) {
          const inicio = lista[i - 1].fin, fin = lista[i].inicio;
          if (fin - inicio < 15) continue;
          const clave = [dia, inicio, fin].join("/");
          const previa = alternativas.get(clave);
          if (previa ? previa.score >= score : alternativas.size >= 600) continue;
          candidata ??= { horario: ruta.slice(), score, m: metricas };
          alternativas.set(clave, candidata);
        }
      }
    }
    if (desde < maxResultados) {
      optimos.splice(desde, 0, candidata ?? { horario: ruta.slice(), score, m: metricas });
      if (optimos.length > maxResultados) optimos.pop();
    }
    if (onProgreso) {
      const ahora = Date.now();
      if (ahora - ultimoReporte > 60) {
        ultimoReporte = ahora;
        onProgreso(optimos.length, considerados);
      }
    }
  };

  const paso = (idx: number): boolean => {
    if (Date.now() - t0 > maxMs) {
      limite = true;
      return false;
    }
    if (idx === ordenados.length) {
      considerados++;
      pushMejor();
      return true;
    }

    const curso = ordenados[idx];
    for (const opcion of candidatas[idx]) {
      if (opcionConflicta(opcion, ocupado)) {
        podados++;
        continue;
      }
      for (const s of opcion.sesiones) filasOcupado(ocupado, s.dia).push(s);
      ruta.push({ curso, opcion });
      const excede = rutaExcedeHorasDiarias(prefs.restricciones, ruta);
      if (excede) podados++;
      const continua = excede || paso(idx + 1);
      ruta.pop();
      // Retirar cada sesión incluso si la opción tiene varias el mismo día.
      for (const s of opcion.sesiones) filasOcupado(ocupado, s.dia).pop();
      if (!continua) return false;
    }
    return true;
  };

  const flexibilizado = false;
  const restriccionesRelajadas: string[] = [];

  if (!candidatas.some((lista) => lista.length === 0)) paso(0);

  if (cupo && optimos.length === maxResultados) {
    const extra = [...new Set(alternativas.values())].filter(o => !optimos.includes(o))
      .sort((a, b) => b.score - a.score).slice(0, cupo);
    optimos.splice(maxResultados - extra.length, extra.length, ...extra);
  }

  const horarios = optimos.map((o) => {
    const sesiones = o.horario.flatMap((h) => h.opcion.sesiones);
    const diasConClase = o.m.diasConClase;
    const advertencias = calcularAdvertencias(o.horario, prefs);
    return {
      cuadro: o.horario,
      score: o.score,
      totalMinutos: o.m.minutosClase,
      minutosHuecos: o.m.minutosHuecos,
      diasConClase,
      sesiones,
      totalCreditos: o.horario.reduce((a, h) => a + (h.curso.creditos ?? 0), 0),
      docentesRepetidos: o.m.docentesRepetidos,
      nombre: o.horario.map((h) => `${h.curso.nombre} (${h.opcion.seccion || h.opcion.nrc})`).join(", "),
      advertencias,
    };
  });

  return {
    horarios,
    considerados,
    podados,
    limite,
    tiempoMs: Date.now() - t0,
    flexibilizado,
    restriccionesRelajadas,
  };
}
