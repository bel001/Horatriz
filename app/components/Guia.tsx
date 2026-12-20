"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, Bookmark, Check, ChevronLeft, ChevronRight,
  CircleCheck, ClipboardPaste, GraduationCap, RotateCcw,
} from "lucide-react";
import { DIAS, DIA_LABEL } from "@/lib/model";
import { Modal } from "./Modal";
import { Btn, inputCls } from "./ui";

const pasos = ["Importar", "Revisar", "Horarios"];
const titulos = [
  "Trae tus cursos a Horatriz",
  "Revisa los días y las horas",
  "Elige el horario que prefieras",
  "¡Terminaste la práctica!",
];
const secciones = [
  { nombre: "Cálculo · A", hora: "08:00 – 10:00" },
  { nombre: "Cálculo · B", hora: "14:00 – 16:00" },
];

export function Guia({ pasoInicial, mostrarPortal, onCerrar }: {
  pasoInicial: number;
  mostrarPortal: boolean;
  onCerrar: () => void;
}) {
  // La práctica vive solo en el diálogo. No usa el portapapeles ni el estado del alumno.
  const [portal, verPortal] = useState<"inicio" | "consulta" | null>(mostrarPortal ? "inicio" : null);
  const [paso, ir] = useState(pasoInicial);
  const [pegado, pegar] = useState(pasoInicial > 0);
  const [dia, elegirDia] = useState(pasoInicial > 1 ? "MAR" : "");
  const [opcion, elegirOpcion] = useState(0);
  const encabezado = useRef<HTMLHeadingElement>(null);
  const fin = paso === pasos.length;

  useEffect(() => {
    const titulo = encabezado.current;
    if (!titulo) return;
    const dialogo = titulo.closest("dialog");
    if (dialogo) dialogo.scrollTop = 0;
    titulo.focus({ preventScroll: true });
  }, [paso, portal]);

  function reiniciar() {
    pegar(false);
    elegirDia("");
    elegirOpcion(0);
    ir(0);
  }

  return (
    <Modal titulo={portal ? "Cómo copiar tu oferta" : "Guía paso a paso"} onCerrar={onCerrar} ancho="max-w-xl">
      {portal ? (
        <div className="space-y-4 text-sm leading-6 text-muted">
          <h3 ref={encabezado} tabIndex={-1} className="sr-only">Instrucciones para el portal UPAO</h3>
          <section>
            <h3 className="font-bold text-foreground">1. Abre tu oferta académica</h3>
            <p>Busca tus cursos en el portal UPAO. En el menú <strong>Por página</strong>, cambia de 10 a <strong>50</strong> para ver más secciones.</p>
            <Image unoptimized src="/guia/guia_1.png" alt="Menú Por página con 10 filas seleccionadas" width={136} height={39} className="mt-2 rounded-lg border border-line" />
          </section>
          <section>
            <h3 className="font-bold text-foreground">2. Copia la tabla completa</h3>
            <p>En tu celular, mantén pulsado el texto, selecciona todo y toca <strong>Copiar</strong>. En una computadora usa Ctrl + A y Ctrl + C. En Mac usa ⌘ + A y ⌘ + C.</p>
            <a href="/guia/guia_2.png" target="_blank" rel="noopener noreferrer" title="Ampliar captura en otra pestaña">
              <Image unoptimized src="/guia/guia_2.png" alt="Ejemplo de la tabla seleccionada en el portal" width={1024} height={444} className="mt-3 w-full cursor-zoom-in rounded-lg border border-line" />
            </a>
          </section>
          <section>
            <h3 className="font-bold text-foreground">3. Pega el texto en Horatriz</h3>
            <p>Vuelve a <strong>Pegar texto</strong>, pega la tabla y pulsa <strong>Detectar cursos</strong>. Si hay más páginas, usa <strong>Añadir cursos</strong> en la revisión para incluirlas una por una.</p>
          </section>
          <div className="flex flex-wrap justify-between gap-2">
            <Btn variant="secondary" onClick={() => verPortal(null)}>
              <GraduationCap size={18} /> {portal === "inicio" ? "Practicar con un ejemplo" : "Volver a la guía"}
            </Btn>
            <Btn onClick={onCerrar}>Entendido</Btn>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-sm leading-6 text-muted sm:space-y-4">
          {!fin && (
            <>
              <nav className="segmented" aria-label="Pasos de la guía">
                {pasos.map((nombre, i) => (
                  <button key={nombre} type="button" aria-pressed={paso === i}
                    aria-current={paso === i ? "step" : undefined} onClick={() => ir(i)}>
                    <span className="max-[420px]:hidden">{i + 1}.</span> {nombre}
                  </button>
                ))}
              </nav>
              <p className="flex items-center gap-2 rounded-xl bg-soft px-3 py-2 text-xs leading-5 font-semibold text-accent">
                <GraduationCap size={20} className="shrink-0" /> Practica sin cambiar tus datos.
              </p>
            </>
          )}
          {fin && <CircleCheck size={48} className="mx-auto text-emerald-600 dark:text-emerald-400" />}
          <div className={fin ? "text-center" : ""}>
            <h3 ref={encabezado} tabIndex={-1} className="text-lg leading-6 font-extrabold tracking-tight text-foreground focus-visible:outline-none">
              <span className="sr-only">{!fin && `Paso ${paso + 1} de 3. `}</span>{titulos[paso]}
            </h3>
            {paso === 0 && (
              <>
                <p className="mt-2">Tu oferta académica es la lista de cursos, secciones y horarios de tu universidad. Pega la tabla del portal, sube un archivo o usa una foto.</p>
                <button type="button" className="link-action mt-1 px-0 text-left" onClick={() => verPortal("consulta")}>
                  <BookOpen size={17} className="shrink-0" /> ¿Cómo copio la tabla de UPAO?
                </button>
              </>
            )}
            {paso === 1 && <p className="mt-2">En <strong>Por revisar</strong>, abre cada curso y compara los datos con el portal. Aquí falta el día de Física. Elige <strong>Martes</strong> para completar la clase.</p>}
            {paso === 2 && <p className="mt-2">Cálculo tiene dos secciones. Usa las flechas para comparar a qué hora entrarías y cuánto tiempo tendrías entre clases.</p>}
            {fin && <p className="mt-2">Elegiste la opción {opcion + 1} del ejemplo. Esta práctica no se guardó. Ahora puedes hacerlo con tus cursos.</p>}
          </div>

          {paso === 0 && (
            <>
              <div aria-live="polite" className="rounded-xl border border-line bg-field p-4">
                {pegado ? (
                  <table className="w-full text-left text-xs leading-5 tabular-nums">
                    <caption className="mb-2 text-left font-semibold text-accent">Tabla de ejemplo pegada</caption>
                    <thead>
                      <tr><th scope="col">Curso</th><th scope="col">Día</th><th scope="col" className="text-right">Hora</th></tr>
                    </thead>
                    <tbody>
                      {secciones.map(({ nombre, hora }) => (
                        <tr key={hora}>
                          <td>{nombre}</td><td>Mar</td><td className="text-right">{hora}</td>
                        </tr>
                      ))}
                      <tr><td>Física</td><td>Falta</td><td className="text-right">10:00 – 12:00</td></tr>
                    </tbody>
                  </table>
                ) : (
                  <p className="py-3 text-center">Pulsa <strong>Pegar ejemplo</strong> para probar con dos cursos sin abrir el portal.</p>
                )}
              </div>
              <Btn className="w-full" onClick={() => pegado ? ir(1) : pegar(true)}>
                {pegado ? <>Detectar cursos <ArrowRight size={18} /></> : <><ClipboardPaste size={18} /> Pegar ejemplo</>}
              </Btn>
            </>
          )}

          {paso === 1 && (
            <>
              <div className="space-y-3 rounded-xl border border-line bg-field p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-foreground">Física</strong><span className="text-xs font-semibold">10:00 – 12:00</span>
                </div>
                <label className="block font-semibold">Día de clase
                  <select className={inputCls() + " mt-1 bg-surface"} aria-describedby="ayuda-dia" value={dia} onChange={(e) => elegirDia(e.target.value)}>
                    <option value="">Elegir día</option>
                    {DIAS.map((d) => <option key={d} value={d}>{DIA_LABEL[d]}</option>)}
                  </select>
                </label>
                <p role="status" id="ayuda-dia" className="text-xs font-semibold">
                  {dia === "MAR" ? <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><Check size={16} /> ¡Listo! Las tres clases tienen día y hora.</span>
                    : dia ? "En este ejemplo, Física se dicta el martes. Prueba otra vez." : "Falta el día de la clase."}
                </p>
              </div>
              <p>Si tienes más páginas del portal, usa <strong>Añadir cursos</strong> antes de continuar.</p>
            </>
          )}

          {paso === 2 && (
            <>
              <div className="rounded-xl border border-line bg-field p-3">
                <div className="flex items-center justify-between gap-2">
                  <button type="button" className="icon-action border border-line bg-surface disabled:opacity-35" aria-label="Horario anterior" disabled={opcion === 0} onClick={() => elegirOpcion(0)}><ChevronLeft size={18} /></button>
                  <strong className="text-foreground">Opción {opcion + 1} de 2</strong>
                  <button type="button" className="icon-action border border-line bg-surface disabled:opacity-35" aria-label="Siguiente horario" disabled={opcion === 1} onClick={() => elegirOpcion(1)}><ChevronRight size={18} /></button>
                </div>
                <div aria-live="polite" className="mt-3 space-y-2 text-xs font-semibold">
                  <p>Martes · {opcion === 0 ? "Clases seguidas" : "2 horas libres entre clases"}</p>
                  <div className={`flex gap-2 ${opcion === 0 ? "flex-col" : "flex-col-reverse"}`}>
                    <div className="flex justify-between rounded-lg border-l-4 border-indigo-400 bg-soft p-3 text-accent"><strong>{secciones[opcion].nombre}</strong>{secciones[opcion].hora}</div>
                    <div className="flex justify-between rounded-lg border-l-4 border-teal-400 bg-teal-50 p-3 text-teal-900 dark:bg-teal-950 dark:text-teal-100"><strong>Física</strong>10:00 – 12:00</div>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <details>
                  <summary className="font-bold text-accent">¿Cómo elijo cursos y docentes?</summary>
                  <p className="mt-2">En el celular, entra en <strong>Ajustes</strong>. En la computadora, usa el panel lateral. En <strong>Cursos</strong>, marca los que quieres llevar y abre los ajustes de cada uno para elegir docente o fijar una sección.</p>
                  <p className="mt-2">En <strong>Preferencias</strong>, indica qué te importa. Un puntaje más alto significa que el horario se ajusta mejor a esas preferencias.</p>
                </details>
                <details>
                  <summary className="font-bold text-accent">¿Qué hago si no hay horarios?</summary>
                  <p className="mt-2">Verifica que haya cursos marcados. Si sus horas se cruzan, prueba otra sección o desmarca un curso. También puedes revisar los días bloqueados en <strong>Preferencias</strong>.</p>
                </details>
              </div>
            </>
          )}

          {(paso === 1 || paso === 2) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Btn variant="ghost" className="px-2" onClick={() => ir(paso - 1)}><ArrowLeft size={16} /> Atrás</Btn>
              <Btn disabled={paso === 1 && dia !== "MAR"} onClick={() => ir(paso + 1)}>
                {paso === 1 ? <>Ver horarios <ArrowRight size={16} /></> : <><Bookmark size={16} /> Guardar horario</>}
              </Btn>
            </div>
          )}
          {fin && (
            <>
              <ul className="space-y-3 rounded-xl bg-field p-4">
                <li>Con <strong>Comparar</strong> puedes ver hasta tres opciones juntas.</li>
                <li>En <strong>Guardar horario</strong>, escribe un nombre y pulsa <strong>Guardar</strong>. Lo encontrarás en <strong>Mis horarios</strong> en este navegador.</li>
                <li>Usa <strong>Descargar PNG</strong> para llevarlo como imagen o <strong>iCal</strong> para añadirlo a tu calendario.</li>
              </ul>
              <Btn className="w-full" onClick={onCerrar}>{["Ir a importar mis cursos", "Volver a la revisión", "Volver a mis opciones"][pasoInicial]} <ArrowRight size={17} /></Btn>
              <button type="button" className="link-action w-full" onClick={reiniciar}><RotateCcw size={15} /> Repetir práctica</button>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
