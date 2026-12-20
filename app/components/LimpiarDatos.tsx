import { Trash2 } from "lucide-react";
import { borrarEstado } from "@/lib/estado";

export function LimpiarDatos() {
  return (
    <button type="button" className="link-action text-rose-600 dark:text-rose-300" onClick={() => {
      if (window.confirm("¿Borrar los cursos, preferencias y horarios guardados en este navegador? No podrás recuperarlos.")) {
        borrarEstado();
        window.history.replaceState(null, "", window.location.pathname);
        window.location.reload();
      }
    }}>
      <Trash2 size={16} /> Borrar todos mis datos
    </button>
  );
}
