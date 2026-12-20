import { Check } from "lucide-react";
import type { ReactNode } from "react";

export function Btn({
  children,
  onClick,
  variant = "primary",
  disabled,
  className = "",
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  const base =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
  const variantes = {
    primary: "bg-[#5052e8] text-white shadow-[0_3px_8px_#4549d924] hover:bg-[#3c3fcc] active:bg-[#3033be]",
    secondary: "border border-line bg-surface hover:bg-soft hover:text-accent",
    ghost: "text-muted hover:bg-soft hover:text-accent",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled ? true : undefined}
      suppressHydrationWarning
      title={title}
      className={`${base} ${variantes[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`panel p-4 ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  color = "zinc",
}: {
  children: ReactNode;
  color?: "zinc" | "emerald" | "amber" | "rose" | "sky";
}) {
  const colores = {
    zinc: "bg-slate-100 text-slate-700 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
    emerald:
      "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
    amber:
      "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
    rose: "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900",
    sky: "bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${colores[color]}`}
    >
      {children}
    </span>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-zinc-300">
      {children}
    </label>
  );
}

export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={1}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-indigo-600"
    />
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer select-none items-start gap-2 text-sm text-slate-800 dark:text-zinc-200 font-medium">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        suppressHydrationWarning
        className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600 focus:ring-emerald-500 dark:border-zinc-700"
      />
      <span>{label}</span>
    </label>
  );
}

export function inputCls(): string {
  return "w-full min-h-10 rounded-lg border border-line bg-field px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted/80 focus:border-accent focus:ring-2 focus:ring-accent/20";
}

export function Paso({ titulo, descripcion }: { titulo: string; descripcion: string; n?: number }) {
  return (
    <div>
      <h1 className="text-[1.7rem] font-extrabold tracking-[-.04em] sm:text-3xl">{titulo}</h1>
      <p className="mt-1.5 text-sm leading-6 text-muted">{descripcion}</p>
    </div>
  );
}

export function Stepper({ paso, puedeRevisar, puedeVer, navegar }: {
  paso: number;
  puedeRevisar: boolean;
  puedeVer: boolean;
  navegar: (paso: number) => void;
}) {
  return (
    <nav aria-label="Progreso del horario" className="mx-auto flex max-w-[550px] items-center justify-center">
      {["Importar", "Revisar", "Horarios"].map((nombre, i) => (
        <div key={nombre} className={i === 0 ? "contents" : "flex flex-1 items-center"}>
          {i > 0 && <span className={`mx-1 h-px flex-1 sm:mx-5 ${paso >= i ? "bg-accent" : "bg-[#c9d0e5] dark:bg-line"}`} />}
          <button type="button" onClick={() => navegar(i)}
            disabled={(i === 1 && !puedeRevisar) || (i === 2 && !puedeVer)}
            aria-current={paso === i ? "step" : undefined}
            className={`flex min-h-10 items-center gap-1.5 rounded-lg text-xs font-bold enabled:hover:text-accent min-[370px]:text-[13px] sm:gap-2.5 sm:text-sm ${i <= paso ? "text-accent" : "text-muted"}`}>
            <span className={`grid size-6 place-items-center rounded-full text-xs font-bold sm:size-7 sm:text-sm ${i <= paso ? "bg-[#5052e8] text-white" : "border border-[#cbd2e5] bg-surface dark:border-line"} ${i === paso ? "ring-4 ring-indigo-500/10" : ""}`}>
              {i < paso ? <Check size={15} strokeWidth={3} /> : i + 1}
            </span>
            {nombre}
          </button>
        </div>
      ))}
    </nav>
  );
}
