import type { Curso } from "./model";

const COLORES = ["indigo", "teal", "amber", "rose", "sky", "violet", "emerald", "fuchsia"];

export function asignarColores(cursos: Curso[], anteriores: Record<string, string>) {
  const colores = { ...anteriores };
  const usados = new Set(cursos.map((c) => colores[c.codigo]));
  for (const [i, curso] of cursos.entries()) {
    if (colores[curso.codigo]) continue;
    const color = COLORES.find((nombre) => !usados.has(nombre)) ?? COLORES[i % COLORES.length];
    colores[curso.codigo] = color;
    usados.add(color);
  }
  return colores;
}
