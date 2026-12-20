"use client";

import { useMemo, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft, Bookmark, CalendarDays, ChartColumn, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, Columns2, Expand, LoaderCircle, Minimize, Plus, Search, Share2, SlidersHorizontal, Trash2,
} from "lucide-react";
import type { Curso, HorarioResult, Preferencias, ResultadoGeneracion, Tipo } from "@/lib/model";
import { DEFAULT_PREFERENCIAS, TIPO_LABEL } from "@/lib/model";
import { fmtDuracion, fmtHora } from "@/lib/time";
import { gruposDeCurso, todosProfesDelTipo } from "@/lib/groups";
import { Btn, Card, Paso, inputCls } from "../ui";
import { Modal } from "../Modal";
import { PreferenciasPanel } from "../PreferenciasPanel";
import { GridSemana, dotDeCurso } from "../GridSemana";
import { Exportar } from "../Exportar";

const ComparadorHorarios = dynamic(() => import("../ComparadorHorarios").then((m) => m.ComparadorHorarios));
const SuperVisualView = dynamic(() => import("../SuperVisualView").then((m) => m.SuperVisualView), {
  loading: () => <p role="status" className="p-6 text-center">Preparando el resumen…</p>,
});

const TURNOS = [
  ["Todos", 480, 0], ["Mañana", 360, 840], ["Tarde", 780, 1080], ["Noche", 1080, 1350],
] as const;

