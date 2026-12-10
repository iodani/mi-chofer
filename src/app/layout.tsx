import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Outfit, Merriweather, Geist_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "@/components/shared/query-provider";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import "./globals.css";

const outfitSans = Outfit({
  variable: "--font-outfit-sans",
  subsets: ["latin"],
});

const merriweatherSerif = Merriweather({
  weight: ["400", "700"],
  variable: "--font-merriweather-serif",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Mi Chofer · Traslados Privados y Ejecutivos",
    template: "%s | Mi Chofer",
  },
  description:
    "Servicio privado de conductor dedicado para traslados al aeropuerto, citas de negocios y reservas por hora con confirmación directa y agenda en Google Calendar.",
  robots: "index,follow",
  keywords: [
    "Mi Chofer",
    "conductor privado",
    "traslado aeropuerto",
    "transporte ejecutivo",
    "reserva privada",
  ],
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: appUrl,
    siteName: "Mi Chofer",
    title: "Mi Chofer · Tu conductor privado, puntual y asegurado",
    description:
      "Reserva tu espacio en segundos, recibe confirmación directa y llévalo agendado en tu Google Calendar.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mi Chofer · Traslados Privados y Ejecutivos",
    description:
      "Reserva tu traslado ejecutivo en segundos con confirmación directa.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="es"
      className={cn(
        outfitSans.variable,
        merriweatherSerif.variable,
        geistMono.variable,
        "flex min-h-full w-full scroll-smooth antialiased"
      )}
    >
      <body className="flex min-h-full w-full flex-auto flex-col font-sans">
        <QueryProvider>
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
