import { describe, expect, it } from "vitest";
import { limpiarTextoOcr } from "@/lib/ocr";
import { combinarFilas, filaASesion, parseTexto } from "@/lib/parser";
import { agruparEnCursos } from "@/lib/groups";
import { generarHorarios } from "@/lib/generator";
import { DEFAULT_PREFERENCIAS } from "@/lib/model";
import { asignarColores } from "@/lib/colores";

describe("Importación y revisión", () => {
  it("conserva las clases de una captura en filas distintas", () => {
    const foto = limpiarTextoOcr("MAT100  100001 LUN 08:00–09:00  \r\n MAT100 100002 MAR 09:00–10:00");
    expect(parseTexto(foto).filas.map((f) => f.dia)).toEqual(["LUN", "MAR"]);
  });

  it("admite cabeceras con tildes y celdas vacías en medio de una tabla", () => {
    const tabla = "CÓDIGO\tNRC\tAULA\tDÍA\tHORA\tDOCENTE\nMAT100\t100001\t\tSÁBADO\t11:00-12:30\tANA";
    expect(parseTexto(tabla).filas[0]).toMatchObject({
      codigo: "MAT100", dia: "SAB", aula: "", inicio: 660, fin: 750, docente: "ANA",
    });
  });

  it("mantiene cada clase una vez y con su propio identificador al añadir páginas", () => {
    const a = parseTexto("MAT100 100001 LUN 08:00-09:00").filas;
    const b = parseTexto("MAT100 100002 MAR 09:00-10:00").filas;
    const filas = combinarFilas(a, [...a, ...b, ...b]);
    expect(filas).toHaveLength(2);
    expect(new Set(filas.map((f) => f.id)).size).toBe(2);
  });

  it("permite corregir horarios inválidos sin generar duraciones negativas", () => {
    for (const rango of ["26:00-27:20", "10:00-09:00", "10:00-10:00"]) {
      const fila = parseTexto("MAT100 100001 LUN " + rango).filas[0];
      expect(filaASesion(fila)).toBeNull();
    }
  });
});

describe("Horarios", () => {
  const tabla = `CODIGO  NRC  TIPO  ID LIGA  DIA  HORA
A101  101001  T  1001  LUN  08:00-09:00
A101  101001  T  1001  MAR  08:00-09:00
A101  101002  P  1001  LUN  09:00-10:00
A101  101003  T  1002  MAR  10:00-11:00
A101  101004  P  1002  MAR  11:00-12:00
A101  101005  L  1002  MAR  12:00-13:00
B101  102001  T  2001  LUN  08:00-09:00
B101  102002  T  2002  MAR  08:00-09:00`;
  const { cursos } = agruparEnCursos(parseTexto(tabla).filas.map((fila) => filaASesion(fila)!));

  it("conserva todas las reuniones de un NRC obligatorio junto a su práctica", () => {
    expect(cursos[0].opciones).toHaveLength(2);
    expect(cursos[0].opciones[0].sesiones).toHaveLength(3);
  });

  it("libera todos los bloques del mismo día al retroceder en la búsqueda", () => {
    const res = generarHorarios(cursos, DEFAULT_PREFERENCIAS);
    expect(res.horarios).toHaveLength(2);
    expect(res.horarios.map((h) => h.cuadro[1].opcion.nrc).sort()).toEqual(["102001", "102002"]);
    const limitado = generarHorarios(cursos, DEFAULT_PREFERENCIAS, { maxResultados: 1 });
    expect(limitado.horarios).toEqual(res.horarios.slice(0, 1));
  });

  it("mantiene el color ya guardado y asigna uno diferente al añadir otro curso", () => {
    const colores = asignarColores(cursos, { A101: "indigo" });
    expect(colores.A101).toBe("indigo");
    expect(colores.B101).not.toBe("indigo");
  });
});
