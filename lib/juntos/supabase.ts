import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const salasDisponibles = Boolean(url && clave);

let cliente: SupabaseClient | undefined;

// Horatriz Juntos solo usa canales de Realtime. No inicia sesión ni guarda datos en tablas.
export function supabase() {
  if (!url || !clave) throw new Error("Faltan las variables de Supabase.");
  return (cliente ??= createClient(url, clave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }));
}
