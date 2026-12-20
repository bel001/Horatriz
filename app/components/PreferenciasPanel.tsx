"use client";

import { useState } from "react";
import type { BloquePersonal, Dia, Preferencias, Restricciones } from "@/lib/model";
import { DIAS, DIA_LABEL } from "@/lib/model";
import { fmtHora, toMinutes } from "@/lib/time";
import { Btn, Card, Checkbox, inputCls } from "./ui";

function activo(p: Preferencias, k: keyof Preferencias): boolean {
  return (p[k] as number) > 0;
}

export function PreferenciasPanel({
  prefs,
  onChange,
  onAplicarPerfil,
}: {
  prefs: Preferencias;
  onChange: (p: Preferencias) => void;
  onAplicarPerfil?: () => void;
}) {
  // Estado local para agregar un nuevo bloque personal
  const [nuevoTitulo, setNuevoTitulo] = useState("");
  const [nuevoDia, setNuevoDia] = useState<Dia>("LUN");
  const [nuevoInicio, setNuevoInicio] = useState("14:00");
  const [nuevoFin, setNuevoFin] = useState("18:00");

  const setPeso = (
    k: "pesoHuecos" | "pesoMadrugada" | "pesoDiasLibres" | "pesoDocentes",
    v: boolean
  ) => {
    onChange({ ...prefs, [k]: v ? 1 : 0 });
  };

  const toggleDia = (d: Dia) => {
    const has = prefs.diasLibresPreferidos.includes(d);
    const nextList = has
      ? prefs.diasLibresPreferidos.filter((x) => x !== d)
      : [...prefs.diasLibresPreferidos, d];
    onChange({
      ...prefs,
      pesoDiasLibres: nextList.length > 0 ? 1 : prefs.pesoDiasLibres,
      diasLibresPreferidos: nextList,
    });
  };

  const setRest = (patch: Partial<Restricciones>) => {
    onChange({ ...prefs, restricciones: { ...prefs.restricciones, ...patch } });
  };

  const agregarBloquePersonal = () => {
    if (!nuevoTitulo.trim() || !nuevoInicio || !nuevoFin) return;
    const iniMin = toMinutes(nuevoInicio);
    const finMin = toMinutes(nuevoFin);
    if (iniMin >= finMin) return;

    const nuevo: BloquePersonal = {
      id: Date.now().toString(),
      titulo: nuevoTitulo.trim(),
      dia: nuevoDia,
      inicio: iniMin,
      fin: finMin,
    };

    const existentes = prefs.restricciones.bloquesPersonales ?? [];
    setRest({ bloquesPersonales: [...existentes, nuevo] });
    setNuevoTitulo("");
  };

  const eliminarBloquePersonal = (id: string) => {
    const existentes = prefs.restricciones.bloquesPersonales ?? [];
    setRest({ bloquesPersonales: existentes.filter((b) => b.id !== id) });
  };

  const bloquesActuales = prefs.restricciones.bloquesPersonales ?? [];

  const aplicarPerfil = (perfil: "compacto" | "equilibrado" | "finde") => {
    const esActivoMismo = prefs.perfilAcademico === perfil;
    const nuevoPerfil = esActivoMismo ? null : perfil;

    if (nuevoPerfil === "compacto") {
      onChange({
        ...prefs,
        perfilAcademico: "compacto",
        pesoHuecos: 1,
        pesoDiasLibres: 1,
        diasLibresPreferidos: ["VIE", "SAB", "DOM"],
        restricciones: {
          ...prefs.restricciones,
          maxHorasDia: 0,
        },
      });
    } else if (nuevoPerfil === "equilibrado") {
      onChange({
        ...prefs,
        perfilAcademico: "equilibrado",
        pesoHuecos: 1,
        pesoDiasLibres: 1,
        diasLibresPreferidos: ["VIE", "SAB", "DOM"],
        restricciones: {
          ...prefs.restricciones,
          maxHorasDia: 6,
        },
      });
    } else if (nuevoPerfil === "finde") {
      onChange({
        ...prefs,
        perfilAcademico: "finde",
        pesoHuecos: 1,
        pesoDiasLibres: 1,
        diasLibresPreferidos: ["VIE"],
        restricciones: {
          ...prefs.restricciones,
          maxHorasDia: 0,
        },
      });
    } else {
      onChange({
        ...prefs,
        perfilAcademico: null,
      });
    }
    onAplicarPerfil?.();
  };

  return (
    <div className="grid gap-3">
      <p className="text-xs leading-5 text-muted">Las preferencias ordenan tus opciones. En Reglas y tiempo personal puedes descartar horarios.</p>
      <Card className="space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Perfiles rápidos
          </p>
          {prefs.perfilAcademico && (
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full border border-indigo-300 dark:border-indigo-800">
              Activo
            </span>
          )}
        </div>
        <div className="grid gap-2 text-xs">
          <button
            type="button"
            onClick={() => aplicarPerfil("compacto")}
            className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all ${
              prefs.perfilAcademico === "compacto"
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/30"
                : "border-zinc-200 bg-zinc-50 hover:bg-indigo-50 hover:border-indigo-300 dark:border-line dark:bg-surface dark:hover:bg-indigo-950/40"
            }`}
          >
            <div>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">Compacto</span>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Concentra clases y reduce huecos.</p>
            </div>
            <span className={`text-xs font-semibold shrink-0 ${
              prefs.perfilAcademico === "compacto"
                ? "text-indigo-700 dark:text-indigo-300 bg-indigo-200 dark:bg-indigo-900 px-2 py-0.5 rounded-md"
                : "text-indigo-600 dark:text-indigo-400"
            }`}>
              {prefs.perfilAcademico === "compacto" ? "✓ Activo" : "Aplicar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => aplicarPerfil("equilibrado")}
            className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all ${
              prefs.perfilAcademico === "equilibrado"
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/30"
                : "border-zinc-200 bg-zinc-50 hover:bg-indigo-50 hover:border-indigo-300 dark:border-line dark:bg-surface dark:hover:bg-indigo-950/40"
            }`}
          >
            <div>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">Equilibrado</span>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Reparte la carga en jornadas de hasta 6 horas.</p>
            </div>
            <span className={`text-xs font-semibold shrink-0 ${
              prefs.perfilAcademico === "equilibrado"
                ? "text-indigo-700 dark:text-indigo-300 bg-indigo-200 dark:bg-indigo-900 px-2 py-0.5 rounded-md"
                : "text-indigo-600 dark:text-indigo-400"
            }`}>
              {prefs.perfilAcademico === "equilibrado" ? "✓ Activo" : "Aplicar"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => aplicarPerfil("finde")}
            className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-all ${
              prefs.perfilAcademico === "finde"
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/30"
                : "border-zinc-200 bg-zinc-50 hover:bg-indigo-50 hover:border-indigo-300 dark:border-line dark:bg-surface dark:hover:bg-indigo-950/40"
            }`}
          >
            <div>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">Fin de semana</span>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Considera el sábado para liberar días laborables.</p>
            </div>
            <span className={`text-xs font-semibold shrink-0 ${
              prefs.perfilAcademico === "finde"
                ? "text-indigo-700 dark:text-indigo-300 bg-indigo-200 dark:bg-indigo-900 px-2 py-0.5 rounded-md"
                : "text-indigo-600 dark:text-indigo-400"
            }`}>
              {prefs.perfilAcademico === "finde" ? "✓ Activo" : "Aplicar"}
            </span>
          </button>
        </div>
      </Card>

      <Card className="rounded-xl p-3 shadow-none">
        <Checkbox
          checked={activo(prefs, "pesoHuecos")}
          onChange={(v) => setPeso("pesoHuecos", v)}
          label="Evitar horas muertas (huecos)"
        />
        <p className="mt-1 text-xs text-muted">
          Prioriza horarios con el menor tiempo muerto entre clases.
        </p>
      </Card>

      <Card className="rounded-xl p-3 shadow-none">
        <Checkbox
          checked={activo(prefs, "pesoMadrugada")}
          onChange={(v) => setPeso("pesoMadrugada", v)}
          label="No madrugar"
        />
        <div className="mt-2 flex items-center gap-3">
          <input
            type="time"
            className={`${inputCls()} w-28 text-xs`}
            aria-label="Hora de inicio preferida" value={fmtHora(prefs.horaMinimaClase)}
            onChange={(e) =>
              onChange({ ...prefs, horaMinimaClase: toMinutes(e.target.value || "08:00") })
            }
          />
          <span className="text-xs text-muted">
            preferir clases desde las {fmtHora(prefs.horaMinimaClase)}
          </span>
        </div>
      </Card>

      <Card className="rounded-xl p-3 shadow-none">
        <Checkbox
          checked={activo(prefs, "pesoDiasLibres")}
          onChange={(v) => setPeso("pesoDiasLibres", v)}
          label="Buscar días libres"
        />
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
          {DIAS.map((d) => (
            <Checkbox
              key={d}
              checked={prefs.diasLibresPreferidos.includes(d)}
              onChange={() => toggleDia(d)}
              label={DIA_LABEL[d]}
            />
          ))}
        </div>
      </Card>

      <Card className="rounded-xl p-3 shadow-none">
        <Checkbox
          checked={activo(prefs, "pesoDocentes")}
          onChange={(v) => setPeso("pesoDocentes", v)}
          label="Prefiero estos docentes"
        />
        <input
          className={`${inputCls()} mt-2 text-xs`}
          placeholder="Docentes, ej. Pérez, Rojas"
          aria-label="Docentes preferidos" defaultValue={prefs.docentesPreferidos.join(", ")}
          onChange={(e) =>
            onChange({
              ...prefs,
              docentesPreferidos: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
            })
          }
        />
      </Card>
      <details className="group rounded-xl border border-zinc-200 bg-white dark:border-line dark:bg-surface">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Reglas y tiempo personal
          <span className="text-muted transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
        </summary>
        <div className="grid gap-3 border-t border-zinc-100 p-3 dark:border-line">
      <Card className="rounded-xl p-3 shadow-none">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
          Reglas estrictas (descartan horarios)
        </p>
        <div className="mt-3 space-y-3">
          <div className="pb-1 border-b border-zinc-100 dark:border-line">
            <Checkbox
              checked={Boolean(prefs.restricciones.sinTurnosLlenos)}
              onChange={(v) => setRest({ sinTurnosLlenos: v })}
              label="Descartar turnos llenos (sin vacantes)"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Días sin clases obligatorios:
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {DIAS.map((d) => (
                <Checkbox
                  key={d}
                  checked={prefs.restricciones.sinDias.includes(d)}
                  onChange={(v) =>
                    setRest({
                      sinDias: v
                        ? [...prefs.restricciones.sinDias, d]
                        : prefs.restricciones.sinDias.filter((x) => x !== d),
                    })
                  }
                  label={`Sin clases ${DIA_LABEL[d]}`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <span className="mb-1 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                No salir después de
              </span>
              <input
                type="time"
                className={`${inputCls()} text-xs py-1.5`}
                aria-label="Hora de salida máxima"
                value={
                  prefs.restricciones.horaMax
                    ? fmtHora(prefs.restricciones.horaMax)
                    : ""
                }
                onChange={(e) =>
                  setRest({ horaMax: e.target.value ? toMinutes(e.target.value) : 0 })
                }
              />
            </div>
            <div>
              <span className="mb-1 block text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Máx horas/día
              </span>
              <input
                type="number"
                min={0}
                max={24}
                className={`${inputCls()} text-xs py-1.5`}
                placeholder="0 = sin límite"
                aria-label="Máximo de horas por día" value={prefs.restricciones.maxHorasDia || ""}
                onChange={(e) =>
                  setRest({ maxHorasDia: parseInt(e.target.value || "0", 10) })
                }
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Gestor de Bloques Personales */}
      <Card className="rounded-xl p-3 shadow-none">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          Bloques personales
        </p>
        <p className="mt-1 text-xs text-muted leading-normal">
          Define horas donde no puedes asistir a clases. El algoritmo descartará cualquier cruce.
        </p>

        {/* Lista de bloques actuales */}
        {bloquesActuales.length > 0 && (
          <div className="mt-3 space-y-2">
            {bloquesActuales.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold">{b.titulo}</span>
                  <span className="text-[10px] opacity-90">
                    {DIA_LABEL[b.dia]}: {fmtHora(b.inicio)} – {fmtHora(b.fin)}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={"Eliminar " + b.titulo} onClick={() => eliminarBloquePersonal(b.id)}
                  className="rounded p-1 font-bold text-amber-700 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Formulario para agregar nuevo bloque */}
        <div className="mt-3 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-line dark:bg-zinc-800/50">
          <div>
            <span className="mb-1 block text-xs font-semibold text-zinc-500">Actividad</span>
            <input
              className={`${inputCls()} text-xs`}
              placeholder="Ej. Trabajo, Gym"
              aria-label="Actividad" value={nuevoTitulo}
              onChange={(e) => setNuevoTitulo(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 [&>div:first-child]:col-span-2">
            <div>
              <span className="mb-1 block text-xs font-semibold text-zinc-500">Día</span>
              <select
                className={`${inputCls()} text-xs py-1 px-1`}
                aria-label="Día del bloque" value={nuevoDia}
                onChange={(e) => setNuevoDia(e.target.value as Dia)}
              >
                {DIAS.map((d) => (
                  <option key={d} value={d}>
                    {DIA_LABEL[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span className="mb-1 block text-xs font-semibold text-zinc-500">Inicio</span>
              <input
                type="time"
                className={`${inputCls()} text-xs py-1 px-1`}
                aria-label="Inicio del bloque" value={nuevoInicio}
                onChange={(e) => setNuevoInicio(e.target.value)}
              />
            </div>
            <div>
              <span className="mb-1 block text-xs font-semibold text-zinc-500">Fin</span>
              <input
                type="time"
                className={`${inputCls()} text-xs py-1 px-1`}
                aria-label="Fin del bloque" value={nuevoFin}
                onChange={(e) => setNuevoFin(e.target.value)}
              />
            </div>
          </div>
          <div className="pt-1 flex justify-end">
            <Btn variant="secondary" disabled={!nuevoTitulo.trim() || !nuevoInicio || !nuevoFin || nuevoInicio >= nuevoFin} onClick={agregarBloquePersonal} className="w-full text-xs py-1.5">
              + Agregar Bloque
            </Btn>
          </div>
        </div>
      </Card>

      <Card className="rounded-xl p-3 shadow-none">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Créditos objetivo (opcional)
        </p>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex-1">
            <span className="mb-1 block text-xs text-zinc-500">Mínimo</span>
            <input
              type="number"
              min={0}
              max={40}
              className={`${inputCls()} text-xs`}
              placeholder="0 = sin mínimo"
              aria-label="Créditos mínimos" value={prefs.creditosMin}
              onChange={(e) =>
                onChange({ ...prefs, creditosMin: parseInt(e.target.value || "0", 10) })
              }
            />
          </div>
          <div className="flex-1">
            <span className="mb-1 block text-xs text-zinc-500">Máximo</span>
            <input
              type="number"
              min={0}
              max={60}
              className={`${inputCls()} text-xs`}
              placeholder="0 = sin máximo"
              aria-label="Créditos máximos" value={prefs.creditosMax}
              onChange={(e) =>
                onChange({ ...prefs, creditosMax: parseInt(e.target.value || "0", 10) })
              }
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">
          Si defines el rango, los horarios fuera de él quedan con menor puntaje.
        </p>
      </Card>
        </div>
      </details>
    </div>
  );
}
