"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronRight, CircleHelp, Crown, DoorOpen, LockKeyhole, Sparkles, UserMinus, UsersRound } from "lucide-react";
import type { BloquePersonal, HorarioResult, ResultadoGeneracion } from "@/lib/model";
import type { BorradorGuardado } from "@/lib/hooks/useEstadoHorarios";
import { useSala } from "@/lib/hooks/useSala";
import { disponibilidad, type Privacidad, type Sala } from "@/lib/juntos/modelo";
import { Modal } from "../Modal";
import { Btn, inputCls } from "../ui";
import { Entrada, Invitacion } from "./Entrada";
import { ObjetivoSala } from "./ObjetivoSala";
import { Propuestas } from "./Propuestas";

type Props = {
  abierto: boolean; invitacion: string; onAbrir: () => void; onCerrar: () => void;
  onActividad: (valor: boolean) => void; onElegir: (i: number) => void;
  resultado: ResultadoGeneracion | null; calculando: boolean; paso: number; indice: number;
  borradores: BorradorGuardado[]; bloqueos?: BloquePersonal[];
};

export default function Juntos(props: Props) {
  const { abierto, invitacion, onActividad, onCerrar } = props;
  const conexion = useSala(invitacion);
  const { sala, acceso, error, sinRed, entrar, ocupado, salir } = conexion;
  const activo = !!acceso;
  useEffect(() => { onActividad(activo); }, [activo, onActividad]);
  if (!acceso || !sala) {
    if (acceso) return <div className="pt-4 text-center text-sm" role="status">
      {sinRed ? "Reconectando con tu sala…" : "Recuperando tu sala…"}
      <button type="button" className="link-action" onClick={() => salir()}>Cancelar</button>
    </div>;
    return abierto ? <Entrada key={invitacion} invitacion={invitacion} error={error} ocupado={ocupado} entrar={entrar} onCerrar={onCerrar} />
      : error && <p role="alert" className="pt-3 text-center text-sm text-rose-600 dark:text-rose-300">{error}</p>;
  }
  return <SalaActiva key={sala.codigo} {...props} sala={sala} id={acceso.id} conexion={conexion} />;
}

type Publicado = {
  resultado: ResultadoGeneracion | null;
  opciones: HorarioResult[];
  indices: number[];
  guardado?: BorradorGuardado;
};

