"use client";

import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import type { FilaParseada } from "@/lib/model";
import { filaValida } from "@/lib/parser";
import { Btn, Card, Paso } from "../ui";
import { EditorFilas } from "../EditorFilas";

export function PasoRevisar({
  filas, setFilas, advertencias, onVolver, onAgregarMas, onContinuar,
}: {
  filas: FilaParseada[];
  setFilas: (f: FilaParseada[]) => void;
  advertencias: string[];
  onVolver: () => void;
  onAgregarMas: () => void;
  onContinuar: () => void;
}) {
  const validas = filas.filter((f) => !f.ignorada && filaValida(f));
  const cursos = new Set(validas.map((f) => f.codigo || f.curso)).size;
  const problemas = filas.filter((f) => !f.ignorada && !filaValida(f)).length;

  return (
    <div className="mx-auto max-w-[1064px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Paso titulo="Revisa tus cursos" descripcion="Abre cada curso para corregir sus clases o descartar las que no necesitas." />
        <Btn variant="secondary" onClick={onAgregarMas}><Plus size={17} /> Añadir cursos</Btn>
      </div>
      {problemas > 0 && (
        <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          <strong>{problemas === 1 ? "Una clase necesita" : problemas + " clases necesitan"} revisión.</strong> Comprueba el día y que la hora de fin sea posterior al inicio. Solo se incluirán las clases válidas.
          {advertencias.length > 0 && <details className="mt-1"><summary>Detalles de la importación</summary>{advertencias.map((a, i) => <p key={i}>{a}</p>)}</details>}
        </div>
      )}
      <Card className="sm:p-6">
        <EditorFilas filas={filas} onChange={setFilas} />
      </Card>
      <div className="panel sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 p-3 shadow-lg sm:p-4">
        <Btn variant="ghost" className="px-2 sm:px-4" onClick={onVolver}><ArrowLeft size={17} /> Volver</Btn>
        <p aria-live="polite" className="text-sm font-semibold text-muted max-sm:order-first max-sm:w-full max-sm:text-center">
          {cursos} {cursos === 1 ? "curso" : "cursos"} · {validas.length} {validas.length === 1 ? "clase válida" : "clases válidas"}
        </p>
        <Btn disabled={!cursos} onClick={onContinuar}>Ver horarios <ArrowRight size={18} /></Btn>
      </div>
    </div>
  );
}
