"use client";

import { useState } from "react";
import { Map } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AddressAutocomplete,
  type AddressValue,
} from "@/components/shared/address-autocomplete";
import { MapPickerModal } from "@/components/shared/map-picker-modal";

interface Props {
  id?: string;
  value: AddressValue;
  onChange: (next: AddressValue) => void;
  placeholder?: string;
  required?: boolean;
  iconColorClass?: string;
  mapTitle?: string;
}

export function AddressField({
  id,
  value,
  onChange,
  placeholder,
  required,
  iconColorClass,
  mapTitle,
}: Props) {
  const [mapOpen, setMapOpen] = useState(false);

  return (
    <>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <AddressAutocomplete
            id={id}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            iconColorClass={iconColorClass}
          />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setMapOpen(true)}
          title="Elegir o ajustar en el mapa"
          className="h-10 shrink-0 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-700"
        >
          <Map className="mr-1.5 h-4 w-4 text-orange-600" />
          Mapa
        </Button>
      </div>

      <MapPickerModal
        open={mapOpen}
        onOpenChange={setMapOpen}
        title={mapTitle}
        initialValue={value}
        onConfirm={onChange}
      />
    </>
  );
}
