import { ShieldCheck } from "lucide-react";

export function Footer({ enSala }: { enSala: boolean }) {
  return (
    <footer className="flex items-center justify-center gap-2 px-4 pt-6 pb-9 text-center text-[13px] font-medium text-muted">
      <ShieldCheck size={17} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
      {enSala ? "Tú decides qué datos compartir con tu sala." : "Tu horario individual se calcula en tu dispositivo."}
    </footer>
  );
}
