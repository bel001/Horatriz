import { useRef, useState } from "react";
import { ArrowRight, CalendarDays, CheckCheck, Clock3, Download, Sparkles, UsersRound, Vote } from "lucide-react";
import type { Coordinacion } from "@/lib/juntos/ia";
import { DIAS, DIA_LABEL, type HorarioResult } from "@/lib/model";
import { usePlanes } from "@/lib/hooks/useSala";
import { esViaje, type Disponible, type Sala } from "@/lib/juntos/modelo";
import { fmtDuracion, fmtHora } from "@/lib/time";
import { Btn } from "../ui";

function Semana({ sala, elegidas }: { sala: Sala; elegidas: Disponible[] }) {
  const [seleccion, seleccionar] = useState("");
  const dias = DIAS.filter(d => elegidas.some(o => o.libres.some(f => f.dia === d)));
  const horas = dias.map(d => {
    const franjas = elegidas.flatMap(o => o.libres.filter(f => f.dia === d));
    const cortes = [...new Set(franjas.flatMap(f => [f.inicio, f.fin]))].sort((a, b) => a - b);
    return cortes.slice(1).map((fin, i) => {
      const inicio = cortes[i];
      const nombres = sala.miembros.filter((_, p) => elegidas[p].libres.some(f => f.dia === d && f.inicio <= inicio && f.fin >= fin)).map(m => m.nombre);
      return { inicio, fin, nombres };
    }).filter(f => f.nombres.length);
  });
  return (
    <details className="rounded-xl border border-line p-3">
      <summary className="font-bold text-accent">Disponibilidad de la semana</summary>
      <p className="my-2 text-xs leading-5 text-muted">Elige un bloque para ver quién está libre antes de descontar traslados. Verde indica que están todos.</p>
      {dias.map((d, i) => <div key={d} className="flex items-start gap-2 py-1.5">
        <strong className="w-8 shrink-0 pt-2 text-xs">{DIA_LABEL[d].slice(0, 3)}</strong>
        <div className="flex flex-wrap gap-1">
          {horas[i].map(f => {
            const hora = fmtHora(f.inicio) + "–" + fmtHora(f.fin);
            const detalle = DIA_LABEL[d] + " · " + hora + " · " + f.nombres.join(", ");
            const color = f.nombres.length === elegidas.length ? "bg-teal-100 text-teal-900" : f.nombres.length > 1 ? "bg-amber-100 text-amber-900" : "bg-soft text-accent";
            return <button key={f.inicio} type="button" aria-pressed={seleccion === detalle}
              onClick={() => seleccionar(detalle)} className={"rounded-lg p-2 text-xs font-semibold aria-pressed:ring-2 " + color}>
              {hora} · {f.nombres.length}/{elegidas.length}
            </button>;
          })}
        </div>
      </div>)}
      <p className="mt-2 text-xs font-bold wrap-anywhere" aria-live="polite">{dias.length ? seleccion : "No hay descansos entre clases presenciales."}</p>
    </details>
  );
}

