"use client";

import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({ titulo, onCerrar, children, ancho = "max-w-xl" }: {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  ancho?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Cerrar antes de retirar el nodo permite devolver el foco al botón de origen.
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={onCerrar}
      onClick={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] rounded-3xl bg-surface text-foreground shadow-xl ${ancho}`}>
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <h2 id={id} className="text-xl font-extrabold tracking-tight wrap-anywhere">{titulo}</h2>
        <button type="button" className="icon-action" onClick={onCerrar} aria-label="Cerrar"><X size={21} /></button>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </dialog>
  );
}
