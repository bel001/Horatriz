"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function alternar() {
    const oscuro = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("horatriz-theme", oscuro ? "dark" : "light");
    } catch {
      // El tema sigue disponible en esta página si el navegador bloquea el guardado.
    }
  }
  return (
    <button type="button" aria-label="Cambiar tema claro u oscuro" onClick={alternar} className="icon-action text-foreground">
      <Moon size={20} className="dark:hidden" />
      <Sun size={20} className="hidden dark:block" />
    </button>
  );
}
