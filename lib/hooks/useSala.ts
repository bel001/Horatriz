"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import type { Acceso, Cambio, Sala } from "@/lib/juntos/modelo";
import type { Plan } from "@/lib/juntos/compatibilidad";
import { supabase } from "@/lib/juntos/supabase";
import {
  LIMITE_BYTES, construirSala, generarCodigo, presencias, validarIngreso, type Presencia,
} from "@/lib/juntos/sala";

export const CLAVE_SALA = "horatriz-sala";
const SIN_CONEXION = "No pudimos conectar con Horatriz Juntos. Revisa tu conexión e inténtalo otra vez.";

class Aviso extends Error {}
class Reemplazada extends Error {}

function recordar(a: Acceso | null) {
  try {
    if (a) sessionStorage.setItem(CLAVE_SALA, JSON.stringify(a));
    else sessionStorage.removeItem(CLAVE_SALA);
  } catch { /* El modo privado puede impedir restaurar la sala. */ }
}

function leer(invitacion: string): Acceso | null {
  try {
    const a = JSON.parse(sessionStorage.getItem(CLAVE_SALA) ?? "null");
    if (a?.id && a.codigo && a.nombre && typeof a.desde === "number" && (!invitacion || a.codigo === invitacion)) return a;
  } catch {}
  return null;
}

function plazo<T>(promesa: Promise<T>, ms: number) {
  return Promise.race([promesa, new Promise<never>((_, mal) => setTimeout(() => mal(new Error("tiempo")), ms))]);
}

export function useSala(invitacion: string) {
  const [inicial] = useState(() => leer(invitacion));
  const [acceso, identificar] = useState<Acceso | null>(inicial);
  const [sala, actualizar] = useState<Sala | null>(null);
  const [error, informar] = useState("");
  const [sinRed, desconectado] = useState(false);
  const [ocupado, ocupar] = useState(!!inicial);
  const canal = useRef<RealtimeChannel | null>(null);
  const yo = useRef<Presencia | null>(null);
  const actual = useRef<Sala | null>(null);
  const contador = useRef(0);
  const cierre = useRef<Promise<unknown>>(Promise.resolve());
  const ultimoIntento = useRef<symbol | null>(null);

  const cerrar = useCallback(() => {
    const c = canal.current;
    canal.current = null;
    yo.current = null;
    actual.current = null;
    // Supabase reutiliza un canal con el mismo tema. Hay que esperar a que este termine de cerrarse.
    if (c) cierre.current = supabase().removeChannel(c).catch(() => {});
  }, []);

  const salir = useCallback((mensaje = "") => {
    cerrar();
    recordar(null);
    identificar(null);
    actualizar(null);
    desconectado(false);
    informar(mensaje);
  }, [cerrar]);

  const publicarPresencia = useCallback(async (cambios: Partial<Presencia>) => {
    const c = canal.current;
    if (!c || !yo.current) return false;
    const siguiente = { ...yo.current, ...cambios };
    if (JSON.stringify(siguiente).length > LIMITE_BYTES) {
      throw new Aviso("Tus opciones ocupan demasiado. Comparte solo los huecos o solo tu opción actual.");
    }
    const previo = yo.current;
    yo.current = siguiente;
    if (await c.track(siguiente) !== "ok") {
      yo.current = previo;
      throw new Aviso("No se pudo enviar el cambio. Revisa la conexión e inténtalo otra vez.");
    }
    return true;
  }, []);

  const conectar = useCallback(async (a: Acceso, modo: "crear" | "unir" | "volver") => {
    cerrar();
    const intento = Symbol();
    ultimoIntento.current = intento;
    await cierre.current;
    if (ultimoIntento.current !== intento) throw new Reemplazada();
    const c = supabase().channel("horatriz-juntos:" + a.codigo, {
      config: { presence: { key: a.id }, broadcast: { self: false } },
    });
    canal.current = c;
    // Otra conexión pudo reemplazar a esta mientras se esperaba al servidor.
    const vigente = () => {
      if (canal.current !== c) throw new Reemplazada();
    };
    // El primer `sync` suele llegar vacío y la presencia de los demás unos milisegundos después.
    let avisarOtros = () => {};
    const hayOtros = new Promise<void>((ok) => { avisarOtros = ok; });

    c.on("presence", { event: "sync" }, () => {
      if (canal.current !== c) return;
      if (presencias(c.presenceState()).some((p) => p.id !== a.id)) avisarOtros();
      const propio = yo.current;
      if (!propio) return;
      const s = construirSala(a.codigo, presencias(c.presenceState()), ++contador.current);
      if (!s.miembros.some((m) => m.id === a.id)) return;
      // Todos guardan el último objetivo para heredarlo si se va el organizador.
      if (JSON.stringify(propio.reglas) !== JSON.stringify(s.reglas)) {
        void publicarPresencia({ reglas: s.reglas }).catch(() => {});
      }
      actual.current = s;
      actualizar(s);
    });
    c.on("broadcast", { event: "quitar" }, ({ payload }) => {
      if (canal.current === c && payload?.id === a.id) salir("El organizador te retiró de la sala.");
    });
    // Cualquiera puede pedir "Hazlo con IA". El organizador lo aplica para todo el grupo.
    c.on("broadcast", { event: "pedirIA" }, () => {
      const s = actual.current;
      if (canal.current !== c || !s || s.miembros[0]?.id !== a.id || s.reglas.objetivo === "ia") return;
      void publicarPresencia({ reglas: { ...s.reglas, objetivo: "ia" } }).catch(() => {});
    });

    const suscrito = new Promise<void>((ok, mal) => {
      c.subscribe((estado) => {
        if (canal.current !== c) return;
        if (estado === "SUBSCRIBED") {
          desconectado(false);
          ok();
          // Al reconectar, volver a anunciarse con los datos ya publicados.
          if (yo.current) void c.track(yo.current);
        } else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT") {
          desconectado(true);
          mal(new Error(estado));
        }
      });
    });

    try {
      await plazo(suscrito, 12000);
      vigente();
      // Una sala nueva no necesita esperar. Al unirse o volver, se espera a ver a los demás.
      if (modo !== "crear") await plazo(hayOtros, modo === "unir" ? 5000 : 2500).catch(() => {});
      vigente();
      const lista = presencias(c.presenceState());
      const problema = validarIngreso(lista, a, modo);
      if (problema) throw new Aviso(problema);
      yo.current = {
        id: a.id, nombre: a.nombre, desde: a.desde, opciones: [], version: 0, voto: null, votoRevision: -1,
        reglas: construirSala(a.codigo, lista, 0).reglas,
      };
      if (await c.track(yo.current) !== "ok") throw new Error("track");
      vigente();
      recordar(a);
      identificar(a);
      desconectado(false);
    } catch (e) {
      if (canal.current === c) cerrar();
      throw e;
    }
  }, [cerrar, publicarPresencia, salir]);

  // Recuperar la sala tras recargar la pestaña. Si el componente se desmonta, el intento se descarta.
  useEffect(() => {
    if (!inicial) return;
    let activo = true;
    conectar(inicial, "volver")
      .catch((e) => {
        if (activo && !(e instanceof Reemplazada)) {
          salir(e instanceof Aviso ? e.message : "No pudimos recuperar tu sala. Vuelve a entrar con el código.");
        }
      })
      .finally(() => { if (activo) ocupar(false); });
    return () => { activo = false; };
  }, [inicial, conectar, salir]);

  useEffect(() => cerrar, [cerrar]);

  async function entrar(nombre: string, codigo?: string) {
    ocupar(true);
    informar("");
    try {
      const a = { codigo: codigo ?? generarCodigo(), id: crypto.randomUUID(), nombre: nombre.trim(), desde: Date.now() };
      await conectar(a, codigo ? "unir" : "crear");
      if (location.hash.startsWith("#sala=")) history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {
      if (e instanceof Reemplazada) return;
      identificar(null);
      informar(e instanceof Aviso ? e.message : SIN_CONEXION);
    } finally {
      ocupar(false);
    }
  }

  const cambiar = useCallback(async (cambio: Cambio) => {
    const propio = yo.current;
    const s = actual.current;
    const c = canal.current;
    if (!propio || !s || !c) return false;
    const organizador = s.miembros[0]?.id === propio.id;
    ocupar(true);
    informar("");
    try {
      switch (cambio.accion) {
        case "publicar":
          return await publicarPresencia({ opciones: cambio.opciones, version: propio.version + 1, voto: null, votoRevision: -1 });
        case "reglas":
          if (!organizador) throw new Aviso("Solo el organizador puede cambiar el objetivo.");
          return await publicarPresencia({ reglas: cambio.reglas });
        case "votar":
          if (cambio.revision !== s.revision) throw new Aviso("Las opciones cambiaron. Revisa la nueva propuesta.");
          return await publicarPresencia({ voto: cambio.voto, votoRevision: cambio.revision });
        case "pedirIA":
          if (organizador) return await publicarPresencia({ reglas: { ...s.reglas, objetivo: "ia" } });
          if (await c.send({ type: "broadcast", event: "pedirIA", payload: {} }) !== "ok") throw new Error();
          return true;
        case "quitar":
          if (!organizador) throw new Aviso("Solo el organizador puede retirar participantes.");
          if (await c.send({ type: "broadcast", event: "quitar", payload: { id: cambio.idMiembro } }) !== "ok") throw new Error();
          return true;
        case "salir":
          await c.untrack().catch(() => {});
          salir();
          return true;
      }
    } catch (e) {
      informar(e instanceof Aviso ? e.message : "No se pudo enviar el cambio. Revisa la conexión e inténtalo otra vez.");
      return false;
    } finally {
      ocupar(false);
    }
  }, [publicarPresencia, salir]);

  return { sala, acceso, sinRed, error, ocupado, entrar, cambiar, salir };
}

