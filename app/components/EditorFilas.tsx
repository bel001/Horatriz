"use client";

import { useMemo, useState } from "react";
import { ChevronDown, CircleCheck, CircleAlert } from "lucide-react";
import type { Dia, FilaParseada, Tipo } from "@/lib/model";
import { DIAS, DIA_LABEL, TIPO_LABEL } from "@/lib/model";
import { filaValida } from "@/lib/parser";
import { fmtHora, toMinutes } from "@/lib/time";
import { Badge, Checkbox, inputCls } from "./ui";

const clave = (f: FilaParseada) => f.codigo || f.curso || "Sin curso";
const pendiente = (f: FilaParseada) => !f.ignorada && !filaValida(f);

export function EditorFilas({ filas, onChange }: {
  filas: FilaParseada[];
  onChange: (f: FilaParseada[]) => void;
}) {
  const [filtro, filtrar] = useState<"todas" | "problemas" | "ignoradas">("todas");
  const [abiertos, abrir] = useState(() => new Set(filas.filter(pendiente).map(clave)));
  const grupos = useMemo(() => {
    const mapa = new Map<string, FilaParseada[]>();
    for (const f of filas) {
      if (filtro === "ignoradas" && !f.ignorada) continue;
      if (filtro === "problemas" && !pendiente(f)) continue;
      const k = clave(f);
      const arr = mapa.get(k) ?? [];
      arr.push(f);
      mapa.set(k, arr);
    }
    return [...mapa.entries()].sort(([, a], [, b]) => Number(b.some(pendiente)) - Number(a.some(pendiente)));
  }, [filas, filtro]);
  const expandidos = grupos.every(([k]) => abiertos.has(k));

  return (
    <div className="space-y-3">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="segmented max-w-full flex-wrap" role="group" aria-label="Filtrar clases">
          {([
            ["todas", "Todas", filas.length],
            ["problemas", "Por revisar", filas.filter(pendiente).length],
            ["ignoradas", "Ignoradas", filas.filter((f) => f.ignorada).length],
          ] as const).map(([id, titulo, n]) => (
            <button key={id} type="button" className="px-2 whitespace-nowrap sm:px-4" aria-pressed={filtro === id} onClick={() => filtrar(id)}>{titulo} ({n})</button>
          ))}
        </div>
        {grupos.length > 0 && <button type="button" className="link-action" onClick={() => abrir(expandidos ? new Set() : new Set(grupos.map(([k]) => k)))}>
          {expandidos ? "Contraer todo" : "Expandir todo"}
        </button>}
      </div>
      {!grupos.length && <div className="p-6 text-center text-sm text-muted">
        <p>No hay clases en este filtro.</p>
        <button type="button" className="link-action" onClick={() => filtrar("todas")}>Ver todas</button>
      </div>}
      {grupos.map(([k, lista]) => {
        const visible = abiertos.has(k);
        const nombre = lista.find((f) => f.curso)?.curso || k;
        const problemas = lista.filter(pendiente).length;
        const ignoradas = lista.filter((f) => f.ignorada).length;
        return (
          <section key={k} className="overflow-hidden rounded-xl border border-line">
            <button type="button" aria-expanded={visible}
              onClick={() => {
                const copia = new Set(abiertos);
                if (visible) copia.delete(k);
                else copia.add(k);
                abrir(copia);
              }}
              className="flex w-full items-center gap-3 p-3 text-left hover:bg-field sm:p-4">
              {problemas ? <CircleAlert className="shrink-0 text-amber-600" size={20} /> : <CircleCheck className="shrink-0 text-emerald-600" size={20} />}
              <span className="min-w-0 flex-1 text-sm font-bold wrap-anywhere sm:text-base">
                {nombre}
                {nombre !== k && <span className="text-xs font-medium text-muted max-sm:block sm:ml-3">{k}</span>}
              </span>
              <span className="flex flex-wrap justify-end gap-1 max-sm:max-w-24">
                {!!problemas && <Badge color="amber">{problemas} por revisar</Badge>}
                {!!ignoradas && <Badge>{ignoradas} ign.</Badge>}
                <span className="px-1 text-xs font-semibold text-muted">{lista.length} {lista.length === 1 ? "clase" : "clases"}</span>
              </span>
              <ChevronDown size={18} className={visible ? "rotate-180" : ""} />
            </button>
            {visible && lista.map((f) => (
              <Clase key={f.id} fila={f} editar={(patch) => onChange(filas.map((original) => original.id === f.id ? { ...f, ...patch } : original))} />
            ))}
          </section>
        );
      })}
    </div>
  );
}

function Clase({ fila: f, editar }: { fila: FilaParseada; editar: (patch: Partial<FilaParseada>) => void }) {
  const campos = [
    ["nrc", "NRC"], ["seccion", "Sección"], ["liga", "Liga"], ["idLiga", "ID de liga"], ["aula", "Aula"], ["docente", "Docente"],
  ] as const;
  return (
    <div className={`border-t border-line p-3 text-xs font-semibold text-muted sm:p-4 ${pendiente(f) ? "bg-amber-50 dark:bg-amber-950/20" : "bg-field"}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span>{[f.nrc && "NRC " + f.nrc, f.docente, f.esVirtual ? "Virtual" : f.aula].filter(Boolean).join(" · ") || "Sin datos de sección"}</span>
        <Checkbox label="Ignorar clase" checked={f.ignorada} onChange={(ignorada) => editar({ ignorada })} />
      </div>
      <fieldset disabled={f.ignorada} className="grid min-w-0 grid-cols-2 gap-3 disabled:opacity-50 sm:grid-cols-4">
        <label>Tipo
          <select className={inputCls()} value={f.tipo} onChange={(e) => editar({ tipo: e.target.value as Tipo | "" })}>
            <option value="">Sin indicar</option>
            {Object.entries(TIPO_LABEL).map(([tipo, nombre]) => <option key={tipo} value={tipo}>{nombre}</option>)}
          </select>
        </label>
        <label>Día
          <select className={inputCls()} value={f.dia} onChange={(e) => editar({ dia: e.target.value as Dia | "" })}>
            <option value="">Elegir día</option>
            {DIAS.map((dia) => <option key={dia} value={dia}>{DIA_LABEL[dia]}</option>)}
          </select>
        </label>
        {(["inicio", "fin"] as const).map((k) => (
          <label key={k}>{k === "inicio" ? "Inicio" : "Fin"}
            <input type="time" className={inputCls()} value={f[k] === null ? "" : fmtHora(f[k])}
              onChange={(e) => editar({ [k]: e.target.value ? toMinutes(e.target.value) : null })} />
          </label>
        ))}
        <details className="col-span-full">
          <summary className="py-1 text-accent">Editar sección, liga, aula o docente</summary>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {campos.map(([k, nombre]) => (
              <label key={k}>{nombre}
                <input className={inputCls()} value={f[k]} onChange={(e) => {
                  const valor = e.target.value;
                  editar(k === "aula" ? { aula: valor, esVirtual: !valor || /NINGUNO|NO PRESENCIAL|VIRTUAL|EN L[IÍ]NEA/i.test(valor) } : { [k]: valor });
                }} />
              </label>
            ))}
          </div>
        </details>
      </fieldset>
    </div>
  );
}
