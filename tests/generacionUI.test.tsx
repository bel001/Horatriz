// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useGeneracion } from "@/lib/hooks/useGeneracion";
import { DEFAULT_PREFERENCIAS } from "@/lib/model";
import { agruparEnCursos } from "@/lib/groups";
import { filaASesion, parseTexto } from "@/lib/parser";

const { cursos } = agruparEnCursos(parseTexto("MAT100 100001 LUN 08:00-09:00").filas.map((f) => filaASesion(f)!));
const seleccion = new Set(["MAT100"]);
const creditos = {};
const docentes = {};
const fijados = {};

function useEjemplo(activo: boolean) {
  return useGeneracion(activo, cursos, seleccion, creditos, DEFAULT_PREFERENCIAS, docentes, fijados);
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("solo inicia la búsqueda al llegar a horarios y descarta respuestas de tareas canceladas", () => {
  vi.useFakeTimers();
  const post = vi.fn();
  const terminar = vi.fn();
  const workers: Trabajo[] = [];
  class Trabajo {
    postMessage = post;
    terminate = terminar;
    onmessage: (e: MessageEvent) => void = () => {};
    constructor() { workers.push(this); }
  }
  vi.stubGlobal("Worker", Trabajo);
  const { result, rerender } = renderHook(useEjemplo, { initialProps: false });
  act(() => vi.advanceTimersByTime(500));
  expect(post).not.toHaveBeenCalled();
  rerender(true);
  act(() => vi.advanceTimersByTime(500));
  expect(post).toHaveBeenCalledOnce();
  expect(result.current.calculando).toBe(true);
  rerender(false);
  expect(terminar).toHaveBeenCalledOnce();
  act(() => workers[0].onmessage(new MessageEvent("message", { data: { type: "SUCCESS", resultado: { horarios: [] } } })));
  expect(result.current.resultado).toBeNull();
  expect(result.current.calculando).toBe(false);
});

it("calcula las opciones aunque el navegador no admita workers", async () => {
  vi.stubGlobal("Worker", undefined);
  const { result } = renderHook(() => useEjemplo(true));
  await waitFor(() => expect(result.current.resultado?.horarios).toHaveLength(1));
  expect(result.current.fallo).toBe(false);
});
