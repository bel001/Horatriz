import HorariosApp from "@/app/components/HorariosApp";
import { salasDisponibles } from "@/lib/juntos/supabase";

export default function Home() {
  return <HorariosApp permitirSalas={salasDisponibles} />;
}
