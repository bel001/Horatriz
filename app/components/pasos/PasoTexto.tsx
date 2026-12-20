"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowRight, BookOpen, Clipboard, ClipboardPaste, FileUp, Image as Foto, Sparkles, X } from "lucide-react";
import { Btn } from "../ui";
import { SubirArchivo } from "../SubirArchivo";

const TEXTO_EJEMPLO = `CURSO           CODIGO    NRC      SECC  TIPO  LIGA   ID LIGA  DIA   HORA          AULA     DOCENTE
Programación    CEMP-112  120123   A     T     12     3001     LUN   07:00-09:00   A-201    JUAN PEREZ
Programación    CEMP-112  120124   A     P     12     3001     MIE   07:00-09:00   A-201    JUAN PEREZ
Programación    CEMP-112  120125   A     L     12     3001     JUE   14:00-16:00   L-105    MARIA LOPEZ
Programación    CEMP-112  120133   B     T     13     3002     LUN   09:00-11:00   A-203    CARLOS RUIZ
Programación    CEMP-112  120134   B     P     13     3002     MIE   09:00-11:00   A-203    CARLOS RUIZ
Programación    CEMP-112  120135   B     L     13     3002     JUE   16:00-18:00   L-107    MARIA LOPEZ
Cálculo II      MATE-201  220111   A     T     5      3007     MAR   08:00-10:00   B-105    LUIS TORRES
Cálculo II      MATE-201  220112   A     P     5      3007     JUE   08:00-10:00   B-105    LUIS TORRES
Cálculo II      MATE-201  220121   B     T     6      3008     VIE   10:00-12:00   B-107    ANA FLORES
Cálculo II      MATE-201  220122   B     P     6      3008     VIE   12:00-14:00   B-107    ANA FLORES
Diseño          INGE-100  330101   A     T     9      3010     MAR   14:00-16:00   NRB-301  PEDRO GARCIA
Diseño          INGE-100  330102   A     L     9      3010     VIE   08:00-10:00   NRB-301  PEDRO GARCIA
Física I        FISICA    440201   A     T     20     3015     LUN   11:00-13:00   C-105    SOFIA MENDOZA
Física I        FISICA    440202   B     T     21     3016     MIE   11:00-13:00   C-110    JORGE VEGA`;


const metodos = [
  { id: "texto", titulo: "Pegar texto", icono: ClipboardPaste },
  { id: "archivo", titulo: "Subir archivo", icono: FileUp },
  { id: "foto", titulo: "Usar foto", icono: Foto },
] as const;
type Metodo = typeof metodos[number]["id"];

