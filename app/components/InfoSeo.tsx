import { CalendarCheck, ClipboardPaste, ListChecks, Sparkles, UsersRound } from "lucide-react";
import { PREGUNTAS } from "@/lib/sitio";

const pasos = [
  { icono: ClipboardPaste, titulo: "Pega tu oferta académica", texto: "Copia la tabla de cursos del portal de la UPAO o de tu universidad. También puedes subir un Excel, un PDF o una foto." },
  { icono: ListChecks, titulo: "Revisa tus cursos", texto: "Horatriz detecta curso, sección, NRC, día, hora y docente. Corrige lo que falte antes de continuar." },
  { icono: CalendarCheck, titulo: "Elige tu horario sin cruces", texto: "Compara las mejores combinaciones según tus preferencias y descárgala como imagen o calendario." },
];

const ventajas = [
  "Horarios sin cruces generados automáticamente",
  "Menos horas muertas entre clases",
  "Elige docente y fija secciones por curso",
  "Bloquea horas para trabajo, deporte o transporte",
  "Compara hasta tres opciones lado a lado",
  "Descarga en PNG o añade a Google Calendar con iCal",
];

// Contenido estático indexable. Explica la herramienta a quien llega desde un buscador.
export function InfoSeo() {
  return (
    <section aria-labelledby="como-funciona" className="mx-auto mt-14 w-full max-w-[1112px] space-y-12 px-4 sm:px-6">
      <div>
        <h2 id="como-funciona" className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl">
          Cómo armar tu horario universitario en 3 pasos
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-sm leading-6 text-muted sm:text-base">
          Horatriz es un generador de horarios gratuito para estudiantes de la UPAO y de otras universidades.
          Prueba todas las combinaciones de secciones por ti y te muestra solo las que no se cruzan.
        </p>
        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          {pasos.map(({ icono: Icono, titulo, texto }, i) => (
            <li key={titulo} className="panel p-5">
              <span className="mb-3 grid size-10 place-items-center rounded-xl bg-soft text-accent"><Icono size={21} /></span>
              <h3 className="font-extrabold"><span className="text-accent">{i + 1}.</span> {titulo}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted">{texto}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="panel p-6">
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight"><Sparkles size={20} className="text-accent" /> Un horario hecho a tu medida</h2>
          <ul className="mt-4 space-y-2.5 text-sm leading-6 text-muted">
            {ventajas.map((v) => <li key={v} className="flex gap-2"><span aria-hidden="true" className="text-emerald-600">✓</span>{v}</li>)}
          </ul>
        </div>
        <div className="panel p-6">
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight"><UsersRound size={20} className="text-accent" /> Horatriz Juntos: horario con amigos</h2>
          <p className="mt-4 text-sm leading-6 text-muted">
            ¿Estudian carreras distintas pero quieren almorzar, estudiar o verse entre clases? Crea una sala, comparte el código
            por WhatsApp y Horatriz buscará las secciones que les dejan más tiempo libre en común. Cada uno elige qué compartir
            y vota por el plan que prefiere.
          </p>
        </div>
      </div>

      <div>
        <h2 className="text-center text-2xl font-extrabold tracking-tight">Preguntas frecuentes</h2>
        <div className="mx-auto mt-6 max-w-3xl space-y-2">
          {PREGUNTAS.map(({ pregunta, respuesta }) => (
            <details key={pregunta} className="panel group p-0">
              <summary className="flex min-h-12 items-center justify-between gap-3 px-5 py-3 font-bold">
                <h3>{pregunta}</h3>
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <p className="px-5 pb-4 text-sm leading-6 text-muted">{respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
