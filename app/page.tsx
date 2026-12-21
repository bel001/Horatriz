import HorariosApp from "@/app/components/HorariosApp";
import { InfoSeo } from "@/app/components/InfoSeo";
import { salasDisponibles } from "@/lib/juntos/supabase";
import { PREGUNTAS, SITIO } from "@/lib/sitio";

const datosEstructurados = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITIO.nombre,
      url: SITIO.url,
      description: SITIO.descripcion,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "es-PE",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "PEN" },
      image: SITIO.url + "/og-image.png",
    },
    {
      "@type": "FAQPage",
      mainEntity: PREGUNTAS.map(({ pregunta, respuesta }) => ({
        "@type": "Question",
        name: pregunta,
        acceptedAnswer: { "@type": "Answer", text: respuesta },
      })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados).replace(/</g, "\\u003c") }} />
      <HorariosApp permitirSalas={salasDisponibles} informacion={<InfoSeo />} />
    </>
  );
}
