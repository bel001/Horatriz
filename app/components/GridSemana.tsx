"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Dia, Sesion } from "@/lib/model";
import { DIA_LABEL, TIPO_LABEL } from "@/lib/model";
import { DIA_INDEX } from "@/lib/parser";
import { fmtDuracion, fmtHora } from "@/lib/time";
import type { GrupoProf } from "@/lib/groups";
import { numeroDeGrupo } from "@/lib/groups";

import { CalendarDays, List } from "lucide-react";

/** Minimum width (px) each day column needs to display legibly on mobile/desktop */
const MIN_COL_WIDTH = 104;
/** Width reserved for the time labels column */
const TIME_COL_WIDTH = 54;

/** Hook that tracks a container's width via ResizeObserver */
function useContainerWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  const updateWidth = useCallback(() => {
    if (ref.current) setWidth(ref.current.clientWidth);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    updateWidth(); // initial read
    if (!ref.current) return;
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => updateWidth());
      ro.observe(ref.current);
      return () => ro.disconnect();
    }
    // Fallback for environments without ResizeObserver
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [updateWidth]);

  return [ref, width];
}

export interface ColorCurso {
  nombre: string;
  dot: string;
  celda: string;
}

export const PALETA_CURSOS: ColorCurso[] = [
  { nombre: "sky", dot: "bg-sky-500", celda: "bg-sky-100 text-sky-950 border-sky-400 dark:bg-sky-950 dark:text-sky-100 dark:border-sky-500" },
  { nombre: "emerald", dot: "bg-emerald-500", celda: "bg-emerald-100 text-emerald-950 border-emerald-400 dark:bg-emerald-950 dark:text-emerald-100 dark:border-emerald-500" },
  { nombre: "amber", dot: "bg-amber-500", celda: "bg-amber-100 text-amber-950 border-amber-400 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-500" },
  { nombre: "rose", dot: "bg-rose-500", celda: "bg-rose-100 text-rose-950 border-rose-400 dark:bg-rose-950 dark:text-rose-100 dark:border-rose-500" },
  { nombre: "violet", dot: "bg-violet-500", celda: "bg-violet-100 text-violet-950 border-violet-400 dark:bg-violet-950 dark:text-violet-100 dark:border-violet-500" },
  { nombre: "teal", dot: "bg-teal-500", celda: "bg-teal-100 text-teal-950 border-teal-400 dark:bg-teal-950 dark:text-teal-100 dark:border-teal-500" },
  { nombre: "fuchsia", dot: "bg-fuchsia-500", celda: "bg-fuchsia-100 text-fuchsia-950 border-fuchsia-400 dark:bg-fuchsia-950 dark:text-fuchsia-100 dark:border-fuchsia-500" },
  { nombre: "indigo", dot: "bg-indigo-500", celda: "bg-indigo-100 text-indigo-950 border-indigo-400 dark:bg-indigo-950 dark:text-indigo-100 dark:border-indigo-500" },
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function paletaDeCurso(
  codigo: string,
  colores?: Record<string, string>
): ColorCurso {
  const key = colores?.[codigo];
  return (
    PALETA_CURSOS.find((p) => p.nombre === key) ??
    PALETA_CURSOS[hash(codigo) % PALETA_CURSOS.length]
  );
}

export function colorDeCurso(codigo: string, colores?: Record<string, string>): string {
  return paletaDeCurso(codigo, colores).celda;
}

export function dotDeCurso(codigo: string, colores?: Record<string, string>): string {
  return paletaDeCurso(codigo, colores).dot;
}

interface HuecoInfo {
  inicio: number;
  fin: number;
  duracionMin: number;
}

export function GridSemana({
  sesiones,
  colores,
  gruposPorCurso,
  mostrarHuecos = true,
  ocultarLleno = false,
  modoExport = false,
}: {
  sesiones: Sesion[];
  colores?: Record<string, string>;
  gruposPorCurso?: Record<string, GrupoProf[]>;
  mostrarHuecos?: boolean;
  ocultarLleno?: boolean;
  modoExport?: boolean;
}) {
  const [verSemanaCompleta, setVerSemanaCompleta] = useState(true);
  const [formato12h, setFormato12h] = useState(false);

  useEffect(() => {
    if (modoExport) return;
    try {
      const vSemana = localStorage.getItem("horatriz_ver_semana_completa") || localStorage.getItem("upao_ver_semana_completa");
      if (vSemana !== null) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from localStorage after mount
        setVerSemanaCompleta(vSemana === "true");
      }
      const vFormato = localStorage.getItem("horatriz_formato_12h") || localStorage.getItem("upao_formato_12h");
      if (vFormato !== null) {
        setFormato12h(vFormato === "true");
      }
    } catch {}
  }, [modoExport]);

  const toggleVerSemanaCompleta = () => {
    setVerSemanaCompleta((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("horatriz_ver_semana_completa", String(next));
      } catch {}
      return next;
    });
  };

  const toggleFormato12h = () => {
    setFormato12h((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("horatriz_formato_12h", String(next));
      } catch {}
      return next;
    });
  };

  const diasUnicos = [...new Set(sesiones.map((s) => s.dia))].sort(
    (a, b) => DIA_INDEX[a] - DIA_INDEX[b]
  );

  const tieneDomingo = modoExport || sesiones.some((s) => s.dia === "DOM");

  const diasAMostrar: Dia[] = verSemanaCompleta
    ? (tieneDomingo
        ? ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"]
        : ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB"])
    : (diasUnicos.length > 0 ? diasUnicos : ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB"]);

  const [diaElegido, elegirDia] = useState<Dia | null>(null);
  const [agenda, verAgenda] = useState<boolean | null>(null);
  const [containerRef, ancho] = useContainerWidth();
  const vistaAgenda = !modoExport && (agenda ?? (ancho > 0 && ancho < 620));
  const diaActivo = diaElegido && diasAMostrar.includes(diaElegido) ? diaElegido : diasUnicos[0];
  if (!sesiones.length) return <p className="py-6 text-center text-sm text-muted">Sin clases seleccionadas.</p>;

  const horaInicioSnap = Math.floor(Math.min(...sesiones.map((s) => s.inicio)) / 60) * 60;
  const horaFinSnap = Math.ceil(Math.max(...sesiones.map((s) => s.fin)) / 60) * 60;
  const totalHoras = Math.max(1, (horaFinSnap - horaInicioSnap) / 60);
  const pxPorHora = modoExport ? 85 : 66;
  const altoDia = totalHoras * pxPorHora;
  const marcas = Array.from({ length: totalHoras }, (_, i) => horaInicioSnap + i * 60);

  // Calcular huecos por día
  const huecosPorDia = new Map<Dia, HuecoInfo[]>();
  if (mostrarHuecos) {
    for (const d of diasAMostrar) {
      const sesDia = sesiones
        .filter((s) => s.dia === d)
        .sort((a, b) => a.inicio - b.inicio);

      const listHuecos: HuecoInfo[] = [];
      for (let i = 0; i < sesDia.length - 1; i++) {
        const actualFin = sesDia[i].fin;
        const sigInicio = sesDia[i + 1].inicio;
        if (sigInicio > actualFin) {
          const duracionMin = sigInicio - actualFin;
          // Solo mostrar como hueco si la ventana libre supera los 10 minutos
          // (los recesos estándar de 5 min entre clases no son horas muertas)
          if (duracionMin > 10) {
            listHuecos.push({
              inicio: actualFin,
              fin: sigInicio,
              duracionMin,
            });
          }
        }
      }
      if (listHuecos.length > 0) {
        huecosPorDia.set(d, listHuecos);
      }
    }
  }


  const clasesDia = (d: Dia) => sesiones.filter((s) => s.dia === d).sort((a, b) => a.inicio - b.inicio);
  const rango = (s: Sesion) => fmtHora(s.inicio, formato12h) + " – " + fmtHora(s.fin, formato12h);
  const lugar = (s: Sesion) => s.esVirtual || !s.aula || s.aula === "NINGUNO" ? "Virtual" : s.aula;
  const sesionActiva = clasesDia(diaActivo);
  return (
    <div ref={containerRef} className="min-w-0 space-y-3">
      {!modoExport && (
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-muted">
          <div className="flex gap-1">
            <button type="button" className="rounded-lg bg-field px-2 py-2 hover:text-accent" onClick={toggleVerSemanaCompleta}
              aria-pressed={verSemanaCompleta} title="Alternar semana completa y días con clase">
              {verSemanaCompleta ? "Semana completa" : "Días con clase"}
            </button>
            <button type="button" className="rounded-lg bg-field px-2 py-2 hover:text-accent" onClick={toggleFormato12h}
              title="Cambiar formato de hora">{formato12h ? "12 h" : "24 h"}</button>
          </div>
          <button type="button" className="link-action min-h-9 gap-1 px-1.5 text-xs" onClick={() => verAgenda(!vistaAgenda)}>
            {vistaAgenda ? <><CalendarDays size={15} /> Calendario</> : <><List size={16} /> Agenda</>}
          </button>
        </div>
      )}
      {vistaAgenda ? (
        <div className="space-y-3">
          <div className="flex justify-between gap-1">
            {diasAMostrar.map((dia) => (
              <button key={dia} aria-pressed={diaActivo === dia} type="button" onClick={() => elegirDia(dia)}
                className="flex min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-lg bg-field text-xs font-bold text-muted hover:bg-soft aria-pressed:bg-indigo-600 aria-pressed:text-white">
                {DIA_LABEL[dia].slice(0, 3)}
                <span className={`size-1 rounded-full ${diasUnicos.includes(dia) ? "bg-current" : ""}`} />
              </button>
            ))}
          </div>
          {!sesionActiva.length && <p className="p-6 text-center text-sm text-muted">Día libre</p>}
          {sesionActiva.map((s, i) => {
            const hueco = i ? s.inicio - sesionActiva[i - 1].fin : 0;
            return (
              <div key={s.id}>
                {mostrarHuecos && hueco > 10 && <p className="mb-3 text-center text-xs text-muted">{fmtDuracion(hueco)} entre clases</p>}
                <div className={`space-y-1 rounded-xl border-l-4 p-3 text-xs ${colorDeCurso(s.codigo || s.curso, colores)}`}>
                  <p className="font-semibold tabular-nums">{rango(s)} · {lugar(s)}</p>
                  <h4 className="text-sm font-extrabold wrap-anywhere">{s.curso}</h4>
                  <p>{[TIPO_LABEL[s.tipo], s.seccion, s.nrc && "NRC " + s.nrc].filter(Boolean).join(" · ")}</p>
                  {s.docente && <p>{s.docente}</p>}
                  {!ocultarLleno && s.esLleno && <strong>Sin vacantes</strong>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          {!modoExport && ancho > 0 && ancho < MIN_COL_WIDTH * diasAMostrar.length + TIME_COL_WIDTH &&
            <p className="text-center text-xs text-muted">Desliza para ver los demás días →</p>}
          <div className="overflow-auto rounded-xl border border-line">
            <div className="grid bg-surface" style={{ gridTemplateColumns: `${formato12h ? 68 : TIME_COL_WIDTH}px repeat(${diasAMostrar.length}, minmax(${MIN_COL_WIDTH}px, 1fr))` }}>
              <div className="bg-field" />
              {diasAMostrar.map((d) => (
                <div key={d} className="border-l border-line bg-field px-1 py-3 text-center text-xs font-bold">{DIA_LABEL[d]}</div>
              ))}
              <div className="sticky left-0 z-10 bg-field">
                {marcas.map((h) => (
                  <div key={h} className="border-t border-line pt-1 text-center text-[11px] font-semibold text-muted tabular-nums" style={{ height: pxPorHora }}>
                    {fmtHora(h, formato12h)}
                  </div>
                ))}
              </div>
              {diasAMostrar.map((d) => (
                <div key={d} className="relative border-l border-line"
                  style={{ height: altoDia, background: `repeating-linear-gradient(to bottom, var(--line) 0px 1px, transparent 1px ${pxPorHora}px)` }}>
                  {huecosPorDia.get(d)?.map((h) => (
                    <div key={h.inicio} title={fmtDuracion(h.duracionMin) + " libres"}
                      className="absolute inset-x-1 grid place-items-center overflow-hidden rounded-md border border-dashed border-amber-300 bg-amber-50/80 text-[11px] font-bold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      style={{ top: (h.inicio - horaInicioSnap) / 60 * pxPorHora, height: h.duracionMin / 60 * pxPorHora }}>
                      {fmtDuracion(h.duracionMin)} libres
                    </div>
                  ))}
                  {clasesDia(d).map((s) => {
                    const grupos = gruposPorCurso?.[s.codigo || s.curso];
                    const grupo = s.tipo + (grupos ? numeroDeGrupo(grupos, s) : "");
                    const lleno = !ocultarLleno && s.esLleno;
                    const alto = (s.fin - s.inicio) / 60 * pxPorHora;
                    return (
                      <div key={s.id} title={[s.curso, rango(s), grupo, s.nrc, s.docente, lugar(s), lleno && "Sin vacantes"].filter(Boolean).join(" · ")}
                        className={`absolute inset-x-0.5 flex flex-col gap-0.5 overflow-hidden rounded-lg border-l-[3px] px-1.5 py-1 text-[11px] leading-tight ${colorDeCurso(s.codigo || s.curso, colores)} ${lleno ? "ring-2 ring-rose-500" : ""}`}
                        style={{ top: 1 + (s.inicio - horaInicioSnap) / 60 * pxPorHora, height: Math.max(1, alto - 2) }}>
                        {lleno && <strong className="bg-rose-600 text-center text-[10px] text-white">Sin vacantes</strong>}
                        <strong className={`shrink-0 text-xs font-extrabold wrap-anywhere ${alto > 86 ? "line-clamp-2" : "truncate"}`}>{s.curso || s.codigo}</strong>
                        <span className="shrink-0 font-semibold tabular-nums">{rango(s)}</span>
                        <span className="shrink-0 truncate">{grupo} · {lugar(s)}</span>
                        {s.nrc && <span className="shrink-0 truncate">NRC {s.nrc} {s.seccion}</span>}
                        {s.docente && <span className="truncate">{s.docente}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
