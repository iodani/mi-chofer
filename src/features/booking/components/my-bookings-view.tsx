"use client";

import { useState } from "react";
import Link from "next/link";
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
  Calendar as CalendarIcon,
  CalendarClock,
  Clock,
  Loader2,
  MapPin,
  Plane,
  Plus,
  XCircle,
  ArrowUpDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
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

interface BookingItem {
  id: string;
  start_at: string;
  status: string;
  service_id: string;
  service_name: string;
  duration_minutes: number;
  cancellation_reason: string | null;
  formattedDate: string;
  formattedTime: string;
  metadata: {
    pickup_address?: string;
    dropoff_address?: string;
    flight_number?: string | null;
  };
}

interface PaginatedResponse {
  items: BookingItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending_approval: {
    label: "Pendiente de confirmación",
    className: "bg-amber-100 text-amber-800 border-0",
  },
  confirmed: {
    label: "Confirmado",
    className: "bg-emerald-100 text-emerald-800 border-0",
  },
  rejected: {
    label: "Rechazado",
    className: "bg-red-100 text-red-700 border-0",
  },
  cancelled_by_client: {
    label: "Cancelado por ti",
    className: "bg-slate-100 text-slate-600 border-0",
  },
  cancelled_by_owner: {
    label: "Cancelado por conductor",
    className: "bg-red-100 text-red-700 border-0",
  },
  completed: {
    label: "Completado",
    className: "bg-blue-100 text-blue-700 border-0",
  },
  no_show: {
    label: "No asistió",
    className: "bg-slate-200 text-slate-700 border-0",
  },
};

