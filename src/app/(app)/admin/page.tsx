import { redirect } from "next/navigation";
import { formatInTimeZone } from "date-fns-tz";
import { CalendarCheck2, CalendarX2, Car } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyGoogleCalendarConnection } from "@/features/notifications/google-calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminAppointmentsPanel } from "@/features/admin/components/admin-appointments-panel";
import {
  BlocksPanel,
  BusinessMetadataPanel,
  NotificationLogsPanel,
  ScheduleEditorPanel,
} from "@/features/admin/components/admin-settings-panels";
import type { BusinessMetadata } from "@/features/business/types";

const DAY_LABELS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ calendar?: string; synced?: string }>;
}) {
  const { calendar, synced } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const adminClient = createAdminClient();
  const { data: business } = await adminClient
    .from("businesses")
    .select("*")
    .eq("owner_id", user.id)
    .single();

  if (!business) redirect("/");

  const tz = business.timezone || "America/New_York";
  const todayKey = formatInTimeZone(new Date(), tz, "yyyy-MM-dd");

  const [calendarHealth, { data: services }, { data: resource }] =
    await Promise.all([
      verifyGoogleCalendarConnection(business.id),
      adminClient
        .from("services")
        .select("id, name, duration_minutes")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      adminClient
        .from("resources")
        .select("id")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .limit(1)
        .single(),
    ]);

  const { data: rawRules } = await adminClient
    .from("availability_rules")
    .select("day_of_week, start_time, end_time, is_active")
    .eq("resource_id", resource?.id ?? "");

  const initialRules = [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const found = rawRules?.find((r) => r.day_of_week === d);
    return {
      day_of_week: d,
      dayLabel: DAY_LABELS[d],
      is_active: found ? found.is_active : false,
      start_time: found ? found.start_time.slice(0, 5) : "08:00",
      end_time: found ? found.end_time.slice(0, 5) : "18:00",
    };
  });

  const isCalendarConnected = calendarHealth.connected;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
            <Car className="h-6 w-6 text-orange-600" />
            Panel del Conductor
          </h1>
          <p className="text-xs text-slate-500">{business.name}</p>
        </div>

        <a
          href="/api/admin/google-calendar/connect"
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold shadow-xs transition-colors ${
            isCalendarConnected
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
          }`}
        >
          {isCalendarConnected ? (
            <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
          ) : (
            <CalendarX2 className="h-4 w-4 text-red-600" />
          )}
          {isCalendarConnected
            ? "Calendar conectado"
            : "Calendar desconectado · Reconectar"}
        </a>
      </div>

      {calendar === "connected" && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 sm:text-sm">
          Google Calendar conectado correctamente.
          {Number(synced) > 0 &&
            ` Se sincronizaron automáticamente ${synced} reserva(s) futura(s) pendiente(s).`}
        </div>
      )}

      {calendar === "error" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm">
          No se pudo conectar con Google Calendar. Inténtalo de nuevo.
        </div>
      )}

      <Tabs defaultValue="appointments" className="space-y-5">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-2xl bg-slate-200/70 p-1">
          <TabsTrigger
            value="appointments"
            className="rounded-xl text-xs sm:text-sm"
          >
            Turnos
          </TabsTrigger>
          <TabsTrigger value="blocks" className="rounded-xl text-xs sm:text-sm">
            Bloqueos
          </TabsTrigger>
          <TabsTrigger
            value="schedule"
            className="rounded-xl text-xs sm:text-sm"
          >
            Horarios
          </TabsTrigger>
          <TabsTrigger
            value="business"
            className="rounded-xl text-xs sm:text-sm"
          >
            Negocio y Redes
          </TabsTrigger>
          <TabsTrigger value="logs" className="rounded-xl text-xs sm:text-sm">
            Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appointments">
          <AdminAppointmentsPanel
            businessId={business.id}
            businessSlug={business.slug}
            maxAdvanceDays={business.max_advance_days}
            services={services ?? []}
          />
        </TabsContent>

        <TabsContent value="blocks">
          <BlocksPanel todayKey={todayKey} />
        </TabsContent>

        <TabsContent value="schedule">
          <ScheduleEditorPanel initialRules={initialRules} />
        </TabsContent>

        <TabsContent value="business">
          <BusinessMetadataPanel
            initialBusiness={{
              name: business.name,
              requires_approval: business.requires_approval,
              min_advance_minutes: business.min_advance_minutes,
              max_advance_days: business.max_advance_days,
              metadata: (business.metadata as BusinessMetadata) ?? {},
            }}
          />
        </TabsContent>

        <TabsContent value="logs">
          <NotificationLogsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
