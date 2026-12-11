"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";

const GALLERY_SLIDES = [
  {
    src: "/images/gallery/slide-1.svg",
    alt: "Vista exterior del vehículo ejecutivo",
    caption: "Exterior sedán ejecutivo",
  },
  {
    src: "/images/gallery/slide-2.svg",
    alt: "Interior amplio y climatizado",
    caption: "Interior confortable y climatizado",
  },
  {
    src: "/images/gallery/slide-3.svg",
    alt: "Capacidad amplia de maletero",
    caption: "Amplio espacio para equipaje",
  },
  {
    src: "/images/gallery/slide-4.svg",
    alt: "Detalles de atención a bordo",
    caption: "Detalles VIP durante tu trayecto",
  },
];

export function GalleryBlock() {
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
    <section id="gallery" className="mx-auto max-w-5xl space-y-6 px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-orange-600 uppercase">
            <Camera className="h-3.5 w-3.5" />
            Vehículo de Servicio
          </span>
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Confort y presencia en cada milla
          </h2>
        </div>

        <div className="hidden gap-2 sm:flex">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => emblaApi?.scrollPrev()}
            className="rounded-full"
            aria-label="Foto anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => emblaApi?.scrollNext()}
            className="rounded-full"
            aria-label="Siguiente foto"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div
        className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs"
        ref={emblaRef}
      >
        <div className="flex">
          {GALLERY_SLIDES.map((slide) => (
            <div key={slide.src} className="min-w-0 flex-[0_0_100%]">
              <div className="relative aspect-[3/2] w-full overflow-hidden">
                <img
                  src={slide.src}
                  alt={slide.alt}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-slate-950/70 via-slate-950/20 to-transparent p-4 sm:p-6">
                  <p className="text-sm font-medium text-white sm:text-base">
                    {slide.caption}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Puntos indicadores */}
      <div className="flex justify-center gap-2">
        {GALLERY_SLIDES.map((slide, idx) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => emblaApi?.scrollTo(idx)}
            aria-label={`Ver imagen ${idx + 1}`}
            className={`h-2 rounded-full transition-all ${
              selectedIndex === idx
                ? "w-7 bg-orange-600"
                : "w-2 bg-slate-300 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
