"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CalendarPlus, Download, LoaderCircle } from "lucide-react";
import type { HorarioResult } from "@/lib/model";
import { descargarIcs } from "@/lib/ical";
import { gruposDeCurso } from "@/lib/groups";
import { Btn } from "./ui";
import { GridSemana } from "./GridSemana";

export function Exportar({ horario, colores }: { horario: HorarioResult; colores: Record<string, string> }) {
  const [captura, setCaptura] = useState<HorarioResult | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  async function descargar() {
    flushSync(() => setCaptura(horario));
    try {
      const { toPng } = await import("html-to-image");
      await document.fonts.ready;
      if (!ref.current) return;
      const link = document.createElement("a");
      link.href = await toPng(ref.current, { pixelRatio: 2, backgroundColor: "#ffffff" });
      link.download = `horatriz-${horario.score}.png`;
      link.click();
    } catch {
      window.alert("No se pudo descargar la imagen. Prueba otra vez o descarga el calendario.");
    } finally {
      setCaptura(null);
    }
  }

  return (
    <>
      <Btn variant="secondary" onClick={() => descargarIcs(horario, "horatriz.ics")} title="Añadir a tu calendario (.ics)">
        <CalendarPlus size={16} /> iCal
      </Btn>
      <Btn onClick={descargar} disabled={!!captura}>
        {captura ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />} Descargar PNG
      </Btn>
      {captura && (
        <div aria-hidden="true" className="pointer-events-none fixed top-0 left-[-9999px] w-[1280px]">
          <div ref={ref} className="bg-white p-4">
            <GridSemana sesiones={captura.sesiones} colores={colores}
              gruposPorCurso={Object.fromEntries(captura.cuadro.map(({ curso }) => [curso.codigo, gruposDeCurso(curso)]))}
              mostrarHuecos ocultarLleno modoExport />
          </div>
        </div>
      )}
    </>
  );
}
