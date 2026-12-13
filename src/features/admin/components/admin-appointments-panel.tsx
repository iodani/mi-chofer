"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { addDays, format, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";
import {
  ArrowUpDown,
  Calendar as CalendarIcon,
  CheckCheck,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Plane,
  Plus,
  Radio,
  Search,
  Trash2,
  UserX,
  Users,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/shared/phone-input";
import { type AddressValue } from "@/components/shared/address-autocomplete";
import { AddressField } from "@/components/shared/address-field";
import { RoutePreviewModal } from "@/components/shared/route-preview-modal";
import { buildGoogleMapsRouteUrl } from "@/features/maps/route-helpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface StopItem {
  address: string;
  lat?: number | null;
  lng?: number | null;
}

interface AdminAppointment {
  id: string;
  start_at: string;
  status: string;
  source?: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  cancellation_reason: string | null;
  service_name: string;
  duration_minutes: number;
  formattedDate: string;
  formattedTime: string;
  metadata: {
    pickup_address?: string;
    pickup_coords?: { lat: number; lng: number } | null;
    dropoff_address?: string;
    dropoff_coords?: { lat: number; lng: number } | null;
    stops?: StopItem[];
    flight_number?: string | null;
    passengers?: number;
    client_notes?: string | null;
  };
}

interface AdminAppointmentsResponse {
  items: AdminAppointment[];
  total: number;
  page: number;
  totalPages: number;
  kpis: {
    pendingCount: number;
    todayConfirmedCount: number;
  };
}

interface ServiceOption {
  id: string;
  name: string;
  duration_minutes: number;
}

interface Props {
  businessId: string;
  businessSlug: string;
  maxAdvanceDays: number;
  services: ServiceOption[];
}

