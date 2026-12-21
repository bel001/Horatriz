import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITIO } from "@/lib/sitio";
import "./globals.css";

const jakarta = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fe" },
    { media: "(prefers-color-scheme: dark)", color: "#101323" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITIO.url),
  title: {
    default: "Horatriz · Generador de horarios UPAO y universitarios sin cruces",
    template: "%s · Horatriz",
  },
  description: SITIO.descripcion,
  applicationName: SITIO.nombre,
  category: "education",
  // Google no usa esta etiqueta para posicionar, pero otros buscadores sí la leen.
  keywords: [
    "generador de horarios UPAO",
    "armar horario UPAO",
    "horario UPAO matrícula",
    "generador de horarios universitarios",
    "horario universitario sin cruces",
    "planificador de horarios universidad",
    "simulador de horario universitario",
    "horario con amigos",
    "Horatriz",
  ],
  authors: [{ name: "Horatriz" }],
  creator: "Horatriz",
  publisher: "Horatriz",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Horatriz · Arma tu horario universitario sin cruces",
    description:
      "Pega tu oferta académica y obtén en segundos horarios sin cruces ni horas muertas. Gratis y también con tus amigos.",
    url: "/",
    siteName: SITIO.nombre,
    locale: "es_PE",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Horatriz - Generador de Horarios Universitarios",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Horatriz · Generador de horarios universitarios sin cruces",
    description:
      "Pega tu oferta académica y obtén horarios sin cruces ni horas muertas. Gratis.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "CfUsVkrx4_vci3jprwAB1ITx8F4LU7YelD6W4kqkJ9k",
  },
};

const temaScript = `(function(){try{var t=localStorage.getItem("horatriz-theme");var d=t?t==="dark":false;if(d)document.documentElement.classList.add("dark");else document.documentElement.classList.remove("dark");}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${jakarta.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        {children}
      </body>
    </html>
  );
}
