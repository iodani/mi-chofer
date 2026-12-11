"use client";

import { LazyMotion, domAnimation, m } from "motion/react";
import { CalendarSearch, LogIn, ShieldCheck, BellRing } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STEPS = [
  {
    step: "01",
    icon: CalendarSearch,
    title: "Elige fecha y hora disponible",
    desc: "Consulta en tiempo real los espacios libres del conductor según el tipo de traslado que necesitas.",
  },
  {
    step: "02",
    icon: LogIn,
    title: "Ingresa con Google en 1 clic",
    desc: "Sin crear contraseñas nuevas. Completa tu punto de recogida, destino y número de vuelo si aplica.",
  },
  {
    step: "03",
    icon: ShieldCheck,
    title: "Confirmación directa del conductor",
    desc: "Tu horario queda apartado de inmediato mientras el conductor revisa la ruta y aprueba tu solicitud.",
  },
  {
    step: "04",
    icon: BellRing,
    title: "Google Calendar y recordatorios",
    desc: "Apenas se aprueba, el viaje aparece en tu calendario y recibes recordatorios automáticos antes de salir.",
  },
];

export function WorkflowBlock() {
  return (
    <section id="workflow" className="py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-5xl px-4">
        {/* Encabezado estándar */}
        <div className="mx-auto mb-12 flex max-w-2xl flex-col items-center space-y-3 text-center sm:mb-16">
          <Badge
            variant="outline"
            className="border-orange-200 bg-white px-3.5 py-1 text-xs font-semibold text-orange-700"
          >
            Cómo Funciona
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            Reserva tu traslado en 4 pasos
          </h2>
          <p className="text-base text-slate-600 sm:text-lg">
            Un flujo simple, transparente y sin esperas interminables en chats.
          </p>
        </div>

        {/* Timeline vertical animado con scroll */}
        <LazyMotion features={domAnimation}>
          <div className="mx-auto flex max-w-lg flex-col items-center text-center">
            {STEPS.map((item, idx) => {
              const Icon = item.icon;
              const isLast = idx === STEPS.length - 1;

              return (
                <div key={item.step} className="flex flex-col items-center">
                  <m.div
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      type: "spring",
                      stiffness: 180,
                      damping: 22,
                    }}
                    className="flex flex-col items-center"
                  >
                    <div className="relative flex size-22 items-center justify-center rounded-full border-2 border-orange-500/40 bg-orange-50/70 text-orange-600 shadow-xs sm:size-24">
                      <Icon className="size-8 stroke-[1.75]" />
                      <span className="absolute -top-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 font-mono text-xs font-bold text-white shadow-xs">
                        {item.step}
                      </span>
                    </div>

                    <h3 className="mt-4 mb-2 text-xl font-bold text-slate-900 sm:text-2xl">
                      {item.title}
                    </h3>

                    <p className="max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
                      {item.desc}
                    </p>
                  </m.div>

                  {!isLast && (
                    <m.span
                      initial={{ opacity: 0, scaleY: 0 }}
                      whileInView={{ opacity: 1, scaleY: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className="my-5 h-20 w-[2px] origin-top sm:h-24"
                      style={{
                        backgroundImage:
                          "linear-gradient(#F97316 40%, rgba(255, 255, 255, 0) 0%)",
                        backgroundPosition: "left center",
                        backgroundSize: "2px 12px",
                        backgroundRepeat: "repeat-y",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </LazyMotion>
      </div>
    </section>
  );
}
