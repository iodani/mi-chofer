"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LazyMotion, domAnimation, m } from "motion/react";
import { addDays, format, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Navigation,
  Plane,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/shared/phone-input";
import { type AddressValue } from "@/components/shared/address-autocomplete";
import { AddressField } from "@/components/shared/address-field";
import { RoutePreviewModal } from "@/components/shared/route-preview-modal";
import { buildGoogleMapsRouteUrl } from "@/features/maps/route-helpers";
import type { PublicService } from "@/features/business/types";
import { cn } from "@/lib/utils";

interface SlotOption {
  startAt: string;
  endAt: string;
  label: string;
}

interface Props {
  businessSlug: string;
  businessName: string;
  maxAdvanceDays: number;
  services: PublicService[];
  initialServiceId?: string;
  defaultName: string;
  defaultPhone: string;
}

function formatServicePrice(srv: PublicService) {
  if (!srv.price_cents) return "Consultar";
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: srv.currency || "USD",
    maximumFractionDigits: 0,
  }).format(srv.price_cents / 100);

  if (srv.pricing_mode && srv.pricing_mode !== "fixed") {
    return `Desde ${formatted}`;
  }
  return formatted;
}

export function BookingWizard({
  businessSlug,
  businessName,
  maxAdvanceDays,
  services,
  initialServiceId,
  defaultName,
  defaultPhone,
}: Props) {
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services.some((s) => s.id === initialServiceId)
      ? initialServiceId!
      : (services[0]?.id ?? "")
  );

  const today = startOfDay(new Date());
  const maxDate = addDays(today, maxAdvanceDays);

  const [selectedDateObj, setSelectedDateObj] = useState<Date | undefined>(
    today
  );
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);

  const [clientName, setClientName] = useState(defaultName);
  const [clientPhone, setClientPhone] = useState(defaultPhone);
  const [pickup, setPickup] = useState<AddressValue>({
    address: "",
    lat: null,
    lng: null,
  });
  const [dropoff, setDropoff] = useState<AddressValue>({
    address: "",
    lat: null,
    lng: null,
  });
  const [stops, setStops] = useState<AddressValue[]>([]);
  const [flightNumber, setFlightNumber] = useState("");
  const [passengers, setPassengers] = useState("1");
  const [clientNotes, setClientNotes] = useState("");
  const [routePreviewOpen, setRoutePreviewOpen] = useState(false);

  const [createdId, setCreatedId] = useState<string | null>(null);

  const dateKey = selectedDateObj ? format(selectedDateObj, "yyyy-MM-dd") : "";
  const selectedService = services.find((s) => s.id === selectedServiceId);

  const { data: availability, isLoading: loadingSlots } = useQuery({
    queryKey: ["availability", businessSlug, selectedServiceId, dateKey],
    queryFn: async () => {
      const res = await fetch(
        `/api/availability?businessSlug=${encodeURIComponent(
          businessSlug
        )}&serviceId=${encodeURIComponent(
          selectedServiceId
        )}&date=${encodeURIComponent(dateKey)}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error consultando horarios");
      return json as { slots: SlotOption[] };
    },
    enabled: Boolean(selectedServiceId && dateKey && step === 2),
  });

  const slots = availability?.slots ?? [];

  const routePoints = [
    pickup.lat !== null && pickup.lng !== null
      ? { lat: pickup.lat, lng: pickup.lng }
      : null,
    ...stops
      .filter((s) => s.lat !== null && s.lng !== null)
      .map((s) => ({ lat: s.lat!, lng: s.lng! })),
    dropoff.lat !== null && dropoff.lng !== null
      ? { lat: dropoff.lat, lng: dropoff.lng }
      : null,
  ].filter((p): p is { lat: number; lng: number } => Boolean(p));

  const { data: routeEstimate, isLoading: loadingEstimate } = useQuery({
    queryKey: ["route-estimate", routePoints],
    queryFn: async () => {
      const res = await fetch("/api/places/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points: routePoints }),
      });
      return (await res.json()) as {
        distanceMiles: number | null;
        durationMinutes: number | null;
      };
    },
    enabled: routePoints.length >= 2 && step === 3,
  });

  const previewMapsUrl = buildGoogleMapsRouteUrl({
    pickup,
    stops,
    dropoff,
  });

  const bookingMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSlot) throw new Error("Selecciona un horario.");
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessSlug,
          serviceId: selectedServiceId,
          date: dateKey,
          startAt: selectedSlot.startAt,
          clientName,
          clientPhone,
          pickupAddress: pickup.address,
          pickupCoords:
            pickup.lat !== null && pickup.lng !== null
              ? { lat: pickup.lat, lng: pickup.lng }
              : null,
          dropoffAddress: dropoff.address,
          dropoffCoords:
            dropoff.lat !== null && dropoff.lng !== null
              ? { lat: dropoff.lat, lng: dropoff.lng }
              : null,
          stops: stops
            .filter((s) => s.address.trim().length >= 3)
            .map((s) => ({
              address: s.address.trim(),
              lat: s.lat,
              lng: s.lng,
            })),
          flightNumber,
          passengers,
          clientNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo reservar.");
      return data.appointment as { id: string };
    },
    onSuccess: (appt) => {
      toast.success("¡Solicitud de reserva enviada!");
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      setCreatedId(appt.id);
    },
    onError: (err) => {
      toast.error(err.message);
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
  });

  if (createdId) {
    return (
      <Card className="rounded-3xl border-emerald-200 bg-white shadow-xs">
        <CardContent className="space-y-5 p-6 text-center sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <div className="space-y-1.5">
            <Badge className="border-0 bg-amber-100 text-amber-800 hover:bg-amber-100">
              Pendiente de confirmación del conductor
            </Badge>
            <h2 className="pt-1 text-2xl font-bold text-slate-900">
              ¡Tu solicitud ha sido recibida!
            </h2>
            <p className="mx-auto max-w-md text-sm text-slate-600">
              Tu espacio quedó apartado temporalmente. Cuando el conductor
              apruebe el traslado recibirás la invitación en tu Google Calendar.
            </p>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left text-sm">
            <p>
              <span className="text-slate-500">Servicio:</span>{" "}
              <strong>{selectedService?.name}</strong>
            </p>
            <p>
              <span className="text-slate-500">Fecha y hora:</span>{" "}
              <strong>
                {selectedDateObj
                  ? format(selectedDateObj, "EEEE dd 'de' MMMM", { locale: es })
                  : dateKey}{" "}
                · {selectedSlot?.label}
              </strong>
            </p>
            <p>
              <span className="text-slate-500">Recogida:</span>{" "}
              <strong>{pickup.address}</strong>
            </p>
            {stops.filter((s) => s.address.trim()).length > 0 && (
              <p>
                <span className="text-slate-500">Paradas:</span>{" "}
                <strong>
                  {stops
                    .map((s) => s.address.trim())
                    .filter(Boolean)
                    .join(" → ")}
                </strong>
              </p>
            )}
            <p>
              <span className="text-slate-500">Destino:</span>{" "}
              <strong>{dropoff.address}</strong>
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              asChild
              className="h-11 flex-1 rounded-full bg-orange-600 text-white hover:bg-orange-700"
            >
              <Link href="/my-bookings">Ver mis viajes</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 flex-1 rounded-full"
            >
              <Link href="/">Volver al inicio</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <LazyMotion features={domAnimation}>
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "Servicio" },
            { num: 2, label: "Fecha y Hora" },
            { num: 3, label: "Detalles" },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                disabled={
                  item.num > step && !(item.num === 2 && selectedServiceId)
                }
                onClick={() => {
                  if (item.num < step) setStep(item.num as 1 | 2 | 3);
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-all",
                  active
                    ? "border-orange-600 bg-orange-50 text-orange-700"
                    : done
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-400"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold",
                    active
                      ? "bg-orange-600 text-white"
                      : done
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                  )}
                >
                  {item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {step === 1 && (
          <m.div
            key="step-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="grid gap-3">
              {services.map((srv) => {
                const active = srv.id === selectedServiceId;
                return (
                  <button
                    type="button"
                    key={srv.id}
                    onClick={() => {
                      setSelectedServiceId(srv.id);
                      setSelectedSlot(null);
                    }}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-all sm:p-5",
                      active
                        ? "border-orange-600 bg-white ring-2 ring-orange-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-slate-900">
                        {srv.name}
                      </span>
                      <span className="text-lg font-bold text-orange-600">
                        {formatServicePrice(srv)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {srv.description}
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-600">
                      <Clock className="h-3 w-3" />
                      {srv.duration_minutes} min
                    </div>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              size="lg"
              disabled={!selectedServiceId}
              onClick={() => setStep(2)}
              className="h-12 w-full rounded-full bg-orange-600 text-base font-semibold text-white hover:bg-orange-700"
            >
              Continuar a Fecha y Hora
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </m.div>
        )}

        {step === 2 && (
          <m.div
            key="step-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <div className="grid gap-5 md:grid-cols-[auto_1fr]">
              <Card className="rounded-3xl border-slate-200 bg-white py-3 shadow-xs">
                <CardContent className="flex justify-center px-3 py-0">
                  <Calendar
                    mode="single"
                    selected={selectedDateObj}
                    onSelect={(day) => {
                      if (day) {
                        setSelectedDateObj(day);
                        setSelectedSlot(null);
                      }
                    }}
                    disabled={(d) => d < today || d > maxDate}
                    locale={es}
                  />
                </CardContent>
              </Card>

              <Card className="rounded-3xl border-slate-200 bg-white py-5 shadow-xs">
                <CardContent className="space-y-4 px-5 py-0">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <CalendarDays className="h-4 w-4 text-orange-600" />
                      {selectedDateObj
                        ? format(selectedDateObj, "EEEE dd 'de' MMM", {
                            locale: es,
                          })
                        : "Elige un día"}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {selectedService?.duration_minutes} min
                    </span>
                  </div>

                  {loadingSlots ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
                      Consultando horarios...
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                      No hay horarios disponibles para este día. Prueba otra
                      fecha en el calendario.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {slots.map((slot) => {
                        const active = selectedSlot?.startAt === slot.startAt;
                        return (
                          <button
                            type="button"
                            key={slot.startAt}
                            onClick={() => setSelectedSlot(slot)}
                            className={cn(
                              "rounded-xl border px-2 py-2.5 font-mono text-xs font-semibold transition-all",
                              active
                                ? "border-orange-600 bg-orange-600 text-white shadow-xs"
                                : "border-slate-200 bg-white text-slate-700 hover:border-orange-300"
                            )}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => setStep(1)}
                className="h-12 rounded-full px-6"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Atrás
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={!selectedSlot}
                onClick={() => setStep(3)}
                className="h-12 flex-1 rounded-full bg-orange-600 text-base font-semibold text-white hover:bg-orange-700"
              >
                Continuar a Detalles
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </m.div>
        )}

        {step === 3 && (
          <m.form
            key="step-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              bookingMutation.mutate();
            }}
            className="space-y-5"
          >
            <Card className="rounded-3xl border-slate-200 bg-white py-5 shadow-xs">
              <CardContent className="space-y-4 px-5 py-0">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="clientName">Tu nombre *</Label>
                    <Input
                      id="clientName"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="h-10 rounded-xl bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="clientPhone">Teléfono / WhatsApp *</Label>
                    <PhoneInput
                      id="clientPhone"
                      value={clientPhone}
                      onChange={setClientPhone}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pickup">Dirección de recogida *</Label>
                  <AddressField
                    id="pickup"
                    required
                    value={pickup}
                    onChange={setPickup}
                    placeholder="Busca calle, hotel o aeropuerto..."
                    iconColorClass="text-orange-600"
                    mapTitle="Seleccionar punto de recogida"
                  />
                </div>

                {stops.map((stop, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label>Parada intermedia #{idx + 1}</Label>
                      <button
                        type="button"
                        onClick={() =>
                          setStops((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" />
                        Quitar
                      </button>
                    </div>
                    <AddressField
                      value={stop}
                      onChange={(next) => {
                        setStops((prev) =>
                          prev.map((item, i) => (i === idx ? next : item))
                        );
                      }}
                      placeholder="Dirección de parada..."
                      iconColorClass="text-amber-500"
                      mapTitle={`Seleccionar parada #${idx + 1}`}
                    />
                  </div>
                ))}

                {stops.length < 5 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setStops((prev) => [
                        ...prev,
                        { address: "", lat: null, lng: null },
                      ])
                    }
                    className="rounded-full text-xs"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5 text-orange-600" />
                    Agregar parada intermedia
                  </Button>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="dropoff">Dirección de destino *</Label>
                  <AddressField
                    id="dropoff"
                    required
                    value={dropoff}
                    onChange={setDropoff}
                    placeholder="Busca tu destino..."
                    iconColorClass="text-emerald-600"
                    mapTitle="Seleccionar destino"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="flight"
                      className="flex items-center gap-1.5"
                    >
                      <Plane className="h-3.5 w-3.5 text-slate-500" />
                      Nro. vuelo (opc.)
                    </Label>
                    <Input
                      id="flight"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="Ej: AA 1420"
                      className="h-10 rounded-xl bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="passengers"
                      className="flex items-center gap-1.5"
                    >
                      <Users className="h-3.5 w-3.5 text-slate-500" />
                      Pasajeros
                    </Label>
                    <Input
                      id="passengers"
                      type="number"
                      min={1}
                      max={8}
                      value={passengers}
                      onChange={(e) => setPassengers(e.target.value)}
                      className="h-10 rounded-xl bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="notes">Notas adicionales (opcional)</Label>
                  <Textarea
                    id="notes"
                    rows={2}
                    value={clientNotes}
                    onChange={(e) => setClientNotes(e.target.value)}
                    placeholder="Equipaje extra, silla de bebé, punto de encuentro..."
                    className="rounded-xl bg-white"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="space-y-2 rounded-2xl bg-slate-900 p-4 text-sm text-white">
              <p className="text-xs font-semibold tracking-wider text-orange-400 uppercase">
                Resumen · {businessName}
              </p>
              <p className="text-base font-bold">{selectedService?.name}</p>
              <p className="text-slate-300">
                {selectedDateObj
                  ? format(selectedDateObj, "EEEE dd 'de' MMMM", { locale: es })
                  : dateKey}{" "}
                a las <strong>{selectedSlot?.label}</strong>
              </p>

              {loadingEstimate && (
                <p className="font-mono text-xs text-slate-400">
                  Calculando distancia estimada...
                </p>
              )}

              {routeEstimate?.distanceMiles && (
                <p className="font-mono text-xs text-emerald-400">
                  Distancia estimada: ~{routeEstimate.distanceMiles} millas · ~
                  {routeEstimate.durationMinutes} min en ruta
                </p>
              )}

              {(routePoints.length >= 2 || previewMapsUrl) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {routePoints.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => setRoutePreviewOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Ver ruta en mapa
                    </button>
                  )}

                  {previewMapsUrl && (
                    <a
                      href={previewMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300 transition-colors hover:bg-white/20"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Google Maps
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => setStep(2)}
                className="h-12 rounded-full px-6"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Atrás
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={bookingMutation.isPending}
                className="h-12 flex-1 rounded-full bg-orange-600 text-base font-semibold text-white hover:bg-orange-700"
              >
                {bookingMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Confirmando...
                  </>
                ) : (
                  "Confirmar Solicitud"
                )}
              </Button>
            </div>
          </m.form>
        )}

        <RoutePreviewModal
          open={routePreviewOpen}
          onOpenChange={setRoutePreviewOpen}
          pickup={pickup}
          stops={stops}
          dropoff={dropoff}
          title="Vista previa de tu ruta"
        />
      </div>
    </LazyMotion>
  );
}
