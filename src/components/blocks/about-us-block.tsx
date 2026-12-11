import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  CalendarCheck2,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AuthButton } from "@/features/auth/components/auth-button";
import type { PublicBusiness } from "@/features/business/types";

interface Props {
  business: PublicBusiness;
  isLoggedIn: boolean;
}

const STATS = [
  {
    icon: Clock,
    value: "100%",
    line1: "Puntualidad",
    line2: "garantizada",
  },
  {
    icon: ShieldCheck,
    value: "Directo",
    line1: "Chofer",
    line2: "dedicado",
  },
  {
    icon: CalendarCheck2,
    value: "1 min",
    line1: "Reserva",
    line2: "automatizada",
  },
  {
    icon: Award,
    value: "5.0",
    line1: "Calidad",
    line2: "ejecutiva",
  },
];

export function AboutUsBlock({ business, isLoggedIn }: Props) {
  const { metadata } = business;

  return (
    <section
      id="about-us"
      className="relative overflow-hidden py-14 pb-20 before:absolute before:inset-0 before:-z-10 before:skew-y-2 before:bg-slate-100/90 sm:py-20 lg:pb-36"
    >
      <div className="mx-auto max-w-5xl px-4">
        {/* Cabecera centrada en 1 columna */}
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center space-y-4 text-center sm:mb-14">
          <Badge
            variant="outline"
            className="border-orange-200 bg-white px-3.5 py-1 text-xs font-semibold text-orange-700"
          >
            Sobre Nosotros
          </Badge>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            Atención privada directa, sin intermediarios
          </h2>

          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            {metadata.description ||
              "En Mi Chofer cada traslado se planifica con precisión. Brindamos un servicio exclusivo con un único conductor de confianza para tus viajes al aeropuerto, citas corporativas y traslados por hora."}
          </p>

          {metadata.coverage_area && (
            <p className="text-xs font-semibold tracking-wide text-orange-600 uppercase">
              Cobertura: {metadata.coverage_area}
            </p>
          )}

          <div className="pt-2">
            {isLoggedIn ? (
              <Button
                asChild
                size="lg"
                className="group relative h-12 w-fit overflow-hidden rounded-full bg-orange-600 px-7 text-base font-semibold text-white before:absolute before:inset-0 before:rounded-[inherit] before:bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.45)_50%,transparent_75%,transparent_100%)] before:bg-[length:250%_250%,100%_100%] before:bg-[position:200%_0,0_0] before:bg-no-repeat before:transition-[background-position_0s_ease] before:duration-1000 hover:bg-orange-700 hover:before:bg-[position:-100%_0,0_0]"
              >
                <Link href="/book">
                  Apartar mi traslado
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </Button>
            ) : (
              <AuthButton
                isLoggedIn={false}
                label="Apartar con Google"
                redirectNext="/book"
                size="lg"
                className="h-12 rounded-full bg-orange-600 px-7 text-base font-semibold text-white hover:bg-orange-700"
              />
            )}
          </div>
        </div>

        {/* Imagen 16:9 + Tarjeta de estadísticas superpuesta */}
        <div className="relative mx-auto w-full">
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-900 shadow-sm">
            <img
              src="/images/about-us.svg"
              alt="Sobre Mi Chofer · Vehículo y conductor ejecutivo"
              className="aspect-video w-full object-cover"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-md sm:p-8 lg:absolute lg:-bottom-18 lg:left-1/2 lg:mt-0 lg:w-3/4 lg:-translate-x-1/2 lg:grid-cols-4 lg:px-10">
            {STATS.map((stat) => (
              <div
                key={stat.line1}
                className="flex flex-col items-center justify-center gap-2 text-center"
              >
                <div className="flex size-8 items-center justify-center text-orange-600">
                  <stat.icon className="size-7 stroke-[1.75]" />
                </div>
                <span className="text-2xl font-semibold tracking-tight text-slate-900">
                  {stat.value}
                </span>
                <p className="text-sm leading-snug text-slate-500">
                  {stat.line1}
                  <br />
                  {stat.line2}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
