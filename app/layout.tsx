import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const jakarta = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://horatriz.vercel.app"),
  title: "Horatriz - Generador Inteligente de Horarios Universitarios",
  description:
    "Crea y optimiza tu horario universitario sin cruces de forma automática. Simula combinaciones, evita horas muertas y elige a tus profesores preferidos.",
  keywords: [
    "Horatriz",
    "Horarios UPAO",
    "Generador de horarios universitarios",
    "Simulador de horario",
    "Horario universitario sin cruces",
    "Optimizar horario universidad",
    "Armar horario academico",
    "UPAO",
  ],
  authors: [{ name: "Horatriz Team" }],
  creator: "Horatriz",
  publisher: "Horatriz",
  openGraph: {
    title: "Horatriz - Tu Horario Universitario Ideal Sin Cruces",
    description:
      "Genera e inspecciona las mejores combinaciones de horario universitario en segundos. 100% gratis.",
    url: "https://horatriz.vercel.app",
    siteName: "Horatriz",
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
    title: "Horatriz - Generador de Horarios Universitarios",
    description:
      "Genera y optimiza tus horarios universitarios sin cruces de forma automática.",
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
