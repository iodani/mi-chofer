import { Clock, MapPin, MessageCircle, PhoneCall } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { BusinessMetadata } from "@/features/business/types";

interface Props {
  businessName: string;
  metadata: BusinessMetadata;
  isOpenNow: boolean;
  todayHoursLabel: string;
  todayShortLabel: string;
}

export function ContactBlock({
  businessName,
  metadata,
  isOpenNow,
  todayHoursLabel,
  todayShortLabel,
}: Props) {
  const whatsappClean = (metadata.whatsapp || "").replace(/[^\d]/g, "");
  const whatsappMessage =
    metadata.whatsapp_prefill ||
    `Hola, me gustaría consultar sobre una reserva de traslado con ${businessName}.`;
  const whatsappHref = whatsappClean
    ? `https://wa.me/${whatsappClean}?text=${encodeURIComponent(whatsappMessage)}`
    : null;

  return (
    <section
      id="contact"
      className="relative overflow-hidden py-14 before:absolute before:inset-0 before:-z-10 before:skew-y-2 before:bg-slate-100/90 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Cabecera centrada */}
        <div className="mx-auto mb-12 flex max-w-2xl flex-col items-center space-y-3 text-center sm:mb-16">
          <Badge
            variant="outline"
            className="border-orange-200 bg-white px-3.5 py-1 text-xs font-semibold text-orange-700"
          >
            Contacto y Horarios
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            Estamos listos para atenderte
          </h2>
          <p className="text-base text-slate-600 sm:text-lg">
            ¿Tienes un vuelo de madrugada, un viaje especial o dudas antes de
            reservar? Escríbenos o consulta nuestra disponibilidad al instante.
          </p>
        </div>

        {/* 2 Columnas proporcionadas */}
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <div className="h-full w-full">
            <img
              src="/images/contact-us.svg"
              alt="Atención al cliente y horarios de Mi Chofer"
              className="h-full max-h-[480px] w-full rounded-3xl object-cover"
            />
          </div>

          <div className="space-y-6">
            <div className="space-y-1.5 text-center lg:text-left">
              <h3 className="text-2xl font-bold text-slate-900">
                Atención directa con tu conductor
              </h3>
              <p className="text-sm text-slate-600 sm:text-base">
                Sin centralitas ni intermediarios. Comunícate por tu canal
                preferido o agenda directo en línea.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* 1. Horario + Estado en vivo */}
              <Card className="rounded-xl border border-slate-200/90 bg-white py-5 shadow-none ring-0 transition-colors duration-300 hover:border-orange-500">
                <CardContent className="flex flex-col items-center justify-start gap-2.5 px-4 py-0 text-center">
                  <Avatar className="size-9 bg-orange-50">
                    <AvatarFallback className="bg-orange-50 text-orange-600">
                      <Clock className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <h4 className="text-base font-semibold text-slate-900">
                      Horario de Atención
                    </h4>
                    <p className="text-xs font-semibold">
                      <span
                        className={
                          isOpenNow ? "text-emerald-600" : "text-red-500"
                        }
                      >
                        ● {isOpenNow ? "Abierto ahora" : "Cerrado ahora"}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      Hoy ({todayShortLabel}): {todayHoursLabel}
                    </p>
                    {metadata.schedule_summary && (
                      <p className="text-[11px] text-slate-500">
                        {metadata.schedule_summary}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* 2. Zona de Cobertura */}
              <Card className="rounded-xl border border-slate-200/90 bg-white py-5 shadow-none ring-0 transition-colors duration-300 hover:border-orange-500">
                <CardContent className="flex flex-col items-center justify-start gap-2.5 px-4 py-0 text-center">
                  <Avatar className="size-9 bg-orange-50">
                    <AvatarFallback className="bg-orange-50 text-orange-600">
                      <MapPin className="size-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <h4 className="text-base font-semibold text-slate-900">
                      Zona de Cobertura
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {metadata.coverage_area ||
                        "Ciudad, Aeropuertos y Zonas Corporativas"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* 3. WhatsApp Directo (misma estructura compacta y alineada) */}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block h-full"
                >
                  <Card className="h-full rounded-xl border border-slate-200/90 bg-white py-5 shadow-none ring-0 transition-colors duration-300 hover:border-orange-500">
                    <CardContent className="flex flex-col items-center justify-start gap-2.5 px-4 py-0 text-center">
                      <Avatar className="size-9 bg-orange-50">
                        <AvatarFallback className="bg-orange-50 text-orange-600">
                          <MessageCircle className="size-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1">
                        <h4 className="text-base font-semibold text-slate-900">
                          WhatsApp Directo
                        </h4>
                        <p className="text-xs text-slate-600">
                          {metadata.phone || "Atención inmediata"}
                        </p>
                        <p className="text-xs font-medium text-orange-600">
                          Iniciar conversación
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              )}

              {/* 4. Línea Directa */}
              {(metadata.phone || metadata.email) && (
                <Card className="rounded-xl border border-slate-200/90 bg-white py-5 shadow-none ring-0 transition-colors duration-300 hover:border-orange-500">
                  <CardContent className="flex flex-col items-center justify-start gap-2.5 px-4 py-0 text-center">
                    <Avatar className="size-9 bg-orange-50">
                      <AvatarFallback className="bg-orange-50 text-orange-600">
                        <PhoneCall className="size-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-1">
                      <h4 className="text-base font-semibold text-slate-900">
                        Línea Directa
                      </h4>
                      {metadata.phone && (
                        <a
                          href={`tel:${metadata.phone}`}
                          className="block text-xs text-slate-600 hover:text-orange-600"
                        >
                          {metadata.phone}
                        </a>
                      )}
                      {metadata.email && (
                        <a
                          href={`mailto:${metadata.email}`}
                          className="block text-xs text-slate-600 hover:text-orange-600"
                        >
                          {metadata.email}
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