export function usePlanes(sala: Sala) {
  const [res, guardar] = useState<{ revision: number; planes: Plan[]; fallo?: boolean } | null>(null);
  const pendiente = sala.miembros.length < 2 || sala.miembros.some(p => !p.opciones.length);
  const { revision } = sala;
  const opciones = useRef(sala);
  useEffect(() => { opciones.current = sala; }, [sala]);
  useEffect(() => {
    if (pendiente) return;
    const { miembros, reglas } = opciones.current;
    const grupo = miembros.map(p => p.opciones);
    let cancelado = false;
    let worker: Worker | undefined;
    async function respaldo() {
      try {
        const [{ combinar }, { optimizarTodo }] = await Promise.all([import("@/lib/juntos/compatibilidad"), import("@/lib/juntos/ia")]);
        const planes = reglas.objetivo === "ia" ? optimizarTodo(grupo, reglas) : combinar(grupo, reglas);
        if (!cancelado) guardar({ revision, planes });
      } catch {
        if (!cancelado) guardar({ revision, planes: [], fallo: true });
      }
    }
    try {
      worker = new Worker(new URL("../../lib/juntos/compatibilidad.worker.ts", import.meta.url));
      worker.onmessage = e => { if (!cancelado) guardar({ revision, planes: e.data }); };
      worker.onerror = () => { void respaldo(); };
      worker.postMessage({ grupo, reglas });
    } catch { void respaldo(); }
    return () => { cancelado = true; worker?.terminate(); };
  }, [pendiente, revision]);
  return { pendiente, resultado: res?.revision === revision ? res : null };
}
