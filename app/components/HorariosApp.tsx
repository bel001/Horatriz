"use client";

import { useEffect, useState, type ReactNode } from "react";
import type {
  HorarioResult,
  ResultadoGeneracion,
} from "@/lib/model";
import { parseTexto, filaASesion, filaValida, combinarFilas } from "@/lib/parser";
import { asignarColores } from "@/lib/colores";
import { agruparEnCursos } from "@/lib/groups";
import dynamic from "next/dynamic";
import { useGeneracion } from "@/lib/hooks/useGeneracion";
import { Stepper } from "./ui";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CirclePlay, UsersRound } from "lucide-react";
import { useEstadoHorarios } from "@/lib/hooks/useEstadoHorarios";
import { PasoTexto } from "./pasos/PasoTexto";


const loading = () => <p role="status" className="p-10 text-center text-muted">Preparando tu horario…</p>;
const Juntos = dynamic(() => import("./juntos/Juntos"), { ssr: false,
  loading: () => <p role="status" className="my-2 text-center text-sm text-accent">Abriendo Horatriz Juntos…</p>,
});
const Guia = dynamic(() => import("./Guia").then((m) => m.Guia), {
  loading: () => <p className="fixed inset-x-0 top-0 z-40 bg-soft p-3 text-center font-semibold text-accent" role="status">Abriendo la guía…</p>,
});
const PasoRevisar = dynamic(() => import("./pasos/PasoRevisar").then((m) => m.PasoRevisar), { loading });
const PasoCursosResultados = dynamic(() => import("./pasos/PasoCursosResultados").then((m) => m.PasoCursosResultados), { loading });
const PasoResultados = dynamic(() => import("./pasos/PasoResultados").then((m) => m.PasoResultados), { loading });
const Guardados = dynamic(() => import("./Guardados").then((m) => m.Guardados), { loading });

