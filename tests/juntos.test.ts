import { describe, expect, it } from "vitest";
import { combinar } from "@/lib/juntos/compatibilidad";
import { disponibilidad, inicial, type Disponible, type Franja } from "@/lib/juntos/modelo";
import { DEFAULT_PREFERENCIAS, type Dia, type Sesion } from "@/lib/model";
import { generarHorarios } from "@/lib/generator";
import { agruparEnCursos } from "@/lib/groups";

const hueco = (inicio: number, fin: number, dia: Dia = "MAR"): Franja => ({ dia, inicio, fin });
const opcion = (...libres: Franja[]): Disponible => ({ libres, puntos: 80 });
const clase = (codigo: string, inicio: number, fin: number, esVirtual = false): Sesion => ({
  id: codigo, codigo, curso: codigo, nrc: "100" + codigo, tipo: "T", seccion: "A", liga: "1", idLiga: "1",
  docente: "Docente de prueba", aula: "Aula A", dia: "MAR", inicio, fin, esVirtual,
});

describe("Horatriz Juntos", () => {
  it("descuenta actividades privadas y clases virtuales entre las presenciales sin divulgar los nombres", () => {
    const { cursos } = agruparEnCursos([clase("A", 480, 540), clase("B", 600, 660, true), clase("C", 840, 900),
      { ...clase("D", 480, 540), dia: "JUE" }]);
    const h = generarHorarios(cursos, DEFAULT_PREFERENCIAS).horarios[0];
    const d = disponibilidad(h, [{ ...hueco(700, 720), id: "1", titulo: "Privado" }], "libres", false);
    expect(d).toEqual({ libres: [hueco(540, 600), hueco(660, 700), hueco(720, 840)], puntos: h.score });
    const conCursos = disponibilidad(h, [], "cursos", true);
    expect(conCursos.jornadas).toEqual([hueco(480, 900), hueco(480, 540, "JUE")]);
    expect(conCursos.clases?.[0]).not.toHaveProperty("docente");
    expect(disponibilidad(h, [], "completo", false).clases?.[0].aula).toBe("Aula A");
  });

  it("encuentra una alternativa de cada estudiante y nunca mezcla dos horarios de la misma persona", () => {
    const a = [opcion(), opcion(hueco(630, 743)), opcion(hueco(760, 800))];
    const b = [opcion(hueco(620, 820))];
    const c = [opcion(hueco(482, 550)), opcion(hueco(645, 820))];
    const planes = combinar([a, b, c], inicial);
    expect(planes[0].indices).toEqual([1, 0, 1]);
    expect(planes[0].minutos).toBe(98);
    expect(planes[1].minutos).toBe(40);
    expect(combinar([[a[0]], b, c], inicial)).toEqual([]);
  });

  it("respeta el día, el almuerzo, el margen por lado y los minutos mínimos exactos", () => {
    const grupo = [[opcion(hueco(600, 971))], [opcion(hueco(581, 805))]];
    expect(combinar(grupo, { ...inicial, objetivo: "almuerzo", margen: 10 })[0].minutos).toBe(75);
    expect(combinar(grupo, { ...inicial, dia: "JUE" })).toEqual([]);
    expect(combinar(grupo, { ...inicial, objetivo: "personalizado", desde: 776, hasta: 900 })).toEqual([]);
    expect(combinar(grupo, { ...inicial, objetivo: "personalizado", desde: 775, hasta: 900 })[0].minutos).toBe(30);
  });

  it("no suma minutos duplicados ni une asistentes distintos para alcanzar el mínimo", () => {
    const grupo = [[opcion(hueco(600, 780))], [opcion(hueco(600, 720))], [opcion(hueco(670, 780))]];
    expect(combinar(grupo, inicial)[0].minutos).toBe(50);
    const plan = combinar(grupo, { ...inicial, minimo: 2 })[0];
    expect(plan.minutos).toBe(180);
    expect(plan.encuentros.some(f => f.personas.length === 3)).toBe(true);
    expect(combinar(grupo, { ...inicial, minimo: 2, minutos: 180 })).toHaveLength(0);
  });

  it("busca coincidencias de transporte y NRC solo cuando se comparten los datos pertinentes", () => {
    const a = { ...opcion(), jornadas: [hueco(600, 750)], clases: [clase("A", 600, 750)] };
    const b = { ...a, jornadas: [hueco(590, 750)] };
    expect(combinar([[a], [b]], { ...inicial, objetivo: "salida" })[0].encuentros[0].inicio).toBe(750);
    expect(combinar([[a], [b]], { ...inicial, objetivo: "entrada" })).toHaveLength(0);
    expect(combinar([[a], [opcion()]], { ...inicial, objetivo: "clase" })).toHaveLength(0);
    expect(combinar([[a], [b]], { ...inicial, objetivo: "clase" })[0].encuentros[0].clave).toContain("NRC");
    expect(combinar([[a], [{ ...b, clases: [clase("C", 600, 750)] }]], { ...inicial, objetivo: "clase" })).toEqual([]);
  });

  it("conserva una opción con descanso aunque el generador individual prefiera clases seguidas", () => {
    const { cursos } = agruparEnCursos([clase("A", 480, 540), ...[540, 550, 555, 630].map((n, i) =>
      ({ ...clase("B", n, n + 60), nrc: "200" + i, idLiga: String(i + 1), seccion: String(i + 1) }))]);
    const normal = generarHorarios(cursos, DEFAULT_PREFERENCIAS, { maxResultados: 3 });
    const grupo = generarHorarios(cursos, DEFAULT_PREFERENCIAS, { maxResultados: 3, diversificar: true });
    expect(normal.horarios.some(h => h.minutosHuecos >= 90)).toBe(false);
    expect(grupo.horarios.some(h => h.minutosHuecos >= 90)).toBe(true);
    expect(grupo.horarios[0]).toEqual(normal.horarios[0]);
  });

  it("resuelve 8 participantes con 60 alternativas manteniendo resultados deterministas", () => {
    const grupo = Array.from({ length: 8 }, (_, p) => Array.from({ length: 60 }, (_, i) =>
      opcion(hueco(600 + i + p, 720 + i), hueco(810 - i, 910 + i, "JUE"))));
    const planes = combinar(grupo, inicial);
    expect(planes[0].indices).toHaveLength(8);
    expect(planes.length).toBeLessThanOrEqual(3);
    expect(combinar(grupo, inicial)).toEqual(planes);
  });
});
