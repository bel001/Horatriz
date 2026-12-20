import { describe, expect, it } from "vitest";
import { construirSala, generarCodigo, presencias, validarIngreso, type Presencia } from "@/lib/juntos/sala";
import { inicial } from "@/lib/juntos/modelo";

const persona = (id: string, desde: number, extra: Partial<Presencia> = {}): Presencia => ({
  id, nombre: id, desde, opciones: [], version: 0, voto: null, votoRevision: -1, reglas: inicial, ...extra,
});
const acceso = (id: string, nombre = id) => ({ codigo: "ABCDEFGH", id, nombre, desde: 99 });

describe("Salas con Supabase Realtime", () => {
  it("ordena por llegada, quita duplicados de una reconexión e ignora datos ajenos al formato", () => {
    const lista = presencias({
      b: [persona("b", 20)],
      a: [persona("a", 10, { version: 1 }), persona("a", 10, { version: 2, nombre: "Ana" })],
      x: [{ hola: 1 }],
    });
    expect(lista.map((p) => [p.id, p.nombre])).toEqual([["a", "Ana"], ["b", "b"]]);
  });

  it("toma el objetivo del organizador y anula los votos de una revisión anterior", () => {
    const almuerzo = { ...inicial, objetivo: "almuerzo" as const };
    const base = [persona("a", 1, { reglas: almuerzo }), persona("b", 2)];
    const sala = construirSala("ABCDEFGH", base, 1);
    expect(sala.reglas.objetivo).toBe("almuerzo");
    const votada = construirSala("ABCDEFGH", [base[0], { ...base[1], voto: 1, votoRevision: sala.revision }], 2);
    expect(votada.revision).toBe(sala.revision);
    expect(votada.miembros[1].voto).toBe(1);
    const cambiada = construirSala("ABCDEFGH", [{ ...base[0], version: 1 }, { ...base[1], voto: 1, votoRevision: sala.revision }], 3);
    expect(cambiada.revision).not.toBe(sala.revision);
    expect(cambiada.miembros[1].voto).toBeNull();
  });

  it("hereda la organización y el objetivo cuando se va el primero", () => {
    const estudio = { ...inicial, objetivo: "estudio" as const };
    const sala = construirSala("ABCDEFGH", [persona("b", 2, { reglas: estudio })], 1);
    expect(sala.miembros[0].id).toBe("b");
    expect(sala.reglas.objetivo).toBe("estudio");
  });

  it("valida la existencia de la sala, el cupo y los nombres repetidos", () => {
    expect(validarIngreso([], acceso("z"), "unir")).toMatch(/No encontramos/);
    expect(validarIngreso([], acceso("z"), "volver")).toBe("");
    expect(validarIngreso([persona("a", 1)], acceso("z"), "crear")).toMatch(/en uso/);
    expect(validarIngreso([persona("ana", 1)], acceso("z", " ANA "), "unir")).toMatch(/nombre/);
    expect(validarIngreso([persona("z", 1)], acceso("z"), "volver")).toBe("");
    const llena = Array.from({ length: 8 }, (_, i) => persona(String(i), i));
    expect(validarIngreso(llena, acceso("z"), "unir")).toMatch(/8 participantes/);
  });

  it("genera códigos de 8 caracteres sin letras confusas", () => {
    for (let i = 0; i < 50; i++) expect(generarCodigo()).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
  });
});
