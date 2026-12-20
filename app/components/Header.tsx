import Image from "next/image";
import { Bookmark, CircleHelp } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header({ onInicio, onAyuda, onGuardados, cantidad }: {
  onInicio: () => void;
  onAyuda: () => void;
  onGuardados: () => void;
  cantidad: number;
}) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-[66px] w-full max-w-[1240px] items-center justify-between px-4 sm:h-[76px] sm:px-8">
        <button type="button" onClick={onInicio} aria-label="Horatriz, ir al inicio" className="flex items-center gap-2 rounded-lg text-[22px] font-extrabold tracking-[-.055em] sm:gap-2.5 sm:text-[25px]">
          <Image unoptimized src="/horatriz.svg" alt="" width={40} height={40} className="-mt-1 size-9 sm:size-10" />
          Horatriz
        </button>
        <div className="flex items-center gap-0.5 text-sm sm:gap-3">
          <button type="button" aria-label="Mis horarios" onClick={onGuardados} className="link-action relative text-foreground max-sm:px-2">
            <Bookmark size={19} />
            <span className="max-sm:hidden">Mis horarios</span>
            {cantidad > 0 && <span className="rounded-full bg-soft px-1.5 py-0.5 text-xs text-accent max-sm:absolute max-sm:-top-1 max-sm:-right-1">{cantidad}</span>}
          </button>
          <button type="button" aria-label="Ayuda" onClick={onAyuda} className="link-action text-foreground max-sm:gap-1 max-sm:px-1 max-sm:text-xs">
            <CircleHelp size={19} />
            <span className="max-[350px]:hidden">Ayuda</span>
          </button>
          <span className="mx-1.5 h-6 w-px bg-line" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
