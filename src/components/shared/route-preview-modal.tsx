"use client";

import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { Loader2, MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { buildGoogleMapsRouteUrl } from "@/features/maps/route-helpers";
import { useIsMobile } from "@/hooks/use-mobile";

const RoutePreviewCanvas = dynamic(
  () =>
    import("@/components/shared/route-preview-canvas").then(
      (m) => m.RoutePreviewCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[280px] w-full items-center justify-center rounded-2xl border bg-slate-50 text-xs text-slate-500 sm:h-[340px]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-orange-600" />
        Cargando vista de ruta...
      </div>
    ),
  }
);

export interface RouteStopPoint {
  address?: string;
  lat?: number | null;
  lng?: number | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pickup: RouteStopPoint;
  stops?: RouteStopPoint[];
  dropoff: RouteStopPoint;
  title?: string;
}

export function RoutePreviewModal({
  open,
  onOpenChange,
  pickup,
  stops = [],
  dropoff,
  title = "Vista previa de la ruta",
}: Props) {
  const isMobile = useIsMobile();

  const hasPickupCoords =
    typeof pickup.lat === "number" && typeof pickup.lng === "number";
  const hasDropoffCoords =
    typeof dropoff.lat === "number" && typeof dropoff.lng === "number";

  const validStops = stops.filter(
    (s): s is { address?: string; lat: number; lng: number } =>
      typeof s.lat === "number" && typeof s.lng === "number"
  );

  const points =
    hasPickupCoords && hasDropoffCoords
      ? [
          { lat: pickup.lat!, lng: pickup.lng! },
          ...validStops.map((s) => ({ lat: s.lat, lng: s.lng })),
          { lat: dropoff.lat!, lng: dropoff.lng! },
        ]
      : [];

  const { data, isLoading } = useQuery({
    queryKey: ["route-preview", points],
    queryFn: async () => {
      const res = await fetch("/api/places/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points }),
      });
      return (await res.json()) as {
        distanceMiles: number | null;
        durationMinutes: number | null;
        routeCoords: Array<[number, number]>;
      };
    },
    enabled: open && points.length >= 2,
  });

  const externalMapsUrl = buildGoogleMapsRouteUrl({
    pickup,
    stops,
    dropoff,
  });

  const ContentBody = (
    <div className="space-y-3">
      {hasPickupCoords && hasDropoffCoords ? (
        isLoading ? (
          <div className="flex h-[280px] w-full items-center justify-center rounded-2xl border bg-slate-50 text-xs text-slate-500 sm:h-[340px]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-orange-600" />
            Trazando recorrido...
          </div>
        ) : (
          <RoutePreviewCanvas
            pickup={{
              lat: pickup.lat!,
              lng: pickup.lng!,
              label: pickup.address,
            }}
            stops={validStops.map((s) => ({
              lat: s.lat,
              lng: s.lng,
              label: s.address,
            }))}
            dropoff={{
              lat: dropoff.lat!,
              lng: dropoff.lng!,
              label: dropoff.address,
            }}
            routeCoords={data?.routeCoords ?? []}
          />
        )
      ) : (
        <div className="rounded-2xl border border-dashed bg-slate-50 p-6 text-center text-xs text-slate-500">
          Esta reserva no tiene coordenadas GPS guardadas. Puedes abrirla
          directamente en Google Maps.
        </div>
      )}

      <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
        {data?.distanceMiles && (
          <p className="font-mono font-semibold text-emerald-700">
            Recorrido estimado: ~{data.distanceMiles} millas · ~
            {data.durationMinutes} min
          </p>
        )}
        <p className="flex items-start gap-1.5">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600" />
          <span>
            <strong>Recogida:</strong> {pickup.address || "-"}
          </span>
        </p>
        {stops.map((s, idx) => (
          <p key={idx} className="flex items-start gap-1.5">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              <strong>Parada {idx + 1}:</strong> {s.address || "-"}
            </span>
          </p>
        ))}
        <p className="flex items-start gap-1.5">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>
            <strong>Destino:</strong> {dropoff.address || "-"}
          </span>
        </p>
      </div>
    </div>
  );

  const FooterActions = (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => onOpenChange(false)}
        className="h-10 flex-1 rounded-full"
      >
        Cerrar
      </Button>
      {externalMapsUrl && (
        <Button
          asChild
          className="h-10 flex-1 rounded-full bg-orange-600 text-white hover:bg-orange-700"
        >
          <a href={externalMapsUrl} target="_blank" rel="noopener noreferrer">
            <Navigation className="mr-1.5 h-4 w-4" />
            Abrir en Google Maps
          </a>
        </Button>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="flex max-h-[92vh] flex-col">
          <DrawerHeader className="shrink-0 pb-2 text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>
              Recorrido estimado desde Recogida hasta Destino.
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-2">{ContentBody}</div>
          <div className="shrink-0 border-t bg-white px-4 py-3">
            {FooterActions}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Recorrido estimado desde Recogida hasta Destino.
          </DialogDescription>
        </DialogHeader>
        {ContentBody}
        <div className="pt-2">{FooterActions}</div>
      </DialogContent>
    </Dialog>
  );
}
