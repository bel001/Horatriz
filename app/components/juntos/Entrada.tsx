import { useRef, useState } from "react";
import { ArrowRight, Check, Copy, DoorOpen, LockKeyhole, MessageCircle, Share2, UserRoundPlus, UsersRound } from "lucide-react";
import { inputCls } from "../ui";
import { Modal } from "../Modal";

export function Entrada({ invitacion, error, ocupado, entrar, onCerrar }: {
  invitacion: string; error: string; ocupado: boolean;
  entrar: (nombre: string, codigo?: string) => void;
  onCerrar: () => void;
}) {
  const [unir, cambiar] = useState(!!invitacion);
  const [nombre, nombrar] = useState("");
  const [codigo, escribir] = useState(invitacion);
  return (
    <Modal titulo="Horatriz Juntos" onCerrar={onCerrar} ancho="max-w-md">
      <div className="mb-5 text-center">
        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-soft text-accent"><UsersRound size={30} /></div>
        <h3 className="text-xl font-extrabold tracking-tight">Encuentren tiempo juntos</h3>
        <p className="mt-2 text-sm leading-6 text-muted">Cada uno elige sus cursos. Horatriz busca descansos en común, aunque estudien carreras distintas.</p>
      </div>
      <div className="segmented mb-5">
        <button type="button" aria-pressed={!unir} onClick={() => cambiar(false)}><UserRoundPlus size={17} /> Crear sala</button>
        <button type="button" aria-pressed={unir} onClick={() => cambiar(true)}><DoorOpen size={17} /> Unirme</button>
      </div>
      <form className="space-y-4 text-sm" onSubmit={e => {
        e.preventDefault();
        if (!ocupado && nombre.trim() && (!unir || codigo.length === 8)) entrar(nombre.trim(), unir ? codigo : undefined);
      }}>
        <label className="block font-bold">Tu nombre o apodo
          <input value={nombre} required maxLength={32} placeholder="Por ejemplo, Andrea" onChange={e => nombrar(e.target.value)} className={inputCls() + " mt-2 font-medium"} />
        </label>
        {unir && <label className="block font-bold">Código de sala
          <input value={codigo} required minLength={8} maxLength={8} autoComplete="off" spellCheck={false} placeholder="8 caracteres"
            onChange={e => escribir(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} className={inputCls() + " mt-2 tracking-wider"} />
        </label>}
        {error && <p role="alert" className="text-rose-600 dark:text-rose-300">{error}</p>}
        <button type="submit" disabled={ocupado || !nombre.trim() || (unir && codigo.length !== 8)}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5052e8] font-bold text-white hover:bg-[#4043c9] disabled:opacity-50">
          {ocupado ? "Conectando…" : unir ? "Entrar a la sala" : "Crear mi sala"} <ArrowRight size={18} />
        </button>
        <p className="flex items-start gap-2 text-xs leading-5 text-muted"><LockKeyhole size={16} className="mt-0.5 shrink-0" />
          Sala para 2 a 8 personas. Solo necesitas un apodo y el código. Tú decides qué compartir.</p>
      </form>
    </Modal>
  );
}

// Copia sin la API del portapapeles, que falta en algunos navegadores internos de apps.
// El campo temporal debe crearse dentro del diálogo: fuera de él la página está inerte.
function copiarConRespaldo(texto: string, dentro: HTMLElement) {
  const campo = document.createElement("textarea");
  campo.value = texto;
  campo.setAttribute("readonly", "");
  campo.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  dentro.appendChild(campo);
  campo.select();
  campo.setSelectionRange(0, texto.length);
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    campo.remove();
  }
}

export function Invitacion({ codigo }: { codigo: string }) {
  const [estado, cambiar] = useState<"" | "copiado" | "manual">("");
  const caja = useRef<HTMLDivElement>(null);
  const enlace = useRef<HTMLInputElement>(null);
  const url = location.origin + "/#sala=" + codigo;
  const mensaje = "Únete a mi sala en Horatriz Juntos para armar nuestros horarios. Código: " + codigo + "\n" + url;

  async function copiar() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      ok = !!caja.current && copiarConRespaldo(url, caja.current);
    }
    if (ok) {
      cambiar("copiado");
      setTimeout(() => cambiar(""), 2500);
    } else {
      // Último recurso: dejar el enlace seleccionado para copiarlo a mano.
      cambiar("manual");
      enlace.current?.focus();
      enlace.current?.select();
    }
  }

  return (
    <div ref={caja} className="space-y-3 rounded-2xl bg-soft px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block text-xs font-bold text-accent">Código de sala</span>
          <strong data-testid="codigo-sala" className="text-xl font-extrabold tracking-[.12em] select-all">{codigo}</strong>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className="link-action bg-surface px-3 text-xs shadow-xs" onClick={copiar}>
            {estado === "copiado" ? <Check size={16} /> : <Copy size={16} />} {estado === "copiado" ? "¡Enlace copiado!" : "Copiar enlace"}
          </button>
          <a href={"https://wa.me/?text=" + encodeURIComponent(mensaje)} target="_blank" rel="noopener noreferrer"
            className="link-action bg-[#1f9d55] px-3 text-xs text-white hover:bg-[#178246] hover:text-white">
            <MessageCircle size={16} /> WhatsApp
          </a>
          {typeof navigator.share === "function" && <button type="button" className="icon-action bg-surface text-accent" aria-label="Compartir invitación"
            onClick={() => navigator.share({ title: "Horatriz Juntos", text: mensaje }).catch(() => {})}><Share2 size={18} /></button>}
        </div>
      </div>
      <label className="block text-xs font-semibold text-muted">Enlace de invitación
        <input ref={enlace} readOnly value={url} onFocus={(e) => e.currentTarget.select()}
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-foreground" />
      </label>
      <p aria-live="polite" className="text-xs leading-5 text-muted">
        {estado === "manual" ? "Tu navegador no permite copiar automáticamente. El enlace quedó seleccionado: mantén pulsado y elige Copiar."
          : estado === "copiado" ? "Pégalo en tu chat. Quien lo abra verá el código listo para entrar."
          : "También pueden entrar con el código desde Armar con amigos › Unirme."}
      </p>
      {["127.0.0.1", "localhost", "[::1]"].includes(location.hostname) &&
        <p className="text-xs leading-5 text-muted">Este enlace apunta a tu computadora. Desde otro dispositivo, ingresa el código en la versión publicada de Horatriz.</p>}
    </div>
  );
}
