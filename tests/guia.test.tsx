// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Guia } from "@/app/components/Guia";

beforeAll(() => {
  // Algunas versiones de jsdom aún no implementan el diálogo nativo.
  const dialogo = HTMLDialogElement.prototype;
  dialogo.showModal ??= function () { this.open = true; };
  dialogo.close ??= function () { this.open = false; };
});

function abrir(pasoInicial = 0, mostrarPortal = false) {
  const user = userEvent.setup();
  const onCerrar = vi.fn();
  render(<Guia pasoInicial={pasoInicial} mostrarPortal={mostrarPortal} onCerrar={onCerrar} />);
  return { user, onCerrar };
}

const boton = (name: string | RegExp) => screen.getByRole("button", { name });

describe("Guía paso a paso", () => {
  it("permite practicar, corregir el día y comparar dos horarios sin guardar el ejemplo", async () => {
    const { user, onCerrar } = abrir();
    const antes = JSON.stringify(localStorage);
    await user.click(boton("Pegar ejemplo"));
    expect(screen.getByRole("table", { name: "Tabla de ejemplo pegada" })).toBeVisible();
    await user.click(boton("Detectar cursos"));
    const dia = screen.getByRole("combobox", { name: "Día de clase" });
    expect(boton("Ver horarios")).toBeDisabled();
    await user.selectOptions(dia, "LUN");
    expect(screen.getByRole("status")).toHaveTextContent(/Prueba otra vez/);
    expect(boton("Ver horarios")).toBeDisabled();
    await user.selectOptions(dia, "MAR");
    await user.click(boton("Ver horarios"));
    expect(screen.getByText(/Clases seguidas/)).toBeVisible();
    await user.click(boton("Siguiente horario"));
    expect(screen.getByText(/2 horas libres/)).toBeVisible();
    await user.click(boton("Guardar horario"));
    expect(screen.getByText(/Elegiste la opción 2/)).toBeVisible();
    expect(JSON.stringify(localStorage)).toBe(antes);
    expect(onCerrar).not.toHaveBeenCalled();
    await user.click(boton("Repetir práctica"));
    expect(boton("Pegar ejemplo")).toBeEnabled();
    await user.click(boton(/Revisar/));
    expect(screen.getByRole("combobox")).toHaveValue("");
  });

  it("abre la ayuda en el paso actual y permite volver a la pantalla de origen", async () => {
    const { user, onCerrar } = abrir(1);
    expect(boton(/Revisar/)).toHaveAttribute("aria-current", "step");
    await user.click(boton(/Horarios/));
    await user.click(boton("Guardar horario"));
    await user.click(boton("Volver a la revisión"));
    expect(onCerrar).toHaveBeenCalledOnce();
  });

  it("ofrece ayuda si no hay horarios y conserva el ejemplo al retroceder", async () => {
    const { user } = abrir(2);
    expect(boton(/Horarios/)).toHaveAttribute("aria-current", "step");
    await user.click(screen.getByText("¿Qué hago si no hay horarios?"));
    expect(screen.getByText(/Verifica que haya cursos marcados/)).toBeVisible();
    await user.click(boton("Atrás"));
    expect(screen.getByRole("combobox")).toHaveValue("MAR");
  });

  it("permite consultar las capturas del portal sin perder el ejemplo", async () => {
    const { user } = abrir(0, true);
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Cómo copiar tu oferta");
    expect(screen.getByRole("link", { name: /tabla seleccionada/ })).toHaveAttribute("href", "/guia/guia_2.png");
    await user.click(boton("Practicar con un ejemplo"));
    await user.click(boton("Pegar ejemplo"));
    await user.click(boton(/Cómo copio/));
    await user.click(boton("Volver a la guía"));
    expect(boton("Detectar cursos")).toBeEnabled();
  });
});