function BotonIA({ listo, pedido, ocupado, onIA }: { listo: boolean; pedido: boolean; ocupado: boolean; onIA: () => void }) {
  return (
    <div className="rounded-2xl bg-linear-to-r from-[#5052e8] to-[#8b5cf6] p-4 text-white">
      <button type="button" disabled={!listo || ocupado || pedido} onClick={onIA}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-extrabold text-[#4043c9] shadow-sm hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-70">
        <Sparkles size={19} /> {pedido ? "Pidiendo al organizador…" : "Hazlo con IA"}
      </button>
      <p className="mt-2 text-center text-xs leading-5 text-indigo-50">
        {listo ? "Coordina a la vez huecos, almuerzo, entrada, salida y cursos en común, respetando las preferencias de cada uno."
          : "Disponible cuando todos compartan su disponibilidad."}
      </p>
    </div>
  );
}

const TITULOS = { entrada: "Llegan juntos", salida: "Salen juntos", clase: "Mismo curso y NRC" };

// Una tarjeta por tipo y grupo de personas, con todos sus días o cursos.
function agruparCoordinacion(lista: Coordinacion[], nombres: string[]) {
  const grupos = new Map<string, { titulo: string; quienes: string; items: Map<string, string[]> }>();
  for (const c of lista) {
    const quienes = c.personas.map(p => nombres[p]).join(", ");
    const llave = c.tipo + "|" + c.personas.join(",");
    const g = grupos.get(llave) ?? grupos.set(llave, { titulo: TITULOS[c.tipo], quienes, items: new Map() }).get(llave)!;
    // Teoría, práctica y laboratorio del mismo curso se muestran juntos: "MATE-201 (NRC 1, 2)".
    const [curso, nrc] = c.tipo === "clase" ? c.clave.split(" · NRC ") : [DIA_LABEL[c.dia].slice(0, 3) + " " + fmtHora(c.hora), ""];
    const nrcs = g.items.get(curso) ?? g.items.set(curso, []).get(curso)!;
    if (nrc) nrcs.push(nrc);
  }
  return [...grupos.values()].map(g => ({
    ...g, items: [...g.items].map(([k, nrcs]) => nrcs.length ? k + " (NRC " + nrcs.join(", ") + ")" : k),
  }));
}

type Props = {
  sala: Sala; persona: number; horarios: HorarioResult[]; actual?: HorarioResult;
  guardado?: string; indices: number[]; ocupado: boolean;
  votar: (voto: number | null) => void; onElegir: (i: number) => void;
  onIA: () => void;
};

export function Propuestas({ sala, persona, horarios, actual, guardado, indices, ocupado, votar, onElegir, onIA }: Props) {
  const { miembros, reglas } = sala;
  const { resultado, pendiente } = usePlanes(sala);
  const miVoto = miembros[persona].voto;
  const [numero, ver] = useState(miVoto ?? 0);
  const [descargando, descargar] = useState(false);
  const [pedido, pedir] = useState(false);
  const captura = useRef<HTMLDivElement>(null);
  const faltan = miembros.filter(m => !m.opciones.length);
  const ia = reglas.objetivo === "ia";
  function activarIA() {
    pedir(true);
    onIA();
    // El organizador recibe la petición y cambia el objetivo. Si no responde, se puede volver a intentar.
    setTimeout(() => pedir(false), 6000);
  }
  const boton = !ia && <BotonIA listo={!pendiente} pedido={pedido} ocupado={ocupado} onIA={activarIA} />;
  if (pendiente) return (
    <div className="space-y-4">
    {boton}
    <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-field px-5 py-8 text-center dark:border-line md:min-h-80">
      <div className="mb-5 flex -space-x-2" aria-hidden="true">
        {[UsersRound, CalendarDays, Clock3].map((Icono, i) => <div key={i}
          className={"grid size-14 place-items-center rounded-full border-4 border-field " + ["bg-teal-100 text-teal-700", "z-10 -translate-y-3 bg-indigo-100 text-indigo-700", "bg-amber-100 text-amber-700"][i]}>
          <Icono size={24} />
        </div>)}
      </div>
      <h3 className="text-lg font-extrabold tracking-tight">{miembros.length < 2 ? "Invita a alguien a tu sala" : "Preparando el grupo"}</h3>
      <p role="status" className="mt-2 max-w-xs text-sm leading-6 wrap-anywhere text-muted">{miembros.length < 2 ?
        "Comparte el código o el enlace. Cada participante puede elegir sus propios cursos." :
        "Falta compartir disponibilidad · " + faltan.map(m => m.nombre).join(", ")}</p>
      <p className="mt-5 max-w-xs text-xs leading-5 text-muted">En cuanto todos estén listos verán hasta tres propuestas aquí. Pueden cerrar esta ventana sin salir de la sala.</p>
    </div>
    </div>
  );
  if (!resultado) return <p role="status" className="flex items-center justify-center gap-2 py-10 text-center text-muted">
    {ia && <Sparkles size={18} className="animate-pulse text-accent" />}
    {ia ? "La IA está coordinando los horarios de todos…" : "Comparando las opciones del grupo…"}
  </p>;
  if (resultado.fallo) return <p role="alert">No pudimos calcular las coincidencias. Vuelve a abrir la sala.</p>;
  const plan = resultado.planes[numero];
  if (!plan) return (
    <div className="space-y-4 rounded-xl bg-field p-5">
      {boton}
      <h3 className="text-lg font-extrabold">Sin coincidencias por ahora</h3>
      <p className="leading-6 text-muted">Entre las opciones compartidas no encontramos una que cumpla el objetivo. Prueben otro día, reduzcan el mínimo o compartan más opciones.</p>
      <Semana sala={sala} elegidas={miembros.map(m => m.opciones[0])} />
      <p className="text-xs text-muted">Se muestra la primera opción de cada participante.</p>
    </div>
  );
  const votos = miembros.filter(m => m.voto === numero).length;
  const viaje = esViaje(reglas.objetivo);
  const elegidas = miembros.map((m, i) => m.opciones[plan.indices[i]]);
  const indice = indices[plan.indices[persona]];
  const sugerencia = horarios[plan.indices[persona]];
  const cambios = sugerencia?.cuadro.filter(c => !actual?.cuadro.some(a => a.curso.codigo === c.curso.codigo && a.opcion.id === c.opcion.id)) ?? [];

  async function exportar() {
    descargar(true);
    try {
      const { toPng } = await import("html-to-image");
      if (!captura.current) return;
      const enlace = document.createElement("a");
      enlace.href = await toPng(captura.current, { pixelRatio: 2, backgroundColor: getComputedStyle(captura.current).backgroundColor });
      enlace.download = "horatriz-juntos-plan-" + (numero + 1) + ".png";
      enlace.click();
    } catch { window.alert("No se pudo generar la imagen. Intenta nuevamente."); }
    finally { descargar(false); }
  }

  const nombres = miembros.map(m => m.nombre);
  const soloHuecos = miembros.filter(m => m.opciones.every(o => !o.clases && !o.jornadas)).map(m => m.nombre);

  return <section className="min-w-0 space-y-3">
    {boton}
    <h3 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
      {ia && <Sparkles size={19} className="text-accent" />}{ia ? "Planes coordinados con IA" : "Sus mejores coincidencias"}
    </h3>
    {ia && soloHuecos.length > 0 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      {soloHuecos.join(", ")} {soloHuecos.length === 1 ? "comparte" : "comparten"} solo sus huecos, así que la IA no puede coordinar su entrada, salida ni cursos.
    </p>}
    <div className="segmented">
      {resultado.planes.map((_, i) => <button type="button" key={i} aria-pressed={numero === i} onClick={() => ver(i)}>
        Plan {i + 1} {miVoto === i && <CheckCheck size={15} />}
      </button>)}
    </div>
    <div ref={captura} className="space-y-3 rounded-2xl bg-soft p-4">
      <p className="text-xs font-bold text-accent">Horatriz Juntos · Plan {numero + 1}{ia && " · IA"}</p>
      <p className="text-xl font-extrabold tracking-tight">{ia ? (plan.minutos ? fmtDuracion(plan.minutos) + " juntos" : "Sin huecos en común")
        : viaje ? plan.encuentros.length + " coincidencias" : fmtDuracion(plan.minutos) + (reglas.objetivo === "clase" ? " de clase en común" : " para compartir")}</p>
      {agruparCoordinacion(plan.coordinacion ?? [], nombres).map(g => (
        <div key={g.titulo + g.quienes} className="rounded-xl border-l-4 border-violet-500 bg-surface px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 font-bold">
            <span>{g.titulo}</span><span className="text-xs text-muted">{g.quienes}</span>
          </div>
          <p className="mt-1 text-xs leading-5 wrap-anywhere text-accent tabular-nums">{g.items.join(" · ")}</p>
        </div>
      ))}
      {ia && !!plan.encuentros.length && <p className="pt-1 text-xs font-bold text-muted">Tiempo libre en común</p>}
      {plan.encuentros.map((f, i) => (
        <div key={i} className="rounded-xl border-l-4 border-teal-500 bg-surface px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 font-bold">
            <span>{DIA_LABEL[f.dia]}</span>
            <span className="tabular-nums text-accent">{fmtHora(f.inicio)}{!viaje && " – " + fmtHora(f.fin)}</span>
          </div>
          <p className="mt-1 text-xs leading-5 wrap-anywhere text-muted">{f.clave && f.clave + " · "}{f.personas.map(p => miembros[p].nombre).join(", ")}</p>
        </div>
      ))}
      <p className="text-xs font-medium text-muted">
        {ia ? "Ajuste a las preferencias de cada uno · " + elegidas.map((o, i) => nombres[i] + " " + o.puntos).join(" · ")
          : "Puntaje personal promedio · " + plan.calidad + "/100"}
      </p>
    </div>
    {sugerencia && <div className="rounded-xl border border-line p-3">
      <p className="font-bold wrap-anywhere">{guardado ? "Tu horario fijo · " + guardado : "Tu horario para este plan · Opción " + (indice + 1)}</p>
      {!guardado && <>
        <p className="mt-1 text-xs leading-5 wrap-anywhere text-muted">{cambios.length ? "Secciones sugeridas" : "Ya estás viendo la opción compatible."}</p>
        {cambios.map(({ curso, opcion }) => <p key={curso.codigo} className="text-xs leading-5 wrap-anywhere">{curso.nombre} → {opcion.seccion || opcion.nrc}{opcion.seccion && opcion.nrc && " · NRC " + opcion.nrc}</p>)}
        <button type="button" className="link-action px-0" onClick={() => onElegir(indice)}>Aplicar a mi horario <ArrowRight size={16} /></button>
      </>}
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Btn disabled={ocupado} onClick={() => votar(miVoto === numero ? null : numero)} variant={miVoto === numero ? "secondary" : "primary"}>
        <Vote size={17} /> {miVoto === numero ? "Retirar voto" : "Votar este plan"}
      </Btn>
      <button type="button" className="link-action text-xs" disabled={descargando} onClick={exportar}><Download size={16} /> Descargar plan</button>
    </div>
    <p role="status" className="font-bold text-accent">{votos === miembros.length ? "¡Todos de acuerdo! Ya pueden guardar sus horarios." : votos + " de " + miembros.length + " votos a favor"}</p>
    <Semana key={numero} sala={sala} elegidas={elegidas} />
    {elegidas.map((o, i) => o.clases && <details key={i} className="rounded-xl border border-line p-3">
      <summary className="font-bold wrap-anywhere text-accent">Clases de {miembros[i].nombre}</summary>
      {o.clases.map((c, j) => <p key={j} className="mt-2 text-xs leading-5 wrap-anywhere">{[DIA_LABEL[c.dia], fmtHora(c.inicio) + "–" + fmtHora(c.fin), c.curso, c.seccion, c.nrc, c.docente, c.aula].filter(Boolean).join(" · ")}</p>)}
    </details>)}
    <p className="text-xs leading-5 text-muted">Resultados aproximados entre las opciones compartidas. Cada persona decide qué horario guardar.</p>
  </section>;
}
