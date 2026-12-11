"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface TestimonialItem {
  id: number;
  name: string;
  role: string;
  companyOrRoute: string;
  quote: string;
  metric1Value: string;
  metric1Label: string;
  metric1Sub: string;
  metric2Value: string;
  metric2Label: string;
  metric2Sub: string;
  avatarBg: string;
  shirtColor: string;
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 1,
    name: "Carlos Mendoza",
    role: "Director Comercial",
    companyOrRoute: "Traslados Corporativos",
    quote:
      "Reservé mi recogida al aeropuerto en menos de un minuto. Llegó puntual, el sedán impecable y la cita apareció directo en mi Google Calendar.",
    metric1Value: "15 min",
    metric1Label: "Anticipación promedio",
    metric1Sub: "En cada recogida",
    metric2Value: "28+",
    metric2Label: "Viajes completados",
    metric2Sub: "Cliente frecuente",
    avatarBg: "#FFF7ED",
    shirtColor: "#0F172A",
  },
  {
    id: 2,
    name: "Elena Navarro",
    role: "Consultora Financiera",
    companyOrRoute: "Agenda Ejecutiva",
    quote:
      "Viajo cada semana por reuniones y no depender de chats interminables me da tranquilidad. Trato directo y puntualidad absoluta.",
    metric1Value: "100%",
    metric1Label: "Puntualidad confirmada",
    metric1Sub: "Cero retrasos",
    metric2Value: "5.0",
    metric2Label: "Calificación de confort",
    metric2Sub: "Servicio 1 a 1",
    avatarBg: "#F1F5F9",
    shirtColor: "#EA580C",
  },
  {
    id: 3,
    name: "Roberto Salgado",
    role: "Viajero Frecuente",
    companyOrRoute: "Servicio por Horas",
    quote:
      "Contratamos el servicio por horas para varias gestiones en la ciudad. Seguridad total y recordatorios automáticos antes de salir.",
    metric1Value: "1 min",
    metric1Label: "Proceso de reserva",
    metric1Sub: "Con cuenta Google",
    metric2Value: "100%",
    metric2Label: "Disponibilidad real",
    metric2Sub: "Sin dobles reservas",
    avatarBg: "#FFF7ED",
    shirtColor: "#334155",
  },
];

function FlatPortraitSvg({ bg, shirt }: { bg: string; shirt: string }) {
  return (
    <svg viewBox="0 0 240 240" fill="none" className="h-full w-full">
      <rect width="240" height="240" fill={bg} />
      <circle cx="195" cy="45" r="40" fill="#F97316" fillOpacity="0.12" />
      <path
        d="M44 240C44 192 78 164 120 164C162 164 196 192 196 240H44Z"
        fill={shirt}
      />
      <path d="M104 164L120 194L136 164H104Z" fill="#FFFFFF" />
      <path d="M116 174L120 202L124 174H116Z" fill="#F97316" />
      <circle cx="120" cy="108" r="38" fill="#FDBA74" />
      <path
        d="M82 102C82 78 99 64 120 64C141 64 158 78 158 102C150 88 136 82 120 82C104 82 90 88 82 102Z"
        fill="#1E293B"
      />
      <circle cx="107" cy="108" r="3.5" fill="#0F172A" />
      <circle cx="133" cy="108" r="3.5" fill="#0F172A" />
      <path
        d="M109 124C114 130 126 130 131 124"
        stroke="#0F172A"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TestimonialsBlock() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <section id="testimonials" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Encabezado estándar */}
        <div className="mx-auto mb-10 flex max-w-2xl flex-col items-center space-y-3 text-center sm:mb-12">
          <Badge
            variant="outline"
            className="border-orange-200 bg-white px-3.5 py-1 text-xs font-semibold text-orange-700"
          >
            Testimonios
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            La confianza de quienes ya viajan con nosotros
          </h2>
          <p className="text-base text-slate-600 sm:text-lg">
            Experiencias reales de ejecutivos y familias que priorizan su
            tiempo.
          </p>
        </div>

        {/* Carrusel limpio sin tarjeta envolvente */}
        <div className="relative">
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {TESTIMONIALS.map((item) => (
                <div
                  key={item.id}
                  className="min-w-0 shrink-0 grow-0 basis-full px-2 py-4 sm:px-6 lg:px-10"
                >
                  <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3 lg:gap-12">
                    {/* Columna izquierda: Retrato + Nombre */}
                    <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[11rem_1fr] lg:block">
                      <div className="aspect-square max-h-64 w-full overflow-hidden rounded-xl border border-slate-200/70 sm:max-h-none">
                        <FlatPortraitSvg
                          bg={item.avatarBg}
                          shirt={item.shirtColor}
                        />
                      </div>

                      <div className="text-left lg:mt-4">
                        <h3 className="text-base font-semibold text-slate-900">
                          {item.name}
                        </h3>
                        <p className="text-sm text-slate-500">
                          {item.role} - {item.companyOrRoute}
                        </p>
                      </div>
                    </div>

                    {/* Columna derecha: Cita compacta + Métricas grandes alineadas */}
                    <div className="lg:col-span-2">
                      <div className="mb-5 flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className="h-4 w-4 fill-orange-500 text-orange-500"
                            />
                          ))}
                        </div>
                        <span className="text-base font-semibold text-slate-900">
                          {item.companyOrRoute}
                        </span>
                      </div>

                      <blockquote className="text-left font-serif text-lg leading-relaxed font-medium text-slate-900 sm:text-xl [&::after]:content-['\201D'] [&::before]:font-semibold [&::before]:content-['\201C']">
                        {item.quote}
                      </blockquote>

                      <Separator className="my-7 bg-slate-200 lg:my-8" />

                      <div className="grid grid-cols-2 gap-8 pb-12 text-left sm:pb-0">
                        <div className="flex flex-col">
                          <span className="mb-2 text-4xl font-semibold tracking-tight text-slate-900 md:text-5xl">
                            {item.metric1Value}
                          </span>
                          <span className="text-sm font-medium text-slate-900">
                            {item.metric1Label}
                          </span>
                          <span className="text-sm text-slate-500">
                            {item.metric1Sub}
                          </span>
                        </div>

                        <div className="flex flex-col">
                          <span className="mb-2 text-4xl font-semibold tracking-tight text-slate-900 md:text-5xl">
                            {item.metric2Value}
                          </span>
                          <span className="text-sm font-medium text-slate-900">
                            {item.metric2Label}
                          </span>
                          <span className="text-sm text-slate-500">
                            {item.metric2Sub}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Controles flotantes esquina inferior derecha + dots sutiles */}
          <div className="mt-4 flex items-center justify-between px-2 sm:px-6 lg:mt-0 lg:px-10">
            <div className="flex items-center gap-1.5 lg:hidden">
              {TESTIMONIALS.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => emblaApi?.scrollTo(idx)}
                  aria-label={`Testimonio ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    selectedIndex === idx
                      ? "w-6 bg-orange-600"
                      : "w-1.5 bg-slate-300"
                  }`}
                />
              ))}
            </div>

            <div className="ml-auto flex items-center gap-3 lg:absolute lg:right-10 lg:bottom-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => emblaApi?.scrollPrev()}
                className="size-9 rounded-full bg-white shadow-xs"
                aria-label="Testimonio anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => emblaApi?.scrollNext()}
                className="size-9 rounded-full bg-white shadow-xs"
                aria-label="Siguiente testimonio"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