export function PasoTexto({ texto, setTexto, onAnalizar, onAyuda, agregando, onCancelar }: {
  texto: string;
  setTexto: (t: string) => void;
  onAnalizar: (t: string) => string | undefined;
  onAyuda: () => void;
  agregando: boolean;
  onCancelar: () => void;
}) {
  const [tab, setTab] = useState<Metodo>("texto");
  const [error, setError] = useState("");
  const campo = useRef<HTMLTextAreaElement>(null);

  function cambiar(metodo: Metodo) {
    setError("");
    setTab(metodo);
  }
  function actualizar(valor: string) {
    cambiar("texto");
    setTexto(valor);
  }
  async function pegar() {
    try {
      const valor = await navigator.clipboard.readText();
      if (!valor.trim()) throw new Error();
      const el = campo.current;
      if (el) {
        actualizar(texto.slice(0, el.selectionStart) + valor + texto.slice(el.selectionEnd));
        el.focus();
      }
    } catch {
      setError("Pega el texto directamente con Ctrl + V o mantén pulsado el recuadro y elige Pegar.");
      campo.current?.focus();
    }
  }

  function detectar(entrada: string) {
    if (entrada !== texto) setTexto(entrada);
    const aviso = onAnalizar(entrada);
    if (aviso) {
      setTab("texto");
      setError(aviso);
      campo.current?.focus();
    }
  }

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1.85fr)_minmax(300px,1fr)] lg:gap-6">
      <section className="panel flex flex-col gap-5 p-4 sm:p-7 lg:gap-6 lg:p-8 [@media(min-width:768px)_and_(max-height:850px)]:gap-4 [@media(min-width:768px)_and_(max-height:850px)]:py-6" aria-label="Importación">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] leading-tight font-extrabold tracking-[-.035em] sm:text-[23px] max-[365px]:text-[16px]">{agregando ? "Añade más cursos" : "Importa tus cursos"}</h2>
          <button type="button" onClick={() => {
            if (!texto.trim() || texto === TEXTO_EJEMPLO || window.confirm("¿Reemplazar el texto del recuadro con el ejemplo?")) actualizar(TEXTO_EJEMPLO);
          }} className="link-action min-h-9 shrink-0 gap-1.5 bg-soft px-2.5 text-xs hover:bg-indigo-100 sm:px-3 sm:text-[13px] dark:hover:bg-indigo-900">
            <Sparkles size={16} /> Usar ejemplo
          </button>
        </div>
        <div role="group" aria-label="Forma de añadir la oferta" className="flex border-b border-line">
          {metodos.map(({ id, titulo, icono: Icono }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => cambiar(id)}
              className={`-mb-px flex flex-1 flex-col items-center justify-center gap-1 border-b-[2.5px] pt-1 pb-3 text-xs font-bold transition-colors hover:text-accent sm:flex-row sm:gap-2 sm:pb-4 sm:text-sm ${tab === id ? "border-accent text-accent" : "border-transparent text-muted"}`}>
              <Icono size={19} />{titulo}
            </button>
          ))}
        </div>
        <SubirArchivo metodo={tab} onTexto={detectar} onFoto={() => cambiar("foto")} />
        {tab === "texto" && (
          <>
            <div className="flex flex-1 flex-col gap-3">
              <label htmlFor="oferta" className="text-sm leading-relaxed font-medium text-muted sm:text-[15px]">
                Copia y pega la tabla completa de tu portal académico.
              </label>
              <div className="flex flex-1 flex-col rounded-xl border border-[#ccd3e6] bg-field transition-shadow focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/10 dark:border-line">
                <textarea id="oferta" ref={campo} autoCapitalize="off" spellCheck={false}
                  className="min-h-28 w-full flex-1 resize-y rounded-t-xl p-4 text-base leading-6 outline-none placeholder:text-[#78849f] focus-visible:outline-none sm:min-h-40 sm:text-sm dark:placeholder:text-muted"
                  placeholder="Pega aquí tu oferta académica…" rows={4}
                  value={texto} onChange={(e) => actualizar(e.target.value)} />
                <div className="flex items-center justify-between gap-1 px-2 pb-2 pr-4">
                  {texto ? (
                    <button type="button" onClick={() => { actualizar(""); campo.current?.focus(); }} className="link-action text-[13px]"><X size={15} />Limpiar</button>
                  ) : (
                    <button type="button" className="link-action min-h-9 gap-1.5 text-xs sm:text-[13px]" onClick={pegar}>
                      <Clipboard size={15} /> Pegar del portapapeles
                    </button>
                  )}
                  <span className="text-[11px] font-medium text-muted max-[380px]:hidden sm:text-xs">{texto.length.toLocaleString("es-PE")} caracteres</span>
                </div>
              </div>
              {error && (
                <div>
                  <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
                  <button type="button" className="link-action px-0" onClick={onAyuda}><BookOpen size={16} /> Cómo copiar la tabla del portal</button>
                </div>
              )}
            </div>
            <Btn onClick={() => detectar(texto)} className="min-h-[52px] w-full text-[15px]">
              Detectar cursos <ArrowRight size={19} />
            </Btn>
          </>
        )}
        {agregando && <Btn variant="ghost" onClick={onCancelar}>Cancelar y volver a mis cursos</Btn>}
      </section>

      <aside className="panel flex flex-col justify-center border-[#dce0fc] bg-linear-to-b from-[#e7eaff] to-[#f2f3ff] px-5 pt-3 pb-5 sm:px-7 sm:pb-6 lg:px-8 dark:border-line dark:from-[#292e59] dark:to-[#1d233a]">
        <Image src="/agenda.svg" alt="" width={360} height={192} unoptimized loading="eager" className="mx-auto mb-3 h-auto w-full max-w-[306px] max-md:max-w-52 md:mb-4 [@media(min-width:768px)_and_(max-height:850px)]:mb-1 [@media(min-width:768px)_and_(max-height:850px)]:max-w-[255px]" />
        <h2 className="text-[19px] font-extrabold tracking-[-.03em] sm:text-xl">¿Cómo copio mi oferta?</h2>
        <ol className="mt-4 space-y-3.5 text-sm leading-[1.6] font-medium text-[#465272] dark:text-muted">
          {[
            <>Entra al <strong>portal UPAO</strong> y abre tu oferta académica.</>,
            <>Elige <strong>50 filas</strong> por página y selecciona toda la tabla.</>,
            <>Copia el contenido y pégalo en Horatriz.</>,
          ].map((paso, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-extrabold text-indigo-700 shadow-[0_1px_3px_#4c4de51f]">{i + 1}</span>
              <span>{paso}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onAyuda} className="link-action mt-5 min-h-11 w-full border border-indigo-200 bg-white/70 hover:bg-white dark:border-line dark:bg-surface">
          <BookOpen size={17} /> Ver guía con imágenes
        </button>
      </aside>
    </div>
  );
}