function SalaActiva({ sala, id, conexion, abierto, onAbrir, onCerrar, onElegir, calculando,
  resultado, paso, indice, borradores, bloqueos }: Props & { sala: Sala; id: string; conexion: ReturnType<typeof useSala> }) {
  const { cambiar, ocupado, error, sinRed } = conexion;
  const { miembros, reglas } = sala;
  const persona = miembros.findIndex(m => m.id === id);
  const yo = miembros[persona];
  const listos = miembros.filter(m => m.opciones.length).length;
  const [fuente, escoger] = useState("todas");
  const [privacidad, nivel] = useState<Privacidad>("libres");
  const [viaje, compartirViaje] = useState(false);
  const [publicado, registrar] = useState<Publicado | null>(null);
  const horarios = resultado?.horarios ?? [];
  const guardado = borradores.find(b => b.id === fuente);
  const actual = horarios[indice];
  const listo = !!yo?.opciones.length;
  const vigente = publicado && (publicado.guardado ? borradores.includes(publicado.guardado) : publicado.resultado === resultado);
  const bloqueado = ocupado || sinRed;
  const tipo = guardado ? fuente : fuente === "actual" ? "actual" : "todas";

  // Si se vuelven a calcular los horarios, invalidar la publicación anterior y los votos.
  useEffect(() => {
    if (!listo || vigente || sinRed || ocupado) return;
    const timer = setTimeout(() => { void cambiar({ accion: "publicar", opciones: [] }); }, 300);
    return () => clearTimeout(timer);
  }, [listo, vigente, sinRed, ocupado, cambiar]);

  async function publicar() {
    const opciones = guardado ? [guardado.horario] : tipo === "actual" ? [actual] : horarios;
    if (!opciones.length || !opciones[0]) return;
    const indices = opciones.map(h => horarios.indexOf(h));
    if (await cambiar({ accion: "publicar", opciones: opciones.map(h => disponibilidad(h, bloqueos ?? [], privacidad, viaje)) })) {
      registrar({ resultado, opciones, indices, guardado });
    }
  }

  // Para que la IA coordine entrada, salida y cursos hacen falta las horas de clase y los NRC.
  const faltanDetalles = reglas.objetivo === "ia" && !!listo && !!vigente && (privacidad === "libres" || !viaje);
  async function ampliar() {
    if (!publicado) return;
    const nuevo = privacidad === "libres" ? "cursos" : privacidad;
    if (await cambiar({ accion: "publicar", opciones: publicado.opciones.map(h => disponibilidad(h, bloqueos ?? [], nuevo, true)) })) {
      nivel(nuevo);
      compartirViaje(true);
    }
  }

  const aviso = sinRed ? "Reconectando…" : !listo ? "Comparte tus huecos" :
    listos === miembros.length && listos > 1 ? "Ver coincidencias" : "Invita a tus amigos";
  return (
    <>
      <button type="button" className="mx-auto mt-4 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-surface px-4 py-3 text-sm font-bold shadow-xs hover:bg-soft dark:border-line"
        onClick={onAbrir}>
        <span className="flex items-center gap-2"><UsersRound className="text-accent" size={18} /> Mi sala
          <span className="rounded-full bg-soft px-2 py-1 text-xs text-accent">{listos}/{miembros.length} listos</span>
        </span>
        <span className="flex items-center gap-1 text-accent">{aviso} <ChevronRight size={16} /></span>
      </button>
      {abierto && <Modal titulo="Horatriz Juntos" onCerrar={onCerrar} ancho="max-w-5xl">
        <div className="space-y-4 text-sm">
          <Invitacion codigo={sala.codigo} />
          {(error || sinRed) && <p role="alert" className="font-semibold text-rose-700 dark:text-rose-300">
            {sinRed ? "Reconectando… Los resultados pueden estar desactualizados." : error}
          </p>}
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="min-w-0 space-y-4">
              <section>
                <h3 className="mb-2 font-extrabold">Participantes · {miembros.length}/8</h3>
                <ul className="max-h-48 space-y-1 overflow-y-auto">
                  {miembros.map((m, i) => (
                    <li key={m.id} className="flex items-center gap-2 py-1">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-soft font-bold text-accent">{m.nombre[0].toUpperCase()}</span>
                      <span className="truncate font-bold">{m.nombre}{id === m.id && " (tú)"}</span>
                      {i === 0 && <Crown size={16} className="shrink-0 text-amber-500" aria-label="Organizador" />}
                      <span className={"ml-auto shrink-0 text-xs font-semibold " + (m.conectado && m.opciones.length ? "text-emerald-700 dark:text-emerald-300" : "text-muted")}>
                        {!m.conectado ? "Sin conexión" : !m.opciones.length ? "Editando" : m.voto !== null ? "Plan " + (m.voto + 1) : "Listo"}
                      </span>
                      {!persona && i > 0 && <button type="button" className="icon-action size-8 min-h-8" aria-label={"Retirar a " + m.nombre} disabled={bloqueado}
                        onClick={() => { if (confirm("¿Retirar a " + m.nombre + " de la sala?")) void cambiar({ accion: "quitar", idMiembro: m.id }); }}>
                        <UserMinus size={15} />
                      </button>}
                    </li>
                  ))}
                </ul>
              </section>
              <ObjetivoSala key={miembros.length} reglas={reglas} total={miembros.length} organizar={!persona} ocupado={bloqueado}
                aplicar={r => cambiar({ accion: "reglas", reglas: r })} />
              <section className="space-y-3 rounded-2xl border border-line p-4">
                <h3 className="flex items-center gap-2 font-extrabold"><LockKeyhole size={16} className="text-accent" /> Mi disponibilidad</h3>
                {listo && vigente ? (
                  <>
                    <p className="flex gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                      <Check size={17} /> {publicado.guardado ? publicado.guardado.nombre : publicado.opciones.length === 1 ? "Horario fijo" : publicado.opciones.length + " opciones compartidas"}
                    </p>
                    {faltanDetalles && <div className="space-y-2 rounded-xl bg-soft p-3">
                      <p className="flex gap-2 text-xs leading-5 font-semibold text-accent"><Sparkles size={16} className="shrink-0" />
                        Para que la IA coordine tu entrada, salida y cursos, comparte tus horas de clase y NRC. Docentes y aulas siguen privados.</p>
                      <Btn disabled={bloqueado} className="w-full" onClick={ampliar}>Compartir horas y NRC</Btn>
                    </div>}
                    <Btn variant="secondary" disabled={bloqueado} className="w-full" onClick={() => cambiar({ accion: "publicar", opciones: [] })}>Retirar y editar</Btn>
                  </>
                ) : (
                  <>
                    {(!actual && !guardado) && <p className="leading-6 text-muted">
                      {calculando ? "Calculando tus horarios…" : paso === 2 ? "Ajusta tus cursos hasta tener una opción válida." : "Completa los tres pasos de tu horario y vuelve a Mi sala para compartir tus huecos."}
                    </p>}
                    {(!!borradores.length || !!actual) && (
                      <label className="block text-xs font-semibold">Buscar con
                        <select className={inputCls() + " mt-1"} value={tipo} onChange={e => escoger(e.target.value)}>
                          <option value="todas">{actual ? "Mis " + horarios.length + " opciones" : "Mis cursos"}</option>
                          {actual && <option value="actual">Solo mi opción {indice + 1}</option>}
                          {borradores.map(b => <option key={b.id} value={b.id}>Guardado · {b.nombre}</option>)}
                        </select>
                      </label>
                    )}
                    {(!!actual || !!guardado) ? <>
                      <label className="block text-xs font-semibold">Qué comparto con la sala
                        <select className={inputCls() + " mt-1"} value={privacidad} onChange={e => nivel(e.target.value as Privacidad)}>
                          <option value="libres">Solo huecos y puntaje</option>
                          <option value="cursos">También cursos, horas y NRC</option>
                          <option value="completo">Incluir docentes y aulas</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" className="size-4 accent-indigo-600" checked={viaje} onChange={e => compartirViaje(e.target.checked)} /> Compartir entrada y salida</label>
                      <p className="text-xs leading-5 text-muted">Todos los que tengan el código podrán ver estos datos de las opciones elegidas. Al editarlas o recargar, vuelve a compartirlas.</p>
                      <Btn disabled={bloqueado || listo} className="w-full" onClick={publicar}>Compartir disponibilidad <ArrowRight size={16} /></Btn>
                    </> : <Btn className="w-full" onClick={onCerrar}>{["Importar mis cursos", "Revisar mis cursos", "Ajustar mis cursos"][paso]} <ArrowRight size={16} /></Btn>}
                  </>
                )}
              </section>
            </div>
            <Propuestas key={sala.revision} sala={sala} persona={persona} horarios={vigente ? publicado.opciones : []}
              actual={actual} guardado={publicado?.guardado?.nombre} indices={publicado?.indices ?? []} ocupado={bloqueado}
              votar={voto => cambiar({ accion: "votar", revision: sala.revision, voto })}
              onElegir={onElegir} onIA={() => { void cambiar({ accion: "pedirIA" }); }} />
          </div>
          <details className="rounded-xl bg-field p-3 leading-6 text-muted">
            <summary className="font-bold text-accent"><CircleHelp size={16} className="mr-2 inline" />Cómo organizarse</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Invita con el código. Cada persona importa sus cursos o elige un horario guardado.</li>
              <li>El organizador elige el objetivo. Asegúrense de estar en el mismo campus y ciclo.</li>
              <li>Compartan sus opciones. Para ver descansos cuentan los huecos entre clases presenciales, descontando clases virtuales y bloqueos.</li>
              <li>O pulsen «Hazlo con IA»: busca a la vez tiempo juntos, almuerzo, entrada, salida y cursos en común, sin sacrificar demasiado las preferencias de nadie.</li>
              <li>Voten por un plan y pulsen «Aplicar a mi horario» para guardarlo. Cambiar una publicación o el objetivo reinicia los votos.</li>
            </ol>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="link-action text-rose-700 dark:text-rose-300" disabled={bloqueado}
              onClick={async () => {
                if (confirm("¿Salir y retirar tus datos de esta sala?") && await cambiar({ accion: "salir" })) onCerrar();
              }}><DoorOpen size={17} /> Salir de la sala</button>
            <Btn variant="secondary" onClick={onCerrar}>Volver a mi horario</Btn>
          </div>
          <p className="text-xs leading-5 text-muted">Sala temporal. Horatriz no la guarda: desaparece cuando se desconectan todos. Si recargas, vuelve a compartir tu disponibilidad.</p>
        </div>
      </Modal>}
    </>
  );
}
