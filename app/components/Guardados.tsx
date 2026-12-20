"use client";

import { useState } from "react";
import { ArrowLeft, Bookmark, Trash2 } from "lucide-react";
import type { BorradorGuardado } from "@/lib/hooks/useEstadoHorarios";
import { Modal } from "./Modal";
import { GridSemana } from "./GridSemana";
import { Exportar } from "./Exportar";
import { LimpiarDatos } from "./LimpiarDatos";
import { gruposDeCurso } from "@/lib/groups";

export function Guardados({ borradores, colores, onEliminar, onCerrar }: {
  borradores: BorradorGuardado[];
  colores: Record<string, string>;
  onEliminar: (id: string) => void;
  onCerrar: () => void;
}) {
  const [activo, ver] = useState<BorradorGuardado | null>(null);
  return (
    <Modal titulo={activo?.nombre ?? "Mis horarios"} ancho={activo ? "max-w-6xl" : "max-w-xl"} onCerrar={onCerrar}>
      {activo ? <>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button type="button" className="link-action mr-auto" onClick={() => ver(null)}><ArrowLeft size={16} /> Mis horarios</button>
          <Exportar horario={activo.horario} colores={colores} />
        </div>
        <GridSemana sesiones={activo.horario.sesiones} colores={colores}
          gruposPorCurso={Object.fromEntries(activo.horario.cuadro.map(({ curso }) => [curso.codigo, gruposDeCurso(curso)]))} />
      </> : <>
        {borradores.length === 0 ? (
          <div className="mx-auto max-w-sm space-y-3 py-8 text-center">
            <Bookmark size={36} className="mx-auto text-accent" />
            <h3 className="font-bold">Aún no tienes horarios guardados</h3>
            <p className="text-sm leading-relaxed text-muted">Cuando elijas una opción en Horarios, pulsa Guardar para tenerla a mano en este navegador.</p>
          </div>
        ) : borradores.map((b) => (
          <div key={b.id} className="mb-3 flex items-center rounded-xl border border-line p-2 hover:bg-soft">
            <button type="button" className="flex-1 p-2 text-left wrap-anywhere" onClick={() => ver(b)}>
              <strong>{b.nombre}</strong>
              <span className="mt-1 block text-xs text-muted">{b.fecha} · {b.horario.score} puntos · {b.horario.cuadro.length} cursos</span>
            </button>
            <button type="button" className="icon-action hover:text-rose-600" aria-label={"Eliminar " + b.nombre}
              onClick={() => { if (window.confirm("¿Eliminar el horario " + b.nombre + "?")) onEliminar(b.id); }}>
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        <div className="mt-4 border-t border-line pt-3"><LimpiarDatos /></div>
      </>}
    </Modal>
  );
}
