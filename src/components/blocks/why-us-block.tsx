import { ShieldCheck, Clock, Sparkles, CalendarCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Seguridad y Confianza",
    desc: "Trato directo con tu mismo conductor en cada viaje, sin rotaciones ni desconocidos.",
    highlights: ["Conductor verificado 1 a 1", "Vehículo asegurado"],
  },
  {
    icon: Clock,
    title: "Puntualidad Garantizada",
    desc: "Bloqueamos margen entre reservas para estar siempre listos antes de tu hora.",
    highlights: ["Control de horarios", "Seguimiento de vuelos"],
  },
  {
    icon: Sparkles,
    title: "Confort Ejecutivo",
    desc: "Sedán impecable y silencioso pensado para descansar o trabajar en el camino.",
    highlights: ["Cabina climatizada", "Amplio equipaje"],
  },
  {
    icon: CalendarCheck,
    title: "Agenda Automatizada",
    desc: "Confirmación directa sin llamadas largas y todo sincronizado en tu calendario.",
    highlights: ["Google Calendar incluido", "Recordatorios automáticos"],
  },
];

export function WhyUsBlock() {
  return (
    <section id="why-us" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl space-y-14 px-4 sm:px-6">
        {/* Encabezado estándar */}
        <div className="mx-auto flex max-w-2xl flex-col items-center space-y-3 text-center">
          <Badge
            variant="outline"
            className="border-orange-200 bg-white px-3.5 py-1 text-xs font-semibold text-orange-700"
          >
            Nuestros Pilares
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
            ¿Por qué viajar con Mi Chofer?
          </h2>
          <p className="text-base text-slate-600 sm:text-lg">
            Diseñado para ejecutivos, viajeros frecuentes y familias que valoran
            su tiempo y tranquilidad.
          </p>
        </div>

        {/* 4 Columnas limpias con círculo interactivo */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="group space-y-5 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-600 transition-colors duration-300 group-hover:bg-orange-600 group-hover:text-white">
                  <Icon className="h-7 w-7 stroke-[1.75]" />
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>

                <div className="space-y-1">
                  {item.highlights.map((h) => (
                    <div key={h} className="text-xs font-medium text-slate-500">
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