export function MyBookingsView({ maxAdvanceDays }: { maxAdvanceDays: number }) {
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const [scope, setScope] = useState<"active" | "history">("active");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [rescheduleTarget, setRescheduleTarget] = useState<BookingItem | null>(
    null
  );
  const today = startOfDay(new Date());
  const maxDate = addDays(today, maxAdvanceDays);
  const [newDateObj, setNewDateObj] = useState<Date | undefined>(today);
  const [newStartAt, setNewStartAt] = useState("");

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["my-bookings", scope, statusFilter, sortOrder, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        scope,
        status: statusFilter,
        sortOrder,
        page: String(page),
        pageSize: "6",
      });
      const res = await fetch(`/api/appointments?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error cargando reservas");
      return json as PaginatedResponse;
    },
    placeholderData: keepPreviousData,
  });

  const dateKey = newDateObj ? format(newDateObj, "yyyy-MM-dd") : "";

  const { data: slotsData, isLoading: loadingSlots } = useQuery({
    queryKey: ["reschedule-slots", rescheduleTarget?.service_id, dateKey],
    queryFn: async () => {
      const res = await fetch(
        `/api/availability?businessSlug=taxi-vip&serviceId=${encodeURIComponent(
          rescheduleTarget!.service_id
        )}&date=${encodeURIComponent(dateKey)}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error consultando horarios");
      return json as { slots: Array<{ startAt: string; label: string }> };
    },
    enabled: Boolean(rescheduleTarget && dateKey),
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", reason: cancelReason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo cancelar.");
      return json;
    },
    onSuccess: () => {
      toast.success("Reserva cancelada. El horario quedó libre.");
      setCancelTarget(null);
      setCancelReason("");
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      if (!rescheduleTarget || !newStartAt) return;
      const res = await fetch(`/api/appointments/${rescheduleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          newDate: dateKey,
          newStartAt,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo reprogramar.");
      return json;
    },
    onSuccess: () => {
      toast.success("Reserva reprogramada. Pendiente de confirmación.");
      setRescheduleTarget(null);
      setNewStartAt("");
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  const ReschedulePickerGrid = (
    <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
      <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-2">
        <Calendar
          mode="single"
          selected={newDateObj}
          onSelect={(d) => {
            if (d) {
              setNewDateObj(d);
              setNewStartAt("");
            }
          }}
          disabled={(d) => d < today || d > maxDate}
          locale={es}
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
          Horarios ({dateKey})
        </p>
        {loadingSlots ? (
          <div className="flex items-center justify-center py-8 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-orange-600" />
            Buscando...
          </div>
        ) : (slotsData?.slots ?? []).length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            No hay horarios libres ese día.
          </p>
        ) : (
          <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {(slotsData?.slots ?? []).map((s) => (
              <button
                key={s.startAt}
                type="button"
                onClick={() => setNewStartAt(s.startAt)}
                className={cn(
                  "rounded-xl border px-2 py-2 font-mono text-xs font-semibold",
                  newStartAt === s.startAt
                    ? "border-orange-600 bg-orange-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-orange-300"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const ConfirmRescheduleButton = (
    <Button
      type="button"
      disabled={!newStartAt || rescheduleMutation.isPending}
      onClick={() => rescheduleMutation.mutate()}
      className="h-11 w-full rounded-full bg-orange-600 font-semibold text-white hover:bg-orange-700"
    >
      {rescheduleMutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        "Confirmar nuevo horario"
      )}
    </Button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={scope}
          onValueChange={(v) => {
            const nextScope = v as "active" | "history";
            setScope(nextScope);
            setStatusFilter("all");
            setSortOrder(nextScope === "active" ? "asc" : "desc");
            setPage(1);
          }}
        >
          <TabsList className="rounded-xl">
            <TabsTrigger value="active" className="rounded-lg">
              Próximos
            </TabsTrigger>
            <TabsTrigger value="history" className="rounded-lg">
              Historial
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="all">Todos los estados</option>
            {scope === "active" ? (
              <>
                <option value="pending_approval">Pendientes</option>
                <option value="confirmed">Confirmados</option>
              </>
            ) : (
              <>
                <option value="completed">Completados</option>
                <option value="cancelled_by_client">Cancelados por ti</option>
                <option value="cancelled_by_owner">Cancelados conductor</option>
                <option value="rejected">Rechazados</option>
              </>
            )}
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
            {sortOrder === "asc" ? "Más cercanos" : "Más lejanos / recientes"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <Skeleton key={n} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="rounded-2xl border-dashed bg-white py-8 shadow-none">
          <CardContent className="space-y-3 text-center">
            <p className="text-sm text-slate-500">
              {scope === "active"
                ? "No tienes traslados próximos con este filtro."
                : "Aún no tienes historial con este filtro."}
            </p>
            <Button
              asChild
              size="sm"
              className="rounded-full bg-orange-600 text-white hover:bg-orange-700"
            >
              <Link href="/book">
                <Plus className="mr-1.5 h-4 w-4" />
                Reservar traslado
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className={cn("space-y-3", isFetching && "opacity-75")}>
          {items.map((appt) => {
            const badge = STATUS_BADGE[appt.status] ?? {
              label: appt.status,
              className: "bg-slate-100 text-slate-700",
            };

            return (
              <Card
                key={appt.id}
                className="rounded-2xl border-slate-200 bg-white py-4 shadow-xs"
              >
                <CardContent className="space-y-3 px-4 py-0 sm:px-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge className={badge.className}>{badge.label}</Badge>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {appt.service_name}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-slate-500">
                      {appt.duration_minutes} min
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <CalendarIcon className="h-4 w-4 text-orange-600" />
                      {appt.formattedDate}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-xs sm:text-sm">
                      <Clock className="h-4 w-4 text-orange-600" />
                      {appt.formattedTime}
                    </span>
                  </div>

                  <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 sm:text-sm">
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                      <span>
                        <strong>Recogida:</strong>{" "}
                        {appt.metadata.pickup_address || "-"}
                      </span>
                    </p>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <strong>Destino:</strong>{" "}
                        {appt.metadata.dropoff_address || "-"}
                      </span>
                    </p>
                    {appt.metadata.flight_number && (
                      <p className="flex items-center gap-1.5">
                        <Plane className="h-4 w-4 text-slate-500" />
                        <span>
                          <strong>Vuelo:</strong> {appt.metadata.flight_number}
                        </span>
                      </p>
                    )}
                    {appt.cancellation_reason && (
                      <p className="pt-1 text-xs text-slate-500 italic">
                        Motivo: {appt.cancellation_reason}
                      </p>
                    )}
                  </div>

                  {scope === "active" && (
                    <div className="flex gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRescheduleTarget(appt);
                          setNewDateObj(today);
                          setNewStartAt("");
                        }}
                        className="flex-1 rounded-full"
                      >
                        <CalendarClock className="mr-1.5 h-4 w-4 text-orange-600" />
                        Reprogramar
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setCancelTarget(appt)}
                        className="flex-1 rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <XCircle className="mr-1.5 h-4 w-4" />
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

      {/* MODAL RESPONSIVO CORREGIDO */}
      {isMobile ? (
        <Drawer
          open={!!rescheduleTarget}
          onOpenChange={(open) => !open && setRescheduleTarget(null)}
        >
          <DrawerContent className="flex max-h-[88vh] flex-col">
            <DrawerHeader className="shrink-0 text-left">
              <DrawerTitle>Reprogramar traslado</DrawerTitle>
              <DrawerDescription>
                {rescheduleTarget?.service_name} · Elige nueva fecha y horario.
              </DrawerDescription>
            </DrawerHeader>

            <div className="flex-1 overflow-y-auto px-4 pb-3">
              {ReschedulePickerGrid}
            </div>

            <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3">
              {ConfirmRescheduleButton}
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog
          open={!!rescheduleTarget}
          onOpenChange={(open) => !open && setRescheduleTarget(null)}
        >
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>Reprogramar traslado</DialogTitle>
              <DialogDescription>
                {rescheduleTarget?.service_name} · Elige nueva fecha y horario.
              </DialogDescription>
            </DialogHeader>
            {ReschedulePickerGrid}
            <div className="pt-2">{ConfirmRescheduleButton}</div>
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
            setCancelReason("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cancelar esta reserva?</AlertDialogTitle>
            <AlertDialogDescription>
              Se liberará el espacio del {cancelTarget?.formattedDate} a las{" "}
              {cancelTarget?.formattedTime}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <Input
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Motivo opcional (ej: Cambio de vuelo)"
            className="rounded-xl"
          />

          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">
              Mantener reserva
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelMutation.isPending}
              onClick={() =>
                cancelTarget && cancelMutation.mutate(cancelTarget.id)
              }
              className="rounded-full bg-red-600 text-white hover:bg-red-700"
            >
              {cancelMutation.isPending ? "Cancelando..." : "Sí, cancelar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
