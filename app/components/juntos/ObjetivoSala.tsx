import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { DIAS, DIA_LABEL } from "@/lib/model";
import { esViaje, objetivos, type Reglas, type Objetivo } from "@/lib/juntos/modelo";
import { fmtHora, fmtDuracion, toMinutes } from "@/lib/time";
import { Btn, inputCls } from "../ui";

export function ObjetivoSala({ reglas, total, organizar, aplicar, ocupado }: {
  reglas: Reglas; total: number; organizar: boolean;
  aplicar: (r: Reglas) => Promise<boolean>; ocupado: boolean;
}) {
  const [editando, editar] = useState(false);
  const [r, cambiar] = useState(reglas);
  const libre = !esViaje(r.objetivo) && r.objetivo !== "clase";
  const clase = inputCls() + " mt-1 px-2 font-semibold";
  const descripcion = [
    objetivos[reglas.objetivo],
    reglas.dia && DIA_LABEL[reglas.dia],
    reglas.objetivo === "personalizado" && fmtHora(reglas.desde) + " – " + fmtHora(reglas.hasta),
    reglas.objetivo === "almuerzo" && "12:00 – 15:00",
    !esViaje(reglas.objetivo) && reglas.objetivo !== "clase" && fmtDuracion(reglas.minutos) + " mín.",
    reglas.margen && !esViaje(reglas.objetivo) && reglas.objetivo !== "clase" ? reglas.margen + " min de traslado" : "",
    reglas.minimo ? "Desde " + reglas.minimo + " personas" : "Todos",
  ].filter(Boolean).join(" · ");
  return (
    <section className="rounded-xl border border-line bg-field p-3.5">
      <button type="button" className="flex w-full items-center gap-2 text-left font-bold disabled:cursor-auto"
        disabled={!organizar} onClick={() => { cambiar(reglas); editar(!editando); }} aria-expanded={editando}>
        <SlidersHorizontal size={17} className="text-accent" /> Objetivo del grupo
        {organizar && <ChevronDown className={"ml-auto " + (editando ? "rotate-180" : "")} size={17} />}
      </button>
      <p className="mt-1 text-xs leading-5 text-muted">{descripcion}</p>
      {editando && <div className="mt-3 grid grid-cols-2 gap-3 text-xs font-medium">
        <label className="col-span-2">Queremos
          <select className={clase} value={r.objetivo} onChange={e => {
            const objetivo = e.target.value as Objetivo;
            cambiar({ ...r, objetivo, minutos: objetivo === "estudio" ? 120 : 30 });
          }}>
            {Object.entries(objetivos).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Día
          <select className={clase} value={r.dia} onChange={e => cambiar({ ...r, dia: e.target.value as Reglas["dia"] })}>
            <option value="">Todos</option>
            {DIAS.map(d => <option key={d} value={d}>{DIA_LABEL[d]}</option>)}
          </select>
        </label>
        <label>Participantes
          <select className={clase} value={r.minimo} onChange={e => cambiar({ ...r, minimo: Number(e.target.value) })}>
            <option value={0}>Todos</option>
            {Array.from({ length: Math.max(0, total - 2) }, (_, i) => <option key={i} value={i + 2}>Al menos {i + 2}</option>)}
          </select>
        </label>
        {libre && <>
          <label>Duración mínima
            <select className={clase} value={r.minutos} onChange={e => cambiar({ ...r, minutos: Number(e.target.value) })}>
              {[15, 30, 45, 60, 90, 120, 180].map(m => <option key={m} value={m}>{fmtDuracion(m)}</option>)}
            </select>
          </label>
          <label>Traslado por lado
            <select className={clase} value={r.margen} onChange={e => cambiar({ ...r, margen: Number(e.target.value) })}>
              {[0, 5, 10, 15, 20, 30].map(m => <option key={m} value={m}>{m} min</option>)}
            </select>
          </label>
          {r.objetivo === "personalizado" && (["desde", "hasta"] as const).map(campo => (
            <label key={campo}>{campo === "desde" ? "Desde" : "Hasta"}
              <input type="time" className={clase} value={fmtHora(r[campo])} onChange={e => {
                if (e.target.value) cambiar({ ...r, [campo]: toMinutes(e.target.value) });
              }} />
            </label>
          ))}
        </>}
        <Btn className="col-span-2" disabled={ocupado} onClick={async () => { if (await aplicar(r)) editar(false); }}>Aplicar al grupo</Btn>
      </div>}
      {esViaje(reglas.objetivo) && <p className="mt-2 text-xs">Activen «Compartir entrada y salida» para buscar horas iguales.</p>}
      {reglas.objetivo === "clase" && <p className="mt-2 text-xs">Compartan cursos para buscar el mismo código y NRC del ciclo.</p>}
    </section>
  );
}