export function AdminAppointmentsPanel({
  businessId,
  businessSlug,
  maxAdvanceDays,
  services,
}: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const [tab, setTab] = useState<"pending" | "agenda" | "history">("pending");
  const [range, setRange] = useState<"today" | "week" | "all">("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"start_at" | "created_at">("start_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const [previewAppt, setPreviewAppt] = useState<AdminAppointment | null>(null);

  const [reasonTarget, setReasonTarget] = useState<{
    appt: AdminAppointment;
    action: "reject" | "cancel";
  } | null>(null);
  const [actionReason, setActionReason] = useState("");

  const [manualOpen, setManualOpen] = useState(false);
  const today = startOfDay(new Date());
  const maxDate = addDays(today, maxAdvanceDays);
  const [mServiceId, setMServiceId] = useState(services[0]?.id ?? "");
  const [mDateObj, setMDateObj] = useState<Date | undefined>(today);
  const [mStartAt, setMStartAt] = useState("");
  const [mName, setMName] = useState("");
  const [mPhone, setMPhone] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mPickup, setMPickup] = useState<AddressValue>({
    address: "",
    lat: null,
    lng: null,
  });
  const [mDropoff, setMDropoff] = useState<AddressValue>({
    address: "",
    lat: null,
    lng: null,
  });
  const [mStops, setMStops] = useState<AddressValue[]>([]);
  const [mNotes, setMNotes] = useState("");

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`admin-live-${businessId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appointments",
          filter: `business_id=eq.${businessId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["admin-appointments"] });
          queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
        }
      )
      .subscribe((status) => setRealtimeConnected(status === "SUBSCRIBED"));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [businessId, queryClient]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      "admin-appointments",
      tab,
      range,
      search,
      sortBy,
      sortOrder,
      page,
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        tab,
        range,
        search,
        sortBy,
        sortOrder,
        page: String(page),
        pageSize: "8",
      });
      const res = await fetch(`/api/admin/appointments?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error cargando turnos");
      return json as AdminAppointmentsResponse;
    },
    placeholderData: keepPreviousData,
  });

  const mDateKey = mDateObj ? format(mDateObj, "yyyy-MM-dd") : "";
  const { data: manualSlotsData, isLoading: loadingManualSlots } = useQuery({
    queryKey: ["manual-slots", mServiceId, mDateKey],
    queryFn: async () => {
      const res = await fetch(
        `/api/availability?businessSlug=${encodeURIComponent(
          businessSlug
        )}&serviceId=${encodeURIComponent(mServiceId)}&date=${encodeURIComponent(
          mDateKey
        )}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error consultando horarios");
      return json as { slots: Array<{ startAt: string; label: string }> };
    },
    enabled: Boolean(manualOpen && mServiceId && mDateKey),
  });

  const actionMutation = useMutation({
    mutationFn: async (vars: {
      id: string;
      action: string;
      reason?: string;
    }) => {
      const res = await fetch(`/api/admin/appointments/${vars.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: vars.action, reason: vars.reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error actualizando turno");
      return json as { calendarWarning?: string };
    },
    onSuccess: (res, vars) => {
      const labels: Record<string, string> = {
        confirm: "Reserva aprobada.",
        reject: "Solicitud rechazada.",
        cancel: "Reserva cancelada.",
        complete: "Viaje marcado como completado.",
        no_show: "Marcado como no asistió.",
      };
      toast.success(labels[vars.action] || "Actualizado.");
      if (res.calendarWarning) {
        toast.warning(res.calendarWarning);
        router.refresh();
      }
      setReasonTarget(null);
      setActionReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const manualMutation = useMutation({
    mutationFn: async () => {
      if (!mStartAt) throw new Error("Selecciona un horario disponible.");
      const res = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: mServiceId,
          date: mDateKey,
          startAt: mStartAt,
          clientName: mName,
          clientPhone: mPhone,
          clientEmail: mEmail,
          pickupAddress: mPickup.address,
          pickupCoords:
            mPickup.lat !== null && mPickup.lng !== null
              ? { lat: mPickup.lat, lng: mPickup.lng }
              : null,
          dropoffAddress: mDropoff.address,
          dropoffCoords:
            mDropoff.lat !== null && mDropoff.lng !== null
              ? { lat: mDropoff.lat, lng: mDropoff.lng }
              : null,
          stops: mStops
            .filter((s) => s.address.trim().length >= 3)
            .map((s) => ({
              address: s.address.trim(),
              lat: s.lat,
              lng: s.lng,
            })),
          clientNotes: mNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo agendar.");
      return json as { calendarWarning?: string };
    },
    onSuccess: (res) => {
      toast.success("Reserva manual confirmada en tu agenda.");
      if (res.calendarWarning) {
        toast.warning(res.calendarWarning);
        router.refresh();
      }
      setManualOpen(false);
      setMStartAt("");
      setMName("");
      setMPhone("");
      setMEmail("");
      setMPickup({ address: "", lat: null, lng: null });
      setMDropoff({ address: "", lat: null, lng: null });
      setMStops([]);
      setMNotes("");
      queryClient.invalidateQueries({ queryKey: ["admin-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const kpis = data?.kpis ?? { pendingCount: 0, todayConfirmedCount: 0 };

  const buildWhatsAppHref = (appt: AdminAppointment) => {
    const clean = appt.client_phone.replace(/[^\d]/g, "");
    const text = encodeURIComponent(
      `Hola ${appt.client_name}, te escribe tu conductor de Mi Chofer sobre tu traslado del ${appt.formattedDate} a las ${appt.formattedTime}.`
    );
    return `https://wa.me/${clean}?text=${text}`;
  };

  const ManualBookingForm = (
    <form
      id="manual-booking-form"
      onSubmit={(e) => {
        e.preventDefault();
        manualMutation.mutate();
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label>Servicio</Label>
        <select
          value={mServiceId}
          onChange={(e) => {
            setMServiceId(e.target.value);
            setMStartAt("");
          }}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.duration_minutes} min)
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-2">
          <Calendar
            mode="single"
            selected={mDateObj}
            onSelect={(d) => {
              if (d) {
                setMDateObj(d);
                setMStartAt("");
              }
            }}
            disabled={(d) => d < today || d > maxDate}
            locale={es}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-slate-500 uppercase">
            Hora ({mDateKey})
          </Label>
          {loadingManualSlots ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Cargando...
            </p>
          ) : (manualSlotsData?.slots ?? []).length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Sin espacios disponibles.
            </p>
          ) : (
            <div className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {(manualSlotsData?.slots ?? []).map((s) => (
                <button
                  type="button"
                  key={s.startAt}
                  onClick={() => setMStartAt(s.startAt)}
                  className={cn(
                    "rounded-xl border px-2 py-2 font-mono text-xs font-semibold",
                    mStartAt === s.startAt
                      ? "border-orange-600 bg-orange-600 text-white"
                      : "border-slate-200 bg-white text-slate-700"
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Nombre cliente *</Label>
          <Input
            required
            value={mName}
            onChange={(e) => setMName(e.target.value)}
            placeholder="Carlos Gómez"
            className="h-10 rounded-xl"
          />
        </div>
        <div className="space-y-1">
          <Label>Teléfono / WhatsApp *</Label>
          <PhoneInput value={mPhone} onChange={setMPhone} />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Correo electrónico (opc., para invitar a Calendar)</Label>
        <Input
          type="email"
          value={mEmail}
          onChange={(e) => setMEmail(e.target.value)}
          placeholder="cliente@correo.com"
          className="h-10 rounded-xl"
        />
      </div>

      <div className="space-y-1.5">
        <Label>Recogida</Label>
        <AddressField
          value={mPickup}
          onChange={setMPickup}
          placeholder="Dirección o aeropuerto..."
          iconColorClass="text-orange-600"
          mapTitle="Recogida en el mapa"
        />
      </div>

      {mStops.map((stop, idx) => (
        <div key={idx} className="space-y-1">
          <div className="flex items-center justify-between">
            <Label>Parada #{idx + 1}</Label>
            <button
              type="button"
              onClick={() =>
                setMStops((prev) => prev.filter((_, i) => i !== idx))
              }
              className="inline-flex items-center gap-1 text-xs text-red-600"
            >
              <Trash2 className="h-3 w-3" />
              Quitar
            </button>
          </div>
          <AddressField
            value={stop}
            onChange={(next) =>
              setMStops((prev) =>
                prev.map((item, i) => (i === idx ? next : item))
              )
            }
            placeholder="Dirección de parada..."
            iconColorClass="text-amber-500"
            mapTitle={`Parada #${idx + 1} en el mapa`}
          />
        </div>
      ))}

      {mStops.length < 5 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setMStops((prev) => [
              ...prev,
              { address: "", lat: null, lng: null },
            ])
          }
          className="rounded-full text-xs"
        >
          <Plus className="mr-1 h-3.5 w-3.5 text-orange-600" />
          Agregar parada
        </Button>
      )}

      <div className="space-y-1.5">
        <Label>Destino</Label>
        <AddressField
          value={mDropoff}
          onChange={setMDropoff}
          placeholder="Destino final..."
          iconColorClass="text-emerald-600"
          mapTitle="Destino en el mapa"
        />
      </div>

      <div className="space-y-1">
        <Label>Notas</Label>
        <Textarea
          rows={2}
          value={mNotes}
          onChange={(e) => setMNotes(e.target.value)}
          placeholder="Detalles adicionales..."
          className="rounded-xl"
        />
      </div>
    </form>
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="rounded-2xl border-slate-200 bg-white py-3 shadow-xs">
          <CardContent className="px-4 py-0">
            <p className="text-xs font-medium text-slate-500">Por aprobar</p>
            <p className="mt-1 text-2xl font-bold text-orange-600">
              {kpis.pendingCount}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 bg-white py-3 shadow-xs">
          <CardContent className="px-4 py-0">
            <p className="text-xs font-medium text-slate-500">Viajes hoy</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              {kpis.todayConfirmedCount}
            </p>
          </CardContent>
        </Card>

        <div className="col-span-2 flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 sm:col-span-1">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Radio
              className={cn(
                "h-3.5 w-3.5",
                realtimeConnected
                  ? "animate-pulse text-emerald-600"
                  : "text-slate-400"
              )}
            />
            {realtimeConnected ? "En vivo (Realtime)" : "Conectando..."}
          </span>

          <Button
            type="button"
            size="sm"
            onClick={() => setManualOpen(true)}
            className="w-full rounded-full bg-orange-600 text-white hover:bg-orange-700"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Reserva Manual
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1">
        {[
          { key: "pending", label: "Pendientes", count: kpis.pendingCount },
          { key: "agenda", label: "Agenda" },
          { key: "history", label: "Historial" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setTab(item.key as typeof tab);
              setSortOrder(item.key === "history" ? "desc" : "asc");
              setPage(1);
            }}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all sm:text-sm",
              tab === item.key
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined && item.count > 0 && (
              <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar cliente o teléfono..."
            className="h-9 rounded-xl bg-white pl-9 text-xs sm:text-sm"
          />
        </div>

        {tab === "agenda" && (
          <select
            aria-label="Rango de agenda"
            value={range}
            onChange={(e) => {
              setRange(e.target.value as typeof range);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">Todos</option>
            <option value="today">Hoy</option>
            <option value="week">Próximos 7 días</option>
          </select>
        )}

        <select
          aria-label="Ordenar por"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
        >
          <option value="start_at">Fecha de viaje</option>
          <option value="created_at">Fecha solicitud</option>
        </select>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
          }
          className="h-9 rounded-xl bg-white text-xs"
        >
          <ArrowUpDown className="mr-1.5 h-3.5 w-3.5" />
          {sortOrder === "asc" ? "Asc" : "Desc"}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="rounded-2xl border-dashed bg-white py-10 shadow-none">
          <CardContent className="text-center text-sm text-slate-500">
            No hay registros que coincidan con este filtro.
          </CardContent>
        </Card>
      ) : (
        <div className={cn("space-y-3", isFetching && "opacity-75")}>
          {items.map((appt) => {
            const mapsHref = buildGoogleMapsRouteUrl({
              pickup: {
                address: appt.metadata.pickup_address,
                lat: appt.metadata.pickup_coords?.lat,
                lng: appt.metadata.pickup_coords?.lng,
              },
              stops: appt.metadata.stops ?? [],
              dropoff: {
                address: appt.metadata.dropoff_address,
                lat: appt.metadata.dropoff_coords?.lat,
                lng: appt.metadata.dropoff_coords?.lng,
              },
            });

            return (
              <Card
                key={appt.id}
                className="rounded-2xl border-slate-200 bg-white py-4 shadow-xs"
              >
                <CardContent className="space-y-3 px-4 py-0 sm:px-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          className={
                            appt.status === "pending_approval"
                              ? "border-0 bg-amber-100 text-amber-800"
                              : appt.status === "confirmed"
                                ? "border-0 bg-emerald-100 text-emerald-800"
                                : appt.status === "in_progress"
                                  ? "border-0 bg-blue-100 text-blue-800"
                                  : "border-0 bg-slate-100 text-slate-700"
                          }
                        >
                          {appt.status === "pending_approval"
                            ? "Por aprobar"
                            : appt.status === "confirmed"
                              ? "Confirmado"
                              : appt.status === "in_progress"
                                ? "En curso"
                                : appt.status}
                        </Badge>
                        <span className="font-mono text-xs text-slate-500">
                          {appt.duration_minutes} min
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900">
                        {appt.client_name} · {appt.service_name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-slate-800">
                    <span className="flex items-center gap-1.5">
                      <CalendarIcon className="h-4 w-4 text-orange-600" />
                      {appt.formattedDate}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-xs sm:text-sm">
                      <Clock className="h-4 w-4 text-orange-600" />
                      {appt.formattedTime}
                    </span>
                  </div>

                  <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 sm:text-sm">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                      <span>
                        <strong>Recogida:</strong>{" "}
                        {appt.metadata.pickup_address || "-"}
                      </span>
                    </p>
                    {appt.metadata.stops &&
                      appt.metadata.stops.length > 0 &&
                      appt.metadata.stops.map((st, idx) => (
                        <p key={idx} className="flex items-start gap-1.5">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                          <span>
                            <strong>Parada {idx + 1}:</strong> {st.address}
                          </span>
                        </p>
                      ))}
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong>Destino:</strong>{" "}
                        {appt.metadata.dropoff_address || "-"}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-600">
                      {appt.metadata.flight_number && (
                        <span className="flex items-center gap-1">
                          <Plane className="h-3.5 w-3.5" />
                          Vuelo: {appt.metadata.flight_number}
                        </span>
                      )}
                      {appt.metadata.passengers && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {appt.metadata.passengers} pasajero(s)
                        </span>
                      )}
                    </div>
                    {appt.metadata.client_notes && (
                      <p className="pt-1 text-xs text-slate-500 italic">
                        Nota: &ldquo;{appt.metadata.client_notes}&rdquo;
                      </p>
                    )}
                    {appt.cancellation_reason && (
                      <p className="pt-1 text-xs text-red-600 italic">
                        Motivo: {appt.cancellation_reason}
                      </p>
                    )}
                  </div>

                  {/* CONTACTO + VER RUTA IN-APP + NAVEGAR GOOGLE MAPS */}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`tel:${appt.client_phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {appt.client_phone}
                    </a>
                    <a
                      href={buildWhatsAppHref(appt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    {["confirmed", "in_progress", "pending_approval"].includes(
                      appt.status
                    ) &&
                      appt.metadata.pickup_coords &&
                      appt.metadata.dropoff_coords && (
                        <button
                          type="button"
                          onClick={() => setPreviewAppt(appt)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-700"
                        >
                          <Eye className="h-3.5 w-3.5 text-orange-600" />
                          Ver ruta
                        </button>
                      )}

                    {mapsHref &&
                      ["confirmed", "in_progress"].includes(appt.status) && (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Iniciar Ruta
                        </a>
                      )}
                  </div>

                  {appt.status === "pending_approval" && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({
                            id: appt.id,
                            action: "confirm",
                          })
                        }
                        className="h-10 flex-1 rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        Aprobar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          setReasonTarget({ appt, action: "reject" })
                        }
                        className="h-10 flex-1 rounded-full text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="mr-1.5 h-4 w-4" />
                        Rechazar
                      </Button>
                    </div>
                  )}

                  {["confirmed", "in_progress"].includes(appt.status) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({
                            id: appt.id,
                            action: "complete",
                          })
                        }
                        className="flex-1 rounded-full"
                      >
                        <CheckCheck className="mr-1 h-4 w-4 text-blue-600" />
                        Completado
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          actionMutation.mutate({
                            id: appt.id,
                            action: "no_show",
                          })
                        }
                        className="rounded-full text-slate-600"
                      >
                        <UserX className="mr-1 h-4 w-4" />
                        No asistió
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionMutation.isPending}
                        onClick={() =>
                          setReasonTarget({ appt, action: "cancel" })
                        }
                        className="rounded-full text-red-600 hover:bg-red-50"
                      >
                        Cancelar
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <Pagination className="pt-2">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page > 1) setPage(page - 1);
                }}
                className={page <= 1 ? "pointer-events-none opacity-40" : ""}
              />
            </PaginationItem>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <PaginationItem key={p}>
                <PaginationLink
                  href="#"
                  isActive={p === page}
                  onClick={(e) => {
                    e.preventDefault();
                    setPage(p);
                  }}
                >
                  {p}
                </PaginationLink>
              </PaginationItem>
            ))}

            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page < totalPages) setPage(page + 1);
                }}
                className={
                  page >= totalPages ? "pointer-events-none opacity-40" : ""
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <AlertDialog
        open={!!reasonTarget}
        onOpenChange={(open) => {
          if (!open) {
            setReasonTarget(null);
            setActionReason("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {reasonTarget?.action === "reject"
                ? "¿Rechazar solicitud?"
                : "¿Cancelar viaje confirmado?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cliente: {reasonTarget?.appt.client_name} ·{" "}
              {reasonTarget?.appt.formattedDate}{" "}
              {reasonTarget?.appt.formattedTime}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <Input
            value={actionReason}
            onChange={(e) => setActionReason(e.target.value)}
            placeholder="Motivo opcional para el cliente"
            className="rounded-xl"
          />

          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">
              Volver
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={actionMutation.isPending}
              onClick={() =>
                reasonTarget &&
                actionMutation.mutate({
                  id: reasonTarget.appt.id,
                  action: reasonTarget.action,
                  reason: actionReason,
                })
              }
              className="rounded-full bg-red-600 text-white hover:bg-red-700"
            >
              {actionMutation.isPending ? "Procesando..." : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RoutePreviewModal
        open={!!previewAppt}
        onOpenChange={(open) => !open && setPreviewAppt(null)}
        title={`Ruta · ${previewAppt?.client_name ?? ""}`}
        pickup={{
          address: previewAppt?.metadata.pickup_address,
          lat: previewAppt?.metadata.pickup_coords?.lat,
          lng: previewAppt?.metadata.pickup_coords?.lng,
        }}
        stops={previewAppt?.metadata.stops ?? []}
        dropoff={{
          address: previewAppt?.metadata.dropoff_address,
          lat: previewAppt?.metadata.dropoff_coords?.lat,
          lng: previewAppt?.metadata.dropoff_coords?.lng,
        }}
      />

      {isMobile ? (
        <Drawer open={manualOpen} onOpenChange={setManualOpen}>
          <DrawerContent className="flex max-h-[90vh] flex-col">
            <DrawerHeader className="shrink-0 text-left">
              <DrawerTitle>Nueva Reserva Manual</DrawerTitle>
              <DrawerDescription>
                Se guardará confirmada y en Google Calendar.
              </DrawerDescription>
            </DrawerHeader>
            <div className="flex-1 overflow-y-auto px-4 pb-3">
              {ManualBookingForm}
            </div>
            <div className="shrink-0 border-t bg-white px-4 py-3">
              <Button
                type="submit"
                form="manual-booking-form"
                disabled={manualMutation.isPending || !mStartAt}
                className="h-11 w-full rounded-full bg-orange-600 text-white hover:bg-orange-700"
              >
                {manualMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Guardar Reserva Confirmada"
                )}
              </Button>
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={manualOpen} onOpenChange={setManualOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nueva Reserva Manual</DialogTitle>
              <DialogDescription>
                Agenda un cliente telefónico directo en estado confirmado.
              </DialogDescription>
            </DialogHeader>
            {ManualBookingForm}
            <Button
              type="submit"
              form="manual-booking-form"
              disabled={manualMutation.isPending || !mStartAt}
              className="mt-2 h-11 w-full rounded-full bg-orange-600 text-white hover:bg-orange-700"
            >
              {manualMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Guardar Reserva Confirmada"
              )}
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
