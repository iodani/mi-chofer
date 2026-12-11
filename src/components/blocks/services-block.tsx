import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthButton } from "@/features/auth/components/auth-button";
import type { PublicService } from "@/features/business/types";

interface Props {
  services: PublicService[];
  isLoggedIn: boolean;
}

function formatPrice(cents: number | null, currency: string | null) {
  if (!cents) return "Consultar";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function getServiceIllustration(name: string, index: number): string {
  const lower = name.toLowerCase();
  if (lower.includes("aeropuerto")) return "/images/services/airport.svg";
  if (lower.includes("hora")) return "/images/services/hourly.svg";
  if (lower.includes("ejecutivo") || lower.includes("negocios")) {
    return "/images/services/executive.svg";
  }
  const fallback = [
    "/images/services/airport.svg",
    "/images/services/executive.svg",
    "/images/services/hourly.svg",
  ];
  return fallback[index % fallback.length];
}

export function ServicesBlock({ services, isLoggedIn }: Props) {
  return (
    <section id="services" className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-5xl px-4">
        {/* Cabecera centrada */}
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center space-y-3 text-center sm:mb-14">
          <Badge
            variant="outline"
            className="border-orange-200 bg-white px-3.5 py-1 text-xs font-semibold text-orange-700"
          >
            Nuestros Servicios
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            Servicios Disponibles
          </h2>
          <p className="text-base text-slate-600 sm:text-lg">
            Atención directa por un conductor dedicado para garantizar
            puntualidad y confort en cada trayecto.
          </p>
        </div>

        {/* Grid de Cards profesionales */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => (
            <Card
              key={service.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-orange-500/15 bg-white pt-0 shadow-none ring-0 transition-colors duration-300 hover:border-orange-500 max-lg:last:col-span-full"
            >
              <div>
                <CardContent className="px-0">
                  <img
                    src={getServiceIllustration(service.name, index)}
                    alt={service.name}
                    className="aspect-video h-48 w-full object-cover"
                  />
                </CardContent>

                <CardHeader className="gap-3 pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="secondary"
                      className="gap-1 font-mono text-xs"
                    >
                      <Clock className="h-3 w-3" />
                      {service.duration_minutes} min
                    </Badge>
                    <span className="text-lg font-bold text-orange-600">
                      {formatPrice(service.price_cents, service.currency)}
                    </span>
                  </div>

                  <CardTitle className="text-xl font-semibold text-slate-900">
                    {service.name}
                  </CardTitle>

                  <CardDescription className="text-sm leading-relaxed text-slate-600 sm:text-base">
                    {service.description}
                  </CardDescription>
                </CardHeader>
              </div>

              <CardContent className="pt-4">
                {isLoggedIn ? (
                  <Button
                    asChild
                    size="lg"
                    className="group rounded-full bg-orange-500/10 px-6 text-sm font-semibold text-orange-700 hover:bg-orange-500/20"
                  >
                    <Link href={`/book?serviceId=${service.id}`}>
                      Reservar este servicio
                      <ArrowRight className="ml-1.5 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                ) : (
                  <AuthButton
                    isLoggedIn={false}
                    label="Reservar con Google"
                    redirectNext={`/book?serviceId=${service.id}`}
                    size="lg"
                    className="rounded-full bg-orange-500/10 px-6 text-sm font-semibold text-orange-700 hover:bg-orange-500/20"
                  />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