export function PasoCursosResultados({
  cursos,
  seleccionados,
  setSeleccionados,
  creditos,
  setCreditos,
  docPref,
  setDocPref,
  fijados,
  setFijados,
  colores,
  prefs,
  setPrefs,
  onEliminarCurso,
  sinLiga,
  compartido,
  onCompartir,
  resultado,
  calculando, fallo, onAbrirGuardados,
  onGuardarBorrador,
  onVolver,
  onAgregarMas,
}: {
  cursos: Curso[];
  seleccionados: Set<string>;
  setSeleccionados: React.Dispatch<React.SetStateAction<Set<string>>>;
  creditos: Record<string, number>;
  setCreditos: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  docPref: Record<string, Partial<Record<Tipo, string>>>;
  setDocPref: React.Dispatch<React.SetStateAction<Record<string, Partial<Record<Tipo, string>>>>>;
  fijados: Record<string, string>;
  setFijados: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  colores: Record<string, string>;
  prefs: Preferencias;
  setPrefs: (p: Preferencias) => void;
  onEliminarCurso: (codigo: string) => void;
  sinLiga: number;
  compartido: boolean;
  onCompartir: () => void;
  resultado: ResultadoGeneracion | null;
  calculando: boolean;
  fallo: boolean;
  onAbrirGuardados: () => void;
  onGuardarBorrador: (nombre: string, horario: HorarioResult) => boolean;
  onVolver: () => void;
  onAgregarMas?: () => void;
}) {

  const [seleccion, elegir] = useState({ resultado, indice: 0 });
  const [preferencias, verPreferencias] = useState(false);
  const [configurar, verConfig] = useState(false);
  const [ampliado, ampliar] = useState(false);
  const [modal, abrir] = useState<"guardar" | "comparar" | null>(null);
  const [nombre, nombrar] = useState("");
  const [error, setError] = useState("");
  const [busqueda, buscar] = useState("");
  const [vista, setVista] = useState<"grid" | "super">("grid");
  const [expandido, expandir] = useState<string | null>(null);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- recuperar la vista elegida en este navegador
      if (localStorage.getItem("horatriz_vista_preferida") === "super") setVista("super");
    } catch {}
  }, []);

  function cambiarVista(v: "grid" | "super") {
    setVista(v);
    try { localStorage.setItem("horatriz_vista_preferida", v); } catch {}
  }

  const grupos = useMemo(() => Object.fromEntries(cursos.map((c) => [c.codigo, gruposDeCurso(c)])), [cursos]);
  const visibles = useMemo(() => {
    const normalizar = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const q = normalizar(busqueda);
    return cursos.filter((c) => normalizar(c.nombre + " " + c.codigo).includes(q));
  }, [busqueda, cursos]);

  const horarios = resultado?.horarios ?? [];
  const indice = seleccion.resultado === resultado ? seleccion.indice : 0;
  const actual = horarios[indice];
  const todos = seleccionados.size === cursos.length;
  const totalCreditos = cursos.reduce((suma, c) => suma + (seleccionados.has(c.codigo) ? creditos[c.codigo] ?? c.creditos ?? 0 : 0), 0);
  const opciones = prefs.restricciones;

  function guardar() {
    if (!onGuardarBorrador(nombre, actual)) {
      setError("El navegador no pudo guardar el horario. Libera espacio o descarga la imagen.");
      return;
    }
    nombrar("");
    abrir(null);
    onAbrirGuardados();
  }

  function verHorarios() {
    verConfig(false);
    if (window.innerWidth < 1024) window.scrollTo({ top: 0 });
  }

  function ajustar() {
    ampliar(false);
    verConfig(true);
    verPreferencias(false);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Paso titulo="Elige tu horario" descripcion={`${seleccionados.size} de ${cursos.length} cursos seleccionados${totalCreditos ? " · " + totalCreditos + " créditos" : ""}`} />
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>button]:flex-1 max-sm:[&>button]:gap-1 max-sm:[&>button]:px-1 max-sm:[&>button]:text-xs">
          <Btn variant="ghost" onClick={onVolver} className="px-2"><ArrowLeft size={16} /> Volver</Btn>
          <Btn variant="secondary" onClick={onCompartir} title="Copiar enlace con tus cursos y preferencias"><Share2 size={16} /> {compartido ? "Copiado" : "Compartir"}</Btn>
          <Btn variant="secondary" onClick={() => abrir("comparar")} disabled={horarios.length < 2}>
            <Columns2 size={16} /> Comparar
          </Btn>
        </div>
      </div>

      <div className="segmented sticky top-2 z-30 border border-line shadow-xs lg:hidden">
        <button type="button" aria-pressed={!configurar} onClick={verHorarios}><CalendarDays size={16} /> Horarios {resultado && `(${horarios.length})`}</button>
        <button type="button" aria-pressed={configurar} onClick={ajustar}><SlidersHorizontal size={16} /> Ajustes</button>
      </div>

      <div className={`grid items-start gap-5 ${!ampliado ? "lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[352px_minmax(0,1fr)]" : ""}`}>
        <aside className={`panel space-y-4 p-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto ${configurar ? "" : "hidden"} ${ampliado ? "lg:hidden" : "lg:block"}`}>
          <div className="segmented">
            <button type="button" aria-pressed={!preferencias} onClick={() => verPreferencias(false)}>Cursos ({cursos.length})</button>
            <button type="button" aria-pressed={preferencias} onClick={() => verPreferencias(true)}>Preferencias</button>
          </div>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-xs font-bold text-muted">Turno preferido</legend>
            <div className="flex gap-1">
              {TURNOS.map(([turno, inicio, fin]) => {
                const activo = opciones.horaMax === fin && (!fin || prefs.horaMinimaClase === inicio);
                return (
                  <button key={turno} type="button" aria-pressed={activo}
                    className="min-h-9 flex-1 rounded-lg border border-line px-1 text-xs font-bold text-muted hover:bg-soft aria-pressed:border-accent aria-pressed:bg-soft aria-pressed:text-accent"
                    onClick={() => setPrefs({
                      ...prefs, pesoMadrugada: fin ? 1 : 0, horaMinimaClase: inicio,
                      restricciones: { ...opciones, horaMax: fin },
                    })}>{turno}</button>
                );
              })}
            </div>
            {opciones.horaMax > 0 && <p className="mt-2 text-xs leading-5 text-muted">
              {prefs.pesoMadrugada > 0 && <>Se prioriza empezar desde las {fmtHora(prefs.horaMinimaClase)}. </>}
              Las clases deben terminar como máximo a las {fmtHora(opciones.horaMax)}.
            </p>}
          </fieldset>
          {preferencias ? (
            <PreferenciasPanel prefs={prefs} onChange={setPrefs} onAplicarPerfil={verHorarios} />
          ) : (
            <>
              <label className="relative block">
                <Search className="absolute top-3 left-3 text-muted" size={17} />
                <input type="search" aria-label="Buscar curso" placeholder="Buscar por nombre o código"
                  className={inputCls() + " pl-10"} value={busqueda} onChange={(e) => buscar(e.target.value)} />
              </label>
              <div className="flex items-center justify-between gap-1 text-xs font-semibold text-muted">
                <span>Elige tus cursos</span>
                <button type="button" className="text-accent hover:underline" onClick={() => setSeleccionados(new Set(todos ? [] : cursos.map((c) => c.codigo)))}>
                  {todos ? "Desmarcar todos" : "Marcar todos"}
                </button>
              </div>
              <div className="divide-y divide-line">
                {!visibles.length && <p className="py-4 text-sm text-muted">No hay cursos para mostrar.</p>}
                {visibles.map((curso) => {
                  const { codigo, nombre, opciones } = curso;
                  const activo = seleccionados.has(codigo);
                  const abierto = expandido === codigo;
                  const puntos = creditos[codigo] ?? curso.creditos;
                  return (
                    <div key={codigo} className="py-2.5">
                      <div className="flex items-center gap-2">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                          <input type="checkbox" checked={activo} className="size-4 shrink-0 accent-indigo-600"
                            onChange={() => {
                              const n = new Set(seleccionados);
                              if (activo) n.delete(codigo);
                              else n.add(codigo);
                              setSeleccionados(n);
                            }} />
                          <span className={`size-2.5 shrink-0 rounded-full ${dotDeCurso(codigo, colores)}`} />
                          <span className="min-w-0 text-sm font-bold wrap-anywhere">
                            {nombre || codigo}
                            <span className="mt-1 block text-xs font-medium text-muted">
                              {opciones.length === 1 ? "1 opción" : opciones.length + " opciones"}
                              {!!puntos && " · " + puntos + " créditos"}
                              {fijados[codigo] && " · Fijada"}
                            </span>
                          </span>
                        </label>
                        <button type="button" aria-expanded={abierto} className="icon-action" aria-label={"Configurar " + nombre}
                          title="Créditos, docentes y sección" onClick={() => expandir(abierto ? null : codigo)}>
                          <ChevronDown size={19} className={abierto ? "rotate-180" : ""} />
                        </button>
                      </div>
                      {abierto && <div className="mt-3 space-y-3 rounded-xl bg-field p-3 text-xs font-semibold text-muted">
                        <label className="flex items-center justify-between gap-2">Créditos
                          <input type="number" min={0} max={15} value={puntos || ""} placeholder="0" className={inputCls() + " max-w-20"}
                            onChange={(e) => setCreditos({ ...creditos, [codigo]: Math.min(15, Math.max(0, Number(e.target.value))) })} />
                        </label>
                        {(["T", "P", "L"] as const).map((tipo) => {
                          const profes = todosProfesDelTipo(curso, tipo);
                          if (!profes.length) return null;
                          return (
                            <label className="block" key={tipo}>Docente de {TIPO_LABEL[tipo].toLowerCase()}
                              <select className={inputCls() + " mt-1"} value={docPref[codigo]?.[tipo] ?? ""}
                                onChange={(e) => {
                                  const next = { ...docPref, [codigo]: { ...docPref[codigo], [tipo]: e.target.value } };
                                  setDocPref(next);
                                  setFijados({ ...fijados, [codigo]: "" });
                                  setPrefs({ ...prefs, docentesPorCurso: next, pesoDocentes: 1 });
                                }}>
                                <option value="">Cualquiera</option>
                                {profes.map((p) => <option key={p}>{p}</option>)}
                              </select>
                            </label>
                          );
                        })}
                        {opciones.length > 1 && <label className="block">Fijar sección
                          <select className={inputCls() + " mt-1"} value={fijados[codigo] || ""}
                            onChange={(e) => setFijados({ ...fijados, [codigo]: e.target.value })}>
                            <option value="">Ver todas las opciones</option>
                            {opciones.map((o, i) => <option key={o.id} value={o.id}>
                              {[o.seccion && "Sec. " + o.seccion, o.nrc && "NRC " + o.nrc, o.aula, o.docente].filter(Boolean).join(" · ") || "Opción " + (i + 1)}
                            </option>)}
                          </select>
                        </label>}
                        <button type="button" className="link-action text-xs text-rose-600 dark:text-rose-300" onClick={() => {
                          if (window.confirm("¿Quitar " + nombre + " y sus clases de la lista?")) onEliminarCurso(codigo);
                        }}><Trash2 size={14} /> Eliminar curso</button>
                      </div>}
                    </div>
                  );
                })}
              </div>
              {sinLiga > 0 && <p className="text-xs leading-5 text-muted">Hay {sinLiga} opciones sin liga. Se agrupan por NRC cuando está disponible.</p>}
              <Btn variant="secondary" className="w-full" onClick={onAgregarMas}><Plus size={16} /> Añadir cursos</Btn>
            </>
          )}
        </aside>

        <div className={`min-w-0 space-y-4 ${configurar ? "hidden lg:block" : ""}`}>
          {resultado?.limite && (
            <div role="status" className="rounded-xl border border-indigo-200 bg-soft p-4 text-sm leading-6">
              La búsqueda llegó al límite de tiempo. {horarios.length ? "Estas son las mejores opciones encontradas hasta ahora." : "Todavía no encontramos una combinación."} Prueba fijar una sección para reducir la búsqueda.
            </div>
          )}
          {actual ? (
            <Card className="space-y-3 p-3 sm:space-y-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1 max-sm:mx-auto">
                  <button type="button" className="icon-action border border-line disabled:opacity-30" disabled={!indice}
                    aria-label="Horario anterior" onClick={() => elegir({ resultado, indice: indice - 1 })}><ChevronLeft size={18} /></button>
                  <select aria-label="Elegir horario" value={indice} onChange={(e) => elegir({ resultado, indice: Number(e.target.value) })}
                    className="h-10 min-w-0 max-w-44 cursor-pointer rounded-lg bg-surface px-1 text-sm font-bold">
                    {horarios.map((h, i) => <option key={i} value={i}>Opción {i + 1} de {horarios.length} · {h.score}%</option>)}
                  </select>
                  <button type="button" className="icon-action border border-line disabled:opacity-30" disabled={indice + 1 >= horarios.length}
                    aria-label="Siguiente horario" onClick={() => elegir({ resultado, indice: indice + 1 })}><ChevronRight size={18} /></button>
                </div>
                <div className="segmented max-sm:w-full">
                  <button type="button" className="px-3" aria-pressed={vista === "grid"} onClick={() => cambiarVista("grid")}>
                    <CalendarDays size={16} /> Semana
                  </button>
                  <button type="button" className="px-3" aria-pressed={vista === "super"} onClick={() => cambiarVista("super")}>
                    <ChartColumn size={16} /> Resumen
                  </button>
                  <button type="button" aria-label={ampliado ? "Reducir horario" : "Ampliar horario"} aria-pressed={ampliado}
                    className="px-2 max-lg:hidden" onClick={() => { verConfig(false); ampliar(!ampliado); }}>
                    {ampliado ? <Minimize size={16} /> : <Expand size={16} />}
                  </button>
                </div>
              </div>
              {vista === "grid" ? (
                <>
                  <div className="grid grid-cols-4 items-start gap-1 rounded-xl bg-soft px-1 py-3 text-[11px] text-muted sm:gap-3 sm:p-4 sm:text-xs">
                    {[
                      [actual.score + "/100", "Puntaje"], [actual.diasConClase.length, "Días con clase"],
                      [fmtDuracion(actual.totalMinutos), "Horas de clase"], [fmtDuracion(actual.minutosHuecos), "Entre clases"],
                    ].map(([valor, texto]) => (
                      <div key={texto} className="text-center font-semibold">
                        <strong className="mb-1 block text-[14px] font-extrabold text-foreground tabular-nums sm:text-lg">{valor}</strong>{texto}
                      </div>
                    ))}
                  </div>
                  {Boolean(actual.advertencias?.length) && (
                    <details className="text-sm text-amber-800 dark:text-amber-300" key={indice}>
                      <summary className="flex list-none items-center gap-2 font-semibold">
                        <CircleAlert size={16} /> Observaciones ({actual.advertencias?.length}) <ChevronDown size={16} />
                      </summary>
                      <ul className="mt-2 list-disc space-y-1 pl-6">{actual.advertencias?.map((a) => <li key={a}>{a}</li>)}</ul>
                    </details>
                  )}
                  <GridSemana sesiones={actual.sesiones} colores={colores} gruposPorCurso={grupos} />
                </>
              ) : <SuperVisualView horario={actual} cursos={actual.cuadro.map((h) => h.curso)} prefs={prefs} colores={colores} />}
              <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line pt-4 sm:justify-end">
                <Btn variant="secondary" onClick={() => { setError(""); abrir("guardar"); }} className="mr-auto max-sm:w-full">
                  <Bookmark size={16} /> Guardar horario
                </Btn>
                <Exportar horario={actual} colores={colores} />
              </div>
            </Card>
          ) : (
            <Card className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
              {calculando ? <p role="status" className="flex items-center gap-3 font-bold text-muted"><LoaderCircle className="animate-spin text-accent" /> Buscando horarios sin cruces…</p> :
                <>
                  <CalendarDays size={40} className="text-accent" />
                  <h2 className="text-xl font-bold">{fallo ? "No pudimos calcular el horario" : !seleccionados.size ? "Selecciona uno o más cursos" : resultado?.limite ? "Búsqueda incompleta" : "No hay combinaciones sin cruces"}</h2>
                  <p className="max-w-lg text-sm leading-6 text-muted">
                    {fallo ? "Comprueba la conexión y vuelve a intentarlo." : !seleccionados.size ? "Marca los cursos que quieres llevar para ver las opciones." : "Revisa los turnos, las secciones fijadas, los docentes y los días sin clases. También puedes quitar un curso de la selección."}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Btn onClick={ajustar}>Revisar cursos</Btn>
                    {!!seleccionados.size && <Btn variant="secondary" onClick={() => { setPrefs(DEFAULT_PREFERENCIAS); setDocPref({}); setFijados({}); }}>Restablecer preferencias</Btn>}
                  </div>
                </>}
            </Card>
          )}
        </div>
      </div>
      {modal === "guardar" && actual && (
        <Modal titulo="Guardar horario" onCerrar={() => abrir(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
            <label className="block text-sm font-bold">Nombre del horario
              <input className={inputCls() + " mt-2"} value={nombre} onChange={(e) => nombrar(e.target.value)} placeholder="Mi horario de mañana" maxLength={100} />
            </label>
            <p className="text-sm text-muted">Podrás abrirlo en Mis horarios desde este navegador.</p>
            {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
            <button type="submit" className="min-h-11 w-full rounded-xl bg-indigo-600 text-sm font-bold text-white hover:bg-indigo-700">Guardar</button>
          </form>
        </Modal>
      )}
      {modal === "comparar" && horarios.length > 1 &&
        <ComparadorHorarios horarios={horarios} colores={colores} onCerrar={() => abrir(null)} />}
    </div>
  );
}
