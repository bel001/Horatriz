import { describe, expect, it } from "vitest";
import { encuentrosDe, optimizarTodo } from "@/lib/juntos/ia";
import { inicial, type Clase, type Disponible, type Franja } from "@/lib/juntos/modelo";
import type { Dia } from "@/lib/model";

const ia = { ...inicial, objetivo: "ia" as const };
const f = (inicio: number, fin: number, dia: Dia = "MAR"): Franja => ({ dia, inicio, fin });
const op = (puntos: number, libres: Franja[], extra: Partial<Disponible> = {}): Disponible => ({ puntos, libres, ...extra });
const clase = (codigo: string, nrc: string): Clase => ({ ...f(480, 600), curso: codigo, codigo, nrc, seccion: "A" });

describe("Hazlo con IA", () => {
  it("elige a la vez la opción que comparte almuerzo y entrada, aunque no sea la favorita", () => {
    const a = [
      op(90, [f(600, 660)], { jornadas: [f(420, 900)] }),
      op(82, [f(720, 840)], { jornadas: [f(480, 960)] }),
    ];
    const b = [op(85, [f(720, 840)], { jornadas: [f(485, 960)] })];
    const [plan] = optimizarTodo([a, b], ia);
    expect(plan.indices).toEqual([1, 0]);
    expect(plan.minutos).toBe(120);
    expect(plan.coordinacion).toContainEqual({ tipo: "entrada", dia: "MAR", hora: 480, personas: [0, 1] });
    expect(plan.coordinacion).toContainEqual({ tipo: "salida", dia: "MAR", hora: 960, personas: [0, 1] });
  });

  it("no hunde las preferencias de alguien por un hueco corto en común", () => {
    const a = [op(90, []), op(20, [f(600, 630)])];
    const b = [op(80, [f(600, 630)])];
    const planes = optimizarTodo([a, b], ia);
    expect(planes[0].indices).toEqual([0, 0]);
    expect(planes[1].indices).toEqual([1, 0]);
  });

  it("prefiere la misma sección cuando comparten curso", () => {
    const a = [op(80, [], { clases: [clase("MATE-201", "1")] }), op(80, [], { clases: [clase("MATE-201", "2")] })];
    const b = [op(80, [], { clases: [clase("MATE-201", "2")] })];
    const [plan] = optimizarTodo([a, b], ia);
    expect(plan.indices).toEqual([1, 0]);
    expect(plan.coordinacion).toEqual([{ tipo: "clase", clave: "MATE-201 · NRC 2", personas: [0, 1] }]);
  });

  it("cuenta encuentros con el mínimo de personas, el margen de traslado y la duración", () => {
    const tres = [op(80, [f(600, 720)]), op(80, [f(600, 660)]), op(80, [f(630, 720)])];
    expect(encuentrosDe(tres, inicial).map(e => [e.inicio, e.fin])).toEqual([[630, 660]]);
    expect(encuentrosDe(tres, { ...inicial, minutos: 45 })).toEqual([]);
    expect(encuentrosDe(tres, { ...inicial, minimo: 2 }).map(e => [e.inicio, e.fin, e.personas.length]))
      .toEqual([[600, 630, 2], [630, 660, 3], [660, 720, 2]]);
    expect(encuentrosDe([op(80, [f(600, 660)]), op(80, [f(600, 660)])], { ...inicial, margen: 20 })).toEqual([]);
  });

  it("coordina 8 personas con 60 opciones cada una de forma rápida y determinista", () => {
    const grupo = Array.from({ length: 8 }, (_, p) => Array.from({ length: 60 }, (_, i) =>
      op(50 + ((i * 7 + p) % 50), [f(600 + ((i + p) % 90), 720 + (i % 30)), f(780, 840 + i, "JUE")],
        { jornadas: [f(420 + (i % 5) * 30, 900)], clases: [clase("GEN-100", String(i % 4))] })));
    const t = Date.now();
    const planes = optimizarTodo(grupo, ia);
    expect(Date.now() - t).toBeLessThan(4000);
    expect(planes.length).toBeGreaterThan(0);
    expect(planes[0].indices).toHaveLength(8);
    expect(optimizarTodo(grupo, ia)).toEqual(planes);
  });
});
