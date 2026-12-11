"use client";

import { useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Ban,
  Bell,
  Clock,
  Loader2,
  RefreshCw,
  Save,
  Settings2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import type { BusinessMetadata } from "@/features/business/types";

interface RuleItem {
  day_of_week: number;
  dayLabel: string;
  is_active: boolean;
  start_time: string;
  end_time: string;
}

interface BlockItem {
  id: string;
  reason: string | null;
  formattedRange: string;
}

interface LogItem {
  id: string;
  channel: string;
  template_name: string;
  recipient: string;
  status: string;
  attempts: number;
  formattedDate: string;
  error_message: string | null;
}

export function BlocksPanel({ todayKey }: { todayKey: string }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(todayKey);
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("14:00");
  const [reason, setReason] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-blocks"],
    queryFn: async () => {
      const res = await fetch("/api/admin/blocks");
      return (await res.json()) as { items: BlockItem[] };
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, startTime, endTime, reason }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo bloquear.");
      return json;
    },
    onSuccess: () => {
      toast.success("Horario bloqueado.");
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-blocks"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/blocks/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Error eliminando bloqueo.");
    },
    onSuccess: () => {
      toast.success("Bloqueo eliminado.");
      queryClient.invalidateQueries({ queryKey: ["admin-blocks"] });
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
  });

  const blocks = data?.items ?? [];

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-slate-200 bg-white py-5 shadow-xs">
        <CardContent className="px-5 py-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-3"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Ban className="h-4 w-4 text-orange-600" />
              Bloquear rango horario
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-3 space-y-1 sm:col-span-1">
                <Label>Fecha</Label>
                <Input
                  type="date"
                  min={todayKey}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label>Desde</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label>Hasta</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Motivo (opcional)</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej: Mantenimiento del vehículo, Almuerzo"
                className="h-10 rounded-xl"
              />
            </div>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="h-10 w-full rounded-full bg-slate-900 text-white hover:bg-slate-800"
            >
              {createMutation.isPending ? "Bloqueando..." : "Crear Bloqueo"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {blocks.length === 0 ? (
          <p className="text-center text-sm text-slate-500">
            No hay bloqueos próximos programados.
          </p>
        ) : (
          blocks.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-sm"
            >
              <div>
                <p className="font-semibold text-slate-900">
                  {b.formattedRange}
                </p>
                <p className="text-xs text-slate-500">
                  {b.reason || "Bloqueo manual"}
                </p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => deleteMutation.mutate(b.id)}
                className="text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ScheduleEditorPanel({
  initialRules,
}: {
  initialRules: RuleItem[];
}) {
  const queryClient = useQueryClient();
  const [rules, setRules] = useState<RuleItem[]>(initialRules);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error guardando horarios");
      return json;
    },
    onSuccess: () => {
      toast.success("Horarios semanales actualizados.");
      queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Card className="rounded-2xl border-slate-200 bg-white py-5 shadow-xs">
      <CardContent className="space-y-4 px-5 py-0">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Clock className="h-4 w-4 text-orange-600" />
          Horarios de atención semanal
        </h3>
        <div className="space-y-2.5">
          {rules.map((rule, idx) => (
            <div
              key={rule.day_of_week}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3"
            >
              <div className="flex min-w-[130px] items-center gap-2.5">
                <Switch
                  checked={rule.is_active}
                  onCheckedChange={(checked) => {
                    const copy = [...rules];
                    copy[idx] = { ...rule, is_active: checked };
                    setRules(copy);
                  }}
                />
                <span className="text-sm font-semibold text-slate-800">
                  {rule.dayLabel}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Input
                  type="time"
                  disabled={!rule.is_active}
                  value={rule.start_time}
                  onChange={(e) => {
                    const copy = [...rules];
                    copy[idx] = { ...rule, start_time: e.target.value };
                    setRules(copy);
                  }}
                  className="h-9 w-[112px] rounded-xl bg-white text-xs"
                />
                <span className="text-xs text-slate-400">a</span>
                <Input
                  type="time"
                  disabled={!rule.is_active}
                  value={rule.end_time}
                  onChange={(e) => {
                    const copy = [...rules];
                    copy[idx] = { ...rule, end_time: e.target.value };
                    setRules(copy);
                  }}
                  className="h-9 w-[112px] rounded-xl bg-white text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          className="h-11 w-full rounded-full bg-orange-600 text-white hover:bg-orange-700"
        >
          <Save className="mr-2 h-4 w-4" />
          {mutation.isPending ? "Guardando..." : "Guardar Horarios"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function BusinessMetadataPanel({
  initialBusiness,
}: {
  initialBusiness: {
    name: string;
    requires_approval: boolean;
    min_advance_minutes: number;
    max_advance_days: number;
    metadata: BusinessMetadata;
  };
}) {
  const [name, setName] = useState(initialBusiness.name);
  const [requiresApproval, setRequiresApproval] = useState(
    initialBusiness.requires_approval
  );
  const [minAdvance, setMinAdvance] = useState(
    String(initialBusiness.min_advance_minutes)
  );
  const [maxDays, setMaxDays] = useState(
    String(initialBusiness.max_advance_days)
  );

  const meta = initialBusiness.metadata;
  const [tagline, setTagline] = useState(meta.tagline || "");
  const [description, setDescription] = useState(meta.description || "");
  const [phone, setPhone] = useState(meta.phone || "");
  const [whatsapp, setWhatsapp] = useState(meta.whatsapp || "");
  const [whatsappPrefill, setWhatsappPrefill] = useState(
    meta.whatsapp_prefill || ""
  );
  const [email, setEmail] = useState(meta.email || "");
  const [coverageArea, setCoverageArea] = useState(meta.coverage_area || "");
  const [scheduleSummary, setScheduleSummary] = useState(
    meta.schedule_summary || ""
  );
  const [facebook, setFacebook] = useState(meta.social?.facebook || "");
  const [instagram, setInstagram] = useState(meta.social?.instagram || "");
  const [tiktok, setTiktok] = useState(meta.social?.tiktok || "");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/business", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          requires_approval: requiresApproval,
          min_advance_minutes: Number(minAdvance),
          max_advance_days: Number(maxDays),
          metadata: {
            tagline,
            description,
            phone,
            whatsapp,
            whatsapp_prefill: whatsappPrefill,
            email,
            coverage_area: coverageArea,
            schedule_summary: scheduleSummary,
            social: { facebook, instagram, tiktok },
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error guardando negocio.");
      return json;
    },
    onSuccess: () => {
      toast.success("Datos públicos del negocio actualizados.");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <Card className="rounded-2xl border-slate-200 bg-white py-5 shadow-xs">
      <CardContent className="px-5 py-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-4"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Settings2 className="h-4 w-4 text-orange-600" />
            Información Pública, Reglas y Redes
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Nombre comercial</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
              <Label className="text-xs sm:text-sm">
                Aprobar reservas manualmente
              </Label>
              <Switch
                checked={requiresApproval}
                onCheckedChange={setRequiresApproval}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Anticipación mínima (min)</Label>
              <Input
                type="number"
                min={0}
                value={minAdvance}
                onChange={(e) => setMinAdvance(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label>Máximo días a futuro</Label>
              <Input
                type="number"
                min={1}
                value={maxDays}
                onChange={(e) => setMaxDays(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Descripción (About Us)</Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Zona de cobertura</Label>
              <Input
                value={coverageArea}
                onChange={(e) => setCoverageArea(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label>Resumen de horario</Label>
              <Input
                value={scheduleSummary}
                onChange={(e) => setScheduleSummary(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Teléfono visible</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label>WhatsApp (solo dígitos)</Label>
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="13050000000"
                className="h-10 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label>Correo de contacto</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Mensaje predefinido de WhatsApp</Label>
            <Input
              value={whatsappPrefill}
              onChange={(e) => setWhatsappPrefill(e.target.value)}
              className="h-10 rounded-xl"
            />
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-600 uppercase">
              Redes Sociales (vacío = no se muestra en el Footer)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <Input
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://facebook.com/..."
                className="h-9 rounded-xl bg-white text-xs"
              />
              <Input
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://instagram.com/..."
                className="h-9 rounded-xl bg-white text-xs"
              />
              <Input
                value={tiktok}
                onChange={(e) => setTiktok(e.target.value)}
                placeholder="https://tiktok.com/@..."
                className="h-9 rounded-xl bg-white text-xs"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={mutation.isPending}
            className="h-11 w-full rounded-full bg-orange-600 text-white hover:bg-orange-700"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Guardar Configuración Pública
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function NotificationLogsPanel() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-notifications", status, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        status,
        page: String(page),
        pageSize: "10",
      });
      const res = await fetch(`/api/admin/notifications?${params.toString()}`);
      return (await res.json()) as {
        items: LogItem[];
        totalPages: number;
      };
    },
    placeholderData: keepPreviousData,
  });

  const cronMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/cron/reminders", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error ejecutando cron");
      return json as { remindersProcessed: number; retriesProcessed: number };
    },
    onSuccess: (res) => {
      toast.success(
        `Recordatorios: ${res.remindersProcessed} · Reintentos: ${res.retriesProcessed}`
      );
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
    },
    onError: (err) => toast.error(err.message),
  });

  const logs = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <Card className="rounded-2xl border-slate-200 bg-white py-5 shadow-xs">
      <CardContent className="space-y-4 px-5 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Bell className="h-4 w-4 text-orange-600" />
            Logs de Notificaciones
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="all">Todos</option>
              <option value="sent">Enviados</option>
              <option value="failed">Fallidos</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={cronMutation.isPending}
              onClick={() => cronMutation.mutate()}
              className="h-9 rounded-full text-xs"
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${
                  cronMutation.isPending ? "animate-spin" : ""
                }`}
              />
              Ejecutar recordatorios
            </Button>
          </div>
        </div>

        {isLoading ? (
          <p className="py-6 text-center text-xs text-slate-500">Cargando...</p>
        ) : logs.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Sin registros para este filtro.
          </p>
        ) : (
          <div className="space-y-2">
            {logs.map((n) => (
              <div
                key={n.id}
                className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {n.template_name} · {n.channel}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      n.status === "sent"
                        ? "bg-emerald-100 text-emerald-800"
                        : n.status === "failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {n.status} ({n.attempts} int.)
                  </span>
                </div>
                <p className="text-slate-600">Para: {n.recipient}</p>
                <p className="font-mono text-[11px] text-slate-400">
                  {n.formattedDate}
                </p>
                {n.error_message && (
                  <p className="text-red-600">Error: {n.error_message}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <Pagination>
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
      </CardContent>
    </Card>
  );
}
