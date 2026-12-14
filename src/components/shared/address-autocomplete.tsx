"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface AddressValue {
  address: string;
  lat: number | null;
  lng: number | null;
}

interface Suggestion {
  label: string;
  lat: number;
  lng: number;
}

interface Props {
  id?: string;
  value: AddressValue;
  onChange: (next: AddressValue) => void;
  placeholder?: string;
  required?: boolean;
  iconColorClass?: string;
  showCoordsHint?: boolean;
}

export function AddressAutocomplete({
  id,
  value,
  onChange,
  placeholder = "Escribe calle, hotel o aeropuerto...",
  required = false,
  iconColorClass = "text-orange-600",
  showCoordsHint = true,
}: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [skipNextFetch, setSkipNextFetch] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (skipNextFetch) {
      setSkipNextFetch(false);
      return;
    }

    if (document.activeElement !== inputRef.current) {
      return;
    }

    const query = value.address.trim();
    if (query.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/places/autocomplete?q=${encodeURIComponent(query)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as { suggestions?: Suggestion[] };
        const list = data.suggestions ?? [];
        setSuggestions(list);
        if (document.activeElement === inputRef.current) {
          setOpen(list.length > 0);
        }
      } catch {
        // Ignorar abortos al escribir rápido
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value.address, skipNextFetch]);

  const hasCoords = value.lat !== null && value.lng !== null;

  return (
    <div
      ref={containerRef}
      className={cn("relative space-y-1", open && "z-30")}
    >
      <div className="relative">
        <MapPin
          className={cn(
            "pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2",
            iconColorClass
          )}
        />
        <Input
          ref={inputRef}
          id={id}
          required={required}
          value={value.address}
          onChange={(e) => {
            const text = e.target.value;
            onChange({
              address: text,
              lat: text.trim().length === 0 ? null : value.lat,
              lng: text.trim().length === 0 ? null : value.lng,
            });
          }}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="h-10 rounded-xl bg-white pr-9 pl-9"
        />

        {loading && (
          <Loader2 className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
        )}
      </div>

      {showCoordsHint && hasCoords && (
        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
          <CheckCircle2 className="h-3 w-3" />
          Ubicación GPS capturada ({value.lat?.toFixed(4)},{" "}
          {value.lng?.toFixed(4)})
        </p>
      )}

      {open && suggestions.length > 0 && (
        <div className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {suggestions.map((item) => (
            <button
              key={`${item.label}-${item.lat}-${item.lng}`}
              type="button"
              onClick={() => {
                setSkipNextFetch(true);
                setOpen(false);
                onChange({
                  address: item.label,
                  lat: item.lat,
                  lng: item.lng,
                });
              }}
              className="flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-700 transition-colors hover:bg-orange-50 hover:text-orange-700"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-500" />
              <span className="leading-snug">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
