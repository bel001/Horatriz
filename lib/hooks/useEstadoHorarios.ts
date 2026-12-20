"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  Curso,
  FilaParseada,
  HorarioResult,
  Preferencias,
  Tipo,
} from "@/lib/model";
import { DEFAULT_PREFERENCIAS } from "@/lib/model";
import { filaASesion } from "@/lib/parser";
import { asignarColores } from "@/lib/colores";
import { agruparEnCursos } from "@/lib/groups";
import type { EstadoPersistido } from "@/lib/estado";
import {
  cargarEstado,
  deserializarEstado,
  guardarEstado,
  serializarEstado,
} from "@/lib/estado";

export interface BorradorGuardado {
  id: string;
  nombre: string;
  fecha: string;
  horario: HorarioResult;
}

export function useEstadoHorarios() {
  const [paso, setPaso] = useState(0);
  const [texto, setTexto] = useState("");
  const [advertencias, setAdvertencias] = useState<string[]>([]);
  const [filas, setFilas] = useState<FilaParseada[]>([]);
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [sinLiga, setSinLiga] = useState(0);
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [prefs, setPrefs] = useState<Preferencias>(DEFAULT_PREFERENCIAS);
  const [modo, setModo] = useState<"columnas" | "regex" | "portalupao" | "bannerupao">("regex");
  const [creditos, setCreditos] = useState<Record<string, number>>({});
  const [docPref, setDocPref] = useState<Record<string, Partial<Record<Tipo, string>>>>({});
  const [colores, setColores] = useState<Record<string, string>>({});
  const [fijados, setFijados] = useState<Record<string, string>>({});
  const [agregando, setAgregando] = useState(false);
  const [compartido, setCompartido] = useState(false);
  const [borradores, setBorradores] = useState<BorradorGuardado[]>([]);

  const [listo, setListo] = useState(false);

  // Cargar borradores de localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("horatriz-borradores") || localStorage.getItem("hupao-borradores");
      if (raw) {
        const lista = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- recuperar los horarios del dispositivo
        if (Array.isArray(lista)) setBorradores(lista);
      }
    } catch {
      /* noop */
    }
  }, []);

  const guardarBorrador = useCallback((nombre: string, horario: HorarioResult) => {
    const nuevo: BorradorGuardado = {
      id: Date.now().toString(),
      nombre: nombre.trim() || `Horario #${borradores.length + 1}`,
      fecha: new Date().toLocaleDateString("es-PE", { hour: "2-digit", minute: "2-digit" }),
      horario,
    };
    const actualizados = [nuevo, ...borradores];
    try {
      localStorage.setItem("horatriz-borradores", JSON.stringify(actualizados));
      setBorradores(actualizados);
      return true;
    } catch {
      return false;
    }
  }, [borradores]);

  const eliminarBorrador = useCallback((id: string) => {
    setBorradores((prev) => {
      const actualizados = prev.filter((b) => b.id !== id);
      try {
        localStorage.setItem("horatriz-borradores", JSON.stringify(actualizados));
      } catch {
        /* noop */
      }
      return actualizados;
    });
  }, []);

  // Cargar estado inicial (hash o localStorage)
  useEffect(() => {
    let cancelado = false;
    const aplicar = (e: EstadoPersistido) => {
      const restauradas = e.filas.map((f, i) => ({ ...f, id: "fila-" + (i + 1) }));
      setFilas(restauradas);
      setModo(e.modo);
      setAdvertencias(e.advertencias ?? []);
      setPrefs({
        ...DEFAULT_PREFERENCIAS,
        ...e.prefs,
        restricciones: {
          ...DEFAULT_PREFERENCIAS.restricciones,
          ...(e.prefs?.restricciones ?? {}),
        },
      });
      if (e.filas.length === 0) {
        setPaso(0);
        return;
      }
      const sesiones = restauradas
        .map(filaASesion)
        .filter((s): s is NonNullable<typeof s> => s !== null);
      const { cursos: nuevos, opcionesSinLiga } = agruparEnCursos(sesiones);
      setCursos(nuevos);
      setSinLiga(opcionesSinLiga);
      const cr = { ...(e.creditos ?? {}) };
      for (const c of nuevos) {
        if (cr[c.codigo] === undefined && c.creditos) cr[c.codigo] = c.creditos;
      }
      setCreditos(cr);
      setDocPref(e.docPref ?? {});
      setColores(asignarColores(nuevos, e.colores ?? {}));
      setFijados(e.fijados ?? {});
      const todos = nuevos.map((c) => c.codigo);
      const elegidos = e.paso < 2 && !e.seleccionados?.length ? todos : e.seleccionados ?? todos;
      setSeleccionados(new Set(elegidos.filter((codigo) => todos.includes(codigo))));
      setPaso(e.paso >= 2 && nuevos.length ? 2 : 1);
    };

    const iniciar = async () => {
      const hash = window.location.hash;
      const recibido = hash.startsWith("#d=") ? await deserializarEstado(hash.slice(3)) : null;
      if (cancelado) return;
      const estado = recibido ?? cargarEstado();
      if (estado) aplicar(estado);
      if (recibido) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setListo(true);
    };
    void iniciar();
    return () => {
      cancelado = true;
    };
  }, []);

  // Guardar estado con debounce
  useEffect(() => {
    if (!listo) return;
    const t = window.setTimeout(() => {
      guardarEstado({
        v: 1,
        paso,
        filas,
        modo,
        advertencias,
        prefs,
        creditos,
        docPref,
        colores,
        fijados,
        seleccionados: [...seleccionados],
      });
    }, 400);
    return () => window.clearTimeout(t);
  }, [listo, paso, filas, modo, advertencias, prefs, creditos, docPref, colores, fijados, seleccionados]);

  // Función para compartir via URL hash
  const compartir = useCallback(async () => {
    const e: EstadoPersistido = {
      v: 1,
      paso: 2,
      filas,
      modo,
      advertencias,
      prefs,
      creditos,
      docPref,
      colores,
      fijados,
      seleccionados: [...seleccionados],
    };
    const s = await serializarEstado(e);
    const url = `${window.location.origin}${window.location.pathname}#d=${s}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      if (window.prompt("Copia este enlace", url) === null) return;
    }
    setCompartido(true);
    window.setTimeout(() => setCompartido(false), 2500);
  }, [filas, modo, advertencias, prefs, creditos, docPref, colores, fijados, seleccionados]);

  return {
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
    modo,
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
  };
}
