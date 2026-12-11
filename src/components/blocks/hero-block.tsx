import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AuthButton } from "@/features/auth/components/auth-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Props {
  isLoggedIn: boolean;
  tagline?: string;
}

export function HeroBlock({ isLoggedIn, tagline }: Props) {
  return (
    <section
      id="home"
      className="mx-auto grid max-w-5xl items-center gap-8 px-4 pt-8 pb-12 md:grid-cols-2 md:py-16"
    >
      <div className="space-y-5 text-center md:text-left">
        <Badge className="border-0 bg-orange-100 px-3.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100">
          Servicio Privado · Reserva Confirmada
        </Badge>

        <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-4xl md:text-5xl">
          {tagline || (
            <>
              Tu conductor privado,{" "}
              <span className="text-orange-600">puntual y asegurado</span>
            </>
          )}
        </h1>

        <p className="mx-auto max-w-lg text-base text-slate-600 sm:text-lg md:mx-0">
          Olvídate de esperar o coordinar por mensajes interminables. Elige tu
          horario disponible, recibe confirmación directa de tu chofer y llévalo
          agendado en tu Google Calendar.
        </p>

        <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row md:justify-start">
          {isLoggedIn ? (
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-orange-600 px-7 text-base font-semibold text-white hover:bg-orange-700"
            >
              <Link href="/book">
                Reservar mi espacio
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <AuthButton
              isLoggedIn={false}
              label="Reservar con Google"
              redirectNext="/book"
              size="lg"
              className="h-12 rounded-full bg-orange-600 px-7 text-base font-semibold text-white hover:bg-orange-700"
            />
          )}

          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-12 rounded-full px-6 text-base font-medium"
          >
            <a href="#workflow">Cómo funciona</a>
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <img
          src="/images/hero-driver.svg"
          alt="Conductor privado de Mi Chofer junto a sedán ejecutivo"
          className="h-auto w-full rounded-3xl drop-shadow-sm"
        />
      </div>
    </section>
  );
}
