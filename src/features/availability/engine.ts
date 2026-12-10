import { addDays, addMinutes } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AvailableSlot {
  startAt: string;
  endAt: string;
  occupiedUntil: string;
  label: string;
}

export interface DayScheduleRow {
  dayOfWeek: number;
  shortLabel: string;
  isActive: boolean;
  isToday: boolean;
  hoursLabel: string;
}

const SLOT_STEP_MINUTES = 30;

const SHORT_DAYS: Record<number, string> = {
  0: "Dom",
  1: "Lun",
  2: "Mar",
  3: "Mié",
  4: "Jue",
  5: "Vie",
  6: "Sáb",
};

function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return mStr === "00" ? `${h12} ${suffix}` : `${h12}:${mStr} ${suffix}`;
}

export async function getBusinessScheduleStatus(businessSlug = "taxi-vip") {
  const supabase = createAdminClient();

  const { data: business } = await supabase
    .from("businesses")
    .select("id, timezone")
    .eq("slug", businessSlug)
    .eq("is_active", true)
    .single();

  if (!business) {
    return {
      isOpenNow: false,
      todayDayOfWeek: 1,
      schedule: [] as DayScheduleRow[],
    };
  }

  const { data: resource } = await supabase
    .from("resources")
    .select("id")
    .eq("business_id", business.id)
    .eq("is_active", true)
    .limit(1)
    .single();

  if (!resource) {
    return {
      isOpenNow: false,
      todayDayOfWeek: 1,
      schedule: [] as DayScheduleRow[],
    };
  }

  const { data: rules } = await supabase
    .from("availability_rules")
    .select("day_of_week, start_time, end_time, is_active")
    .eq("resource_id", resource.id);

  const tz = business.timezone || "America/New_York";
  const now = new Date();
  const isoDay = Number(formatInTimeZone(now, tz, "i")); // 1=Lun .. 7=Dom
  const todayDayOfWeek = isoDay % 7;
  const currentTimeStr = formatInTimeZone(now, tz, "HH:mm:ss");

  const todayRule = rules?.find(
    (r) => r.day_of_week === todayDayOfWeek && r.is_active
  );

  const isOpenNow = Boolean(
    todayRule &&
    currentTimeStr >= todayRule.start_time &&
    currentTimeStr <= todayRule.end_time
  );

  const orderedDays = [1, 2, 3, 4, 5, 6, 0];
  const schedule: DayScheduleRow[] = orderedDays.map((d) => {
    const found = rules?.find((r) => r.day_of_week === d);
    const active = Boolean(found?.is_active);
    return {
      dayOfWeek: d,
      shortLabel: SHORT_DAYS[d],
      isActive: active,
      isToday: d === todayDayOfWeek,
      hoursLabel:
        active && found
          ? `${formatTime12h(found.start_time)} – ${formatTime12h(found.end_time)}`
          : "Cerrado",
    };
  });

  return { isOpenNow, todayDayOfWeek, schedule };
}

export async function getAvailableSlots(params: {
  businessSlug: string;
  serviceId: string;
  date: string;
  resourceId?: string;
}): Promise<{
  timezone: string;
  resourceId: string;
  slots: AvailableSlot[];
}> {
  const { businessSlug, serviceId, date } = params;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Formato de fecha inválido.");
  }

  const supabase = createAdminClient();

  const { data: business, error: bizError } = await supabase
    .from("businesses")
    .select("id, timezone, min_advance_minutes, max_advance_days")
    .eq("slug", businessSlug)
    .eq("is_active", true)
    .single();

  if (bizError || !business) {
    throw new Error("Negocio no encontrado.");
  }

  const { data: service, error: srvError } = await supabase
    .from("services")
    .select("id, duration_minutes, buffer_after_minutes")
    .eq("id", serviceId)
    .eq("business_id", business.id)
    .eq("is_active", true)
    .single();

  if (srvError || !service) {
    throw new Error("Servicio no encontrado.");
  }

  let resourceQuery = supabase
    .from("resources")
    .select("id")
    .eq("business_id", business.id)
    .eq("is_active", true);

  if (params.resourceId) {
    resourceQuery = resourceQuery.eq("id", params.resourceId);
  }

  const { data: resources, error: resError } = await resourceQuery.limit(1);
  if (resError || !resources || resources.length === 0) {
    throw new Error("No hay conductor disponible.");
  }
  const resourceId = resources[0].id;

  const tz = business.timezone;
  const dayStartUtc = fromZonedTime(`${date} 00:00:00`, tz);
  const dayEndUtc = fromZonedTime(`${date} 23:59:59`, tz);

  const now = new Date();
  const minAllowedStart = addMinutes(now, business.min_advance_minutes);
  const maxAllowedDate = addDays(now, business.max_advance_days);

  if (dayStartUtc > maxAllowedDate) {
    return { timezone: tz, resourceId, slots: [] };
  }

  const isoDay = Number(formatInTimeZone(dayStartUtc, tz, "i"));
  const dayOfWeek = isoDay % 7;

  const { data: rules } = await supabase
    .from("availability_rules")
    .select("start_time, end_time")
    .eq("resource_id", resourceId)
    .eq("day_of_week", dayOfWeek)
    .eq("is_active", true)
    .order("start_time", { ascending: true });

  if (!rules || rules.length === 0) {
    return { timezone: tz, resourceId, slots: [] };
  }

  const { data: blockedSlots } = await supabase
    .from("blocked_slots")
    .select("start_at, end_at")
    .eq("resource_id", resourceId)
    .lt("start_at", dayEndUtc.toISOString())
    .gt("end_at", dayStartUtc.toISOString());

  const { data: activeAppointments } = await supabase
    .from("appointments")
    .select("start_at, occupied_until")
    .eq("resource_id", resourceId)
    .in("status", ["pending_approval", "confirmed"])
    .lt("start_at", dayEndUtc.toISOString())
    .gt("occupied_until", dayStartUtc.toISOString());

  const busyIntervals = [
    ...(blockedSlots ?? []).map((b) => ({
      start: new Date(b.start_at),
      end: new Date(b.end_at),
    })),
    ...(activeAppointments ?? []).map((a) => ({
      start: new Date(a.start_at),
      end: new Date(a.occupied_until),
    })),
  ];

  const availableSlots: AvailableSlot[] = [];

  for (const rule of rules) {
    const ruleStartUtc = fromZonedTime(`${date} ${rule.start_time}`, tz);
    const ruleEndUtc = fromZonedTime(`${date} ${rule.end_time}`, tz);
    let cursor = ruleStartUtc;

    while (true) {
      const slotStart = cursor;
      const slotEnd = addMinutes(slotStart, service.duration_minutes);
      const slotOccupiedUntil = addMinutes(
        slotEnd,
        service.buffer_after_minutes
      );

      if (slotEnd > ruleEndUtc) break;

      const isAfterMinAdvance = slotStart >= minAllowedStart;
      const hasCollision = busyIntervals.some(
        (busy) => slotStart < busy.end && slotOccupiedUntil > busy.start
      );

      if (isAfterMinAdvance && !hasCollision) {
        availableSlots.push({
          startAt: slotStart.toISOString(),
          endAt: slotEnd.toISOString(),
          occupiedUntil: slotOccupiedUntil.toISOString(),
          label: formatInTimeZone(slotStart, tz, "hh:mm a"),
        });
      }

      cursor = addMinutes(cursor, SLOT_STEP_MINUTES);
    }
  }

  return { timezone: tz, resourceId, slots: availableSlots };
}
