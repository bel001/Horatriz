"use client";

import { useEffect, useMemo, useState } from "react";
import type { Curso, Preferencias, ResultadoGeneracion } from "@/lib/model";

export function useGeneracion(
  activo: boolean, cursos: Curso[], seleccionados: Set<string>,
  creditos: Record<string, number>, prefs: Preferencias,
  docentes: Preferencias["docentesPorCurso"], fijados: Record<string, string>, diversificar = false
) {
  const consulta = useMemo(() => {
    if (!activo) return null;
    const elegidos = cursos.filter((c) => seleccionados.has(c.codigo))
      .map((c) => ({ ...c, creditos: creditos[c.codigo] ?? c.creditos }));
    if (!elegidos.length) return null;
    return {
      cursos: elegidos,
      prefs: { ...prefs, docentesPorCurso: Object.fromEntries(Object.entries(docentes).filter(([codigo]) => seleccionados.has(codigo))) },
      opciones: { maxResultados: 60, maxMs: 2000, fijados, diversificar },
    };
  }, [activo, cursos, seleccionados, creditos, prefs, docentes, fijados, diversificar]);

  const [respuesta, setRespuesta] = useState<{ consulta: NonNullable<typeof consulta>; resultado: ResultadoGeneracion | null } | null>(null);

  useEffect(() => {
    if (!consulta) return;
    let cancelado = false;
    let worker: Worker | undefined;
    let respaldoIniciado = false;
    async function respaldo() {
      if (!consulta || respaldoIniciado || cancelado) return;
      respaldoIniciado = true;
      worker?.terminate();
      try {
        const { generarHorarios } = await import("@/lib/generator");
        if (cancelado) return;
        const resultado = generarHorarios(consulta.cursos, consulta.prefs, consulta.opciones);
        setRespuesta({ consulta, resultado });
      } catch {
        if (!cancelado) setRespuesta({ consulta, resultado: null });
      }
    }

    const timer = window.setTimeout(() => {
      try {
        worker = new Worker(new URL("../generator.worker.ts", import.meta.url));
        worker.onmessage = ({ data }) => {
          if (cancelado || respaldoIniciado) return;
          worker?.terminate();
          if (data.type === "SUCCESS") setRespuesta({ consulta, resultado: data.resultado });
          else void respaldo();
        };
        worker.onerror = (e) => { e.preventDefault(); void respaldo(); };
        worker.onmessageerror = respaldo;
        worker.postMessage(consulta);
      } catch {
        void respaldo();
      }
    }, 150);

    return () => {
      cancelado = true;
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [consulta]);

  // Nunca guardar ni exportar una opción de la selección anterior.
  const vigente = respuesta?.consulta === consulta;
  return {
    resultado: vigente ? respuesta.resultado : null,
    calculando: !!consulta && !vigente,
    fallo: vigente && !respuesta.resultado,
  };
}
