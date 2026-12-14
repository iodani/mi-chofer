"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { toast } from "sonner";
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
import {
  AddressAutocomplete,
  type AddressValue,
} from "@/components/shared/address-autocomplete";
import { getCurrentLocationAddress } from "@/features/maps/geolocation";
import { useIsMobile } from "@/hooks/use-mobile";

const LeafletMapCanvas = dynamic(
  () =>
    import("@/components/shared/leaflet-map-canvas").then(
      (m) => m.LeafletMapCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[230px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-500 sm:h-[260px]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-orange-600" />
        Cargando mapa...
      </div>
    ),
  }
);

const DEFAULT_CENTER = { lat: 25.7617, lng: -80.1918 };

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  initialValue: AddressValue;
  onConfirm: (confirmed: AddressValue) => void;
}

export function MapPickerModal({
  open,
  onOpenChange,
  title = "Confirmar ubicación en el mapa",
  initialValue,
  onConfirm,
}: Props) {
  const isMobile = useIsMobile();
  const [draft, setDraft] = useState<AddressValue>(initialValue);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft({
        address: initialValue.address,
        lat: initialValue.lat ?? DEFAULT_CENTER.lat,
        lng: initialValue.lng ?? DEFAULT_CENTER.lng,
      });
    }
  }, [open, initialValue]);

  const handleMapSelectCoords = async (lat: number, lng: number) => {
    setDraft((prev) => ({ ...prev, lat, lng }));
    setResolving(true);
    try {
      const res = await fetch(
        `/api/places/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
      );
      const data = (await res.json()) as { address?: string | null };
      if (data.address) {
        setDraft({ address: data.address, lat, lng });
      }
    } catch {
      // Mantiene lat/lng aunque falle reverse geocoding
    } finally {
      setResolving(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    try {
      const current = await getCurrentLocationAddress();
      setDraft(current);
      toast.success("Mapa centrado en tu ubicación actual.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo obtener tu ubicación."
      );
    } finally {
      setLocating(false);
    }
  };

  const activeLat = draft.lat ?? DEFAULT_CENTER.lat;
  const activeLng = draft.lng ?? DEFAULT_CENTER.lng;

  const BodyContent = (
    <div className="space-y-2.5">
      <AddressAutocomplete
        value={draft}
        showCoordsHint={false}
        onChange={(next) => {
          setDraft({
            address: next.address,
            lat: next.lat ?? draft.lat,
            lng: next.lng ?? draft.lng,
          });
        }}
        placeholder="Buscar calle o lugar para centrar el mapa..."
      />

      <div className="relative">
        <LeafletMapCanvas
          lat={activeLat}
          lng={activeLng}
          onSelectCoords={handleMapSelectCoords}
        />

        <button
          type="button"
          disabled={locating}
          onClick={handleUseCurrentLocation}
          className="absolute right-3 bottom-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md transition-colors hover:border-orange-400 hover:text-orange-700 disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-600" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5 text-orange-600" />
          )}
          Mi ubicación
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-500">
        <span>
          {resolving
            ? "Actualizando dirección..."
            : "Arrastra el pin o toca el mapa para ajustar"}
        </span>
        <span className="font-mono text-slate-400">
          {activeLat.toFixed(4)}, {activeLng.toFixed(4)}
        </span>
      </div>
    </div>
  );

  const FooterButtons = (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => onOpenChange(false)}
        className="h-10 flex-1 rounded-full"
      >
        Cancelar
      </Button>
      <Button
        type="button"
        disabled={draft.lat === null || draft.lng === null}
        onClick={() => {
          onConfirm({
            address:
              draft.address.trim() ||
              `${activeLat.toFixed(5)}, ${activeLng.toFixed(5)}`,
            lat: activeLat,
            lng: activeLng,
          });
          onOpenChange(false);
        }}
        className="h-10 flex-1 rounded-full bg-orange-600 font-semibold text-white hover:bg-orange-700"
      >
        Confirmar ubicación
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="flex max-h-[90vh] flex-col">
          <DrawerHeader className="shrink-0 pb-2 text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>
              Busca, usa tu GPS o mueve el pin al punto exacto.
            </DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto px-4 pb-2">{BodyContent}</div>
          <div className="shrink-0 border-t bg-white px-4 py-3">
            {FooterButtons}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Busca una dirección, usa tu GPS o arrastra el pin al punto exacto.
          </DialogDescription>
        </DialogHeader>
        {BodyContent}
        <div className="pt-1">{FooterButtons}</div>
      </DialogContent>
    </Dialog>
  );
}