export default function HorariosApp({ permitirSalas = false, informacion }: { permitirSalas?: boolean; informacion?: ReactNode }) {
  const {
    paso,
    setPaso,
    texto,
    setTexto,
    advertencias,
    setAdvertencias,
    filas,
    setFilas,
    cursos,
    setCursos,
    sinLiga,
    setSinLiga,
    seleccionados,
    setSeleccionados,
    prefs,
    setPrefs,
    setModo,
    creditos,
    setCreditos,
    docPref,
    setDocPref,
    colores,
    setColores,
    fijados,
    setFijados,
    agregando,
    setAgregando,
    compartido,
    compartir,
    borradores,
    guardarBorrador,
    eliminarBorrador,
  } = useEstadoHorarios();

  const [origen, setOrigen] = useState(1);
  const [modal, setModal] = useState<"ayuda" | "portal" | "guardados" | "juntos" | null>(null);
  const [enSala, activarSala] = useState(false);
  const [invitacion, invitar] = useState("");
  const [montarSala, montar] = useState(false);
  const [seleccion, elegir] = useState<{ resultado: ResultadoGeneracion | null; indice: number } | null>(null);
  const generacion = useGeneracion(paso === 2, cursos, seleccionados, creditos, prefs, docPref, fijados, enSala);
  const indice = seleccion?.resultado === generacion.resultado ? seleccion.indice : 0;

  function abrirSala() {
    montar(true);
    setModal("juntos");
  }

  useEffect(() => {
    if (!permitirSalas) return;
    const abrirEnlace = () => {
      const codigo = new URLSearchParams(location.hash.slice(1)).get("sala");
      if (codigo) {
        invitar(codigo.toUpperCase().slice(0, 8));
        abrirSala();
      }
    };
    abrirEnlace();
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- recuperar la sesión local de esta pestaña
      if (sessionStorage.getItem("horatriz-sala")) montar(true);
    } catch {}
    window.addEventListener("hashchange", abrirEnlace);
    return () => window.removeEventListener("hashchange", abrirEnlace);
  }, [permitirSalas]);

  const accesoSala = permitirSalas && !enSala && (
    <button type="button" onClick={abrirSala} className="link-action min-h-9 rounded-full bg-[#4b4edc] px-3.5 text-[13px] text-white hover:bg-[#393db8]">
      <UsersRound size={17} /> Armar con amigos
    </button>
  );
  const puedeVer = filas.some((f) => !f.ignorada && filaValida(f));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [paso]);

  function analizar(entrada: string) {
    if (!entrada.trim()) return "Pega tu oferta académica o usa el ejemplo para empezar.";
    let res;
    try {
      res = parseTexto(entrada);
    } catch {
      return "No pudimos leer esta tabla. Comprueba el formato de las horas o prueba con otra página.";
    }
    if (!res.filas.some((f) => f.nrc || f.dia || f.inicio !== null)) {
      return "No encontramos clases. Incluye los días y las horas o prueba con el ejemplo.";
    }
    const juntas = combinarFilas(agregando ? filas : [], res.filas);
    if (agregando && juntas.length === filas.length) return "Estas clases ya están en tu lista. Pega otra página o vuelve a tus cursos.";
    setFilas(juntas);
    const codigos = new Set(juntas.map((f) => f.codigo || f.curso));
    if (!agregando && !filas.some((f) => codigos.has(f.codigo || f.curso))) {
      setCursos([]);
      setSeleccionados(new Set());
      setFijados({});
      setDocPref({});
      setCreditos({});
    }
    setAdvertencias(res.advertencias);
    setModo(res.modo);
    setAgregando(false);
    setPaso(1);
  }

  function agregar() {
    setOrigen(paso);
    setTexto("");
    setAgregando(true);
    setPaso(0);
  }

  const construirCursos = () => {
    const sesiones = filas
      .map(filaASesion)
      .filter((s): s is NonNullable<typeof s> => s !== null);
    const { cursos: nuevos, opcionesSinLiga } = agruparEnCursos(sesiones);
    setCursos(nuevos);
    setFijados((prev) => Object.fromEntries(nuevos.flatMap((c) =>
      c.opciones.some((o) => o.id === prev[c.codigo]) ? [[c.codigo, prev[c.codigo]]] : []
    )));
    setColores((prev) => asignarColores(nuevos, prev));
    const anteriores = new Set(cursos.map((c) => c.codigo));
    setSeleccionados(new Set(nuevos
      .filter((c) => !anteriores.has(c.codigo) || seleccionados.has(c.codigo))
      .map((c) => c.codigo)));
    setCreditos((prev) => {
      const n = { ...prev };
      for (const c of nuevos) {
        if (n[c.codigo] === undefined && c.creditos) n[c.codigo] = c.creditos;
      }
      return n;
    });
    setSinLiga(opcionesSinLiga);
    setPaso(2);
  };

  const eliminarCurso = (codigo: string) => {
    const curso = cursos.find((c) => c.codigo === codigo);
    setCursos((prev) => prev.filter((c) => c.codigo !== codigo));
    if (cursos.length === 1) { setPaso(0); setTexto(""); }
    setSeleccionados((prev) => {
      const n = new Set(prev);
      n.delete(codigo);
      return n;
    });
    setCreditos((prev) => {
      const n = { ...prev };
      delete n[codigo];
      return n;
    });
    setDocPref((prev) => {
      const n = { ...prev };
      delete n[codigo];
      return n;
    });
    setFijados((prev) => {
      const n = { ...prev };
      delete n[codigo];
      return n;
    });
    setFilas((prev) =>
      prev.filter((f) => {
        if (f.codigo === codigo) return false;
        if (curso && !f.codigo && f.curso === curso.nombre) return false;
        return true;
      })
    );
  };

  function navegar(destino: number) {
    setAgregando(false);
    if (destino === 2 && paso !== 2) construirCursos();
    else setPaso(destino);
  }

  return (
    <>
      <Header onInicio={() => navegar(0)} onAyuda={() => setModal("ayuda")} onGuardados={() => setModal("guardados")} cantidad={borradores.length} />
      <main className={`mx-auto w-full px-4 sm:px-6 ${paso === 0 ? "max-w-[1112px]" : "max-w-[1420px]"}`}>
        {paso === 0 && (
          <div className="mt-8 text-center sm:mt-12 [@media(min-width:768px)_and_(max-height:850px)]:mt-6">
            <h1 className="text-[clamp(1.63rem,7.6vw,2.875rem)] leading-[1.2] font-extrabold tracking-[-.04em]">
              Arma tu horario <span className="relative inline-block text-accent">ideal<svg aria-hidden="true" viewBox="0 0 108 11" fill="none" className="absolute -bottom-[.16em] -left-[3%] w-[108%]">
                <path d="M3 8Q45-2 105 6" stroke="#ffc548" strokeWidth="5" strokeLinecap="round" />
              </svg></span>
            </h1>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              <p className="text-sm font-medium text-muted max-md:w-full sm:text-base">Generador de horarios gratis para la UPAO y otras universidades. Sin cruces.</p>
              <button type="button" className="link-action min-h-9 rounded-full border border-indigo-200 bg-surface px-3 text-[13px] dark:border-line"
                onClick={() => setModal("ayuda")}>
                <CirclePlay size={18} /> Guía paso a paso
              </button>
              {accesoSala}
            </div>
          </div>
        )}
        {montarSala && (
          <Juntos abierto={modal === "juntos"} invitacion={invitacion} onAbrir={abrirSala} onActividad={activarSala}
            onCerrar={() => {
              if (location.hash.startsWith("#sala=")) history.replaceState(null, "", location.pathname + location.search);
              setModal(null);
            }}
            resultado={generacion.resultado} calculando={generacion.calculando} paso={paso}
            indice={indice} borradores={borradores} bloqueos={prefs.restricciones.bloquesPersonales}
            onElegir={i => { elegir({ resultado: generacion.resultado, indice: i }); setModal(null); }} />
        )}
        {paso > 0 && accesoSala && <div className="mt-4 text-center">{accesoSala}</div>}
        <div className="my-5 sm:my-7 [@media(min-width:768px)_and_(max-height:850px)]:my-4">
          <Stepper paso={paso} puedeRevisar={!!filas.length} puedeVer={puedeVer} navegar={navegar} />
        </div>
        {paso === 0 && (
          <PasoTexto texto={texto} setTexto={setTexto} onAnalizar={analizar} agregando={agregando}
            onAyuda={() => setModal("portal")} onCancelar={() => navegar(origen)} />
        )}

        {paso === 1 && (
          <PasoRevisar
            filas={filas}
            setFilas={setFilas}
            advertencias={advertencias}
            onVolver={() => setPaso(0)}
            onAgregarMas={agregar}
            onContinuar={construirCursos}
          />
        )}

        {paso >= 2 && (
          <PasoCursosResultados
            cursos={cursos}
            seleccionados={seleccionados}
            setSeleccionados={setSeleccionados}
            creditos={creditos}
            setCreditos={setCreditos}
            docPref={docPref}
            setDocPref={setDocPref}
            fijados={fijados}
            setFijados={setFijados}
            colores={colores}
            prefs={prefs}
            setPrefs={setPrefs}
            onEliminarCurso={eliminarCurso}
            sinLiga={sinLiga}
            compartido={compartido}
            onCompartir={compartir}
            {...generacion}
            indice={indice}
            elegir={elegir}
            onAbrirGuardados={() => setModal("guardados")}
            onGuardarBorrador={guardarBorrador}
            onVolver={() => setPaso(1)}
            onAgregarMas={agregar}
          />
        )}
      </main>
      {/* La explicación solo acompaña la pantalla inicial. El HTML estático siempre la incluye. */}
      {paso === 0 && informacion}
      <Footer enSala={enSala} />
      {(modal === "ayuda" || modal === "portal") && (
        <Guia pasoInicial={paso} mostrarPortal={modal === "portal"} onCerrar={() => setModal(null)} />
      )}
      {modal === "guardados" && <Guardados borradores={borradores} colores={colores} onEliminar={eliminarBorrador} onCerrar={() => setModal(null)} />}
    </>
  );
}

export function ResultadosView({
  resultado,
  colores = {},
  onVolver,
}: {
  resultado: ResultadoGeneracion | null;
  seleccionados?: Set<string>;
  onVolver: () => void;
  onReiniciar?: () => void;
  onCompartir?: () => void;
  compartido?: boolean;
  onImprimir?: (h: HorarioResult) => void;
  colores?: Record<string, string>;
}) {
  return (
    <PasoResultados
      resultado={resultado}
      colores={colores}
      borradores={[]}
      onGuardarBorrador={() => {}}
      onEliminarBorrador={() => {}}
      onVolver={onVolver}
    />
  );
}
