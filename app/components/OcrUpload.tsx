import { OCR_DESCARGA_MENSAJES, limpiarTextoOcr } from "@/lib/ocr";

const MAX_DIMENSION = 2400;

async function preprocesarImagen(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen"));
      el.src = url;
    });
    const escala = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * escala));
    const h = Math.max(1, Math.round(img.height * escala));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas no disponible");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const datos = ctx.getImageData(0, 0, w, h);
    const d = datos.data;
    const contraste = 1.35;
    const bias = 128 * (1 - contraste);
    for (let i = 0; i < d.length; i += 4) {
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = g * contraste + bias;
      d[i] = d[i + 1] = d[i + 2] = Math.min(255, Math.max(0, v));
    }
    ctx.putImageData(datos, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}


export async function leerFoto(file: File, signal: AbortSignal, informar: (estado: string) => void) {
  const canvas = await preprocesarImagen(file);
  const T = await import("tesseract.js");
  signal.throwIfAborted();
  const worker = await T.createWorker("spa", T.OEM.DEFAULT, {
    logger: ({ status, progress }) => {
      if (signal.aborted) return;
      const mensaje = OCR_DESCARGA_MENSAJES[status];
      if (mensaje) informar(mensaje + " " + Math.round(progress * 100) + "%");
    },
    errorHandler: () => { /* El rechazo se maneja en SubirArchivo. */ },
  });
  const detener = () => { void worker.terminate(); };
  signal.addEventListener("abort", detener);
  try {
    signal.throwIfAborted();
    const { data } = await worker.recognize(canvas);
    return limpiarTextoOcr(data.text);
  } finally {
    signal.removeEventListener("abort", detener);
    await worker.terminate();
  }
}
