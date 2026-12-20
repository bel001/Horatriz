"use client";

import { useEffect, useRef, useState } from "react";
import { FileUp, ImagePlus, LoaderCircle } from "lucide-react";
import { leerArchivoComoTexto } from "@/lib/lectorArchivos";
import { leerFoto } from "./OcrUpload";

export function SubirArchivo({ metodo, onTexto, onFoto }: {
  metodo: "texto" | "archivo" | "foto";
  onTexto: (texto: string) => void;
  onFoto: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const tarea = useRef<AbortController | null>(null);
  const tipoTarea = useRef<"foto" | "archivo" | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const foto = metodo === "foto";

  async function leer(file: File, imagen: boolean) {
    if (tarea.current) return;
    if (imagen && !file.type.startsWith("image/")) {
      setError("Elige una imagen JPG, PNG o WebP.");
      return;
    }
    const ctrl = new AbortController();
    tarea.current = ctrl;
    tipoTarea.current = imagen ? "foto" : "archivo";
    setMensaje(imagen ? "Preparando la imagen…" : "Leyendo el archivo…");
    setError("");
    try {
      const valor = imagen ? await leerFoto(file, ctrl.signal, setMensaje) : await leerArchivoComoTexto(file);
      if (!ctrl.signal.aborted) onTexto(valor);
    } catch (err) {
      if (!ctrl.signal.aborted) {
        setError(imagen
          ? "No pudimos leer la foto. Comprueba tu conexión o prueba con una captura más nítida."
          : err instanceof Error ? err.message : "No pudimos abrir el archivo. Intenta pegar la tabla.");
      }
    } finally {
      if (tarea.current === ctrl) {
        tarea.current = null;
        setMensaje("");
      }
    }
  }

  useEffect(() => () => {
    tarea.current?.abort();
    tarea.current = null;
  }, []);

  useEffect(() => {
    function pegar(e: ClipboardEvent) {
      const archivo = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (!archivo || tarea.current || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      onFoto();
      void leer(archivo, true);
    }
    window.addEventListener("paste", pegar);
    return () => window.removeEventListener("paste", pegar);
  });

  // Mantener este componente montado permite pegar una captura desde el área de texto.
  useEffect(() => {
    if (tipoTarea.current === metodo && tarea.current) return;
    tarea.current?.abort();
    tarea.current = null;
    setMensaje("");
    setError("");
  }, [metodo]);

  if (metodo === "texto") return null;
  const Icono = foto ? ImagePlus : FileUp;
  return (
    <div className="flex flex-1 flex-col gap-4">
      <input ref={input} type="file" accept={foto ? "image/*" : ".txt,.csv,.xlsx,.xls,.pdf"} className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0];
          e.target.value = "";
          if (archivo) void leer(archivo, foto);
        }} />
      <button type="button" disabled={!!mensaje} onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const archivo = e.dataTransfer.files[0];
          if (archivo) void leer(archivo, foto);
        }}
        className="flex min-h-56 flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-indigo-300 bg-field p-5 text-center text-sm text-muted hover:bg-soft dark:border-indigo-700">
        {mensaje ? <><LoaderCircle className="animate-spin text-accent" size={32} /><span role="status">{mensaje}</span></> :
          <><Icono size={38} className="text-accent" />
            <strong className="text-base text-accent">{foto ? "Elige una foto o pega una captura" : "Elige o arrastra tu archivo"}</strong>
            <span>{foto ? "JPG, PNG o WebP" : "TXT, CSV, Excel o PDF con texto"}</span></>}
      </button>
      <p className="text-sm text-muted">{foto ? "La primera vez se descargará el lector de texto en español." : "Si usas Excel, coloca los cursos en la primera hoja."}</p>
      {error && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}
