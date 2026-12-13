"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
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
import { useIsMobile } from "@/hooks/use-mobile";

const LeafletMapCanvas = dynamic(
  () =>
    import("@/components/shared/leaflet-map-canvas").then(
      (m) => m.LeafletMapCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[260px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-500 sm:h-[320px]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-orange-600" />
        Cargando mapa...
      </div>
    ),
  }
);

const DEFAULT_CENTER = { lat: 25.7617, lng: -80.1918 }; // Miami por defecto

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

  // Al abrir el modal, cargar la posición/texto actual en el estado temporal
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

  const activeLat = draft.lat ?? DEFAULT_CENTER.lat;
  const activeLng = draft.lng ?? DEFAULT_CENTER.lng;

  const BodyContent = (
    <div className="space-y-3">
      <AddressAutocomplete
        value={draft}
        onChange={(next) => {
          setDraft({
            address: next.address,
            lat: next.lat ?? draft.lat,
            lng: next.lng ?? draft.lng,
          });
        }}
        placeholder="Buscar calle o lugar para centrar el mapa..."
      />

      <LeafletMapCanvas
        lat={activeLat}
        lng={activeLng}
        onSelectCoords={handleMapSelectCoords}
      />

      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600" />
        <div className="min-w-0 flex-1">
          {resolving ? (
            <span className="text-slate-400">
              Obteniendo dirección del punto...
            </span>
          ) : (
            <span className="break-words">
              {draft.address || "Toca el mapa o arrastra el marcador naranja"}
            </span>
          )}
          <p className="mt-0.5 font-mono text-[10px] text-slate-400">
            GPS: {activeLat.toFixed(5)}, {activeLng.toFixed(5)}
          </p>
        </div>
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
        <DrawerContent className="flex max-h-[92vh] flex-col">
          <DrawerHeader className="shrink-0 pb-2 text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>
              Busca una dirección o arrastra el pin al punto exacto.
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
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Busca una dirección o arrastra el pin naranja al punto exacto.
          </DialogDescription>
        </DialogHeader>
        {BodyContent}
        <div className="pt-2">{FooterButtons}</div>
      </DialogContent>
    </Dialog>
  );
}
