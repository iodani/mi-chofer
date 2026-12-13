import { NextResponse } from "next/server";
import { addDays } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { es } from "date-fns/locale";
import { requireBusinessOwner } from "@/features/admin/auth";
import { adminManualBookingSchema } from "@/features/admin/schemas";
import { getAvailableSlots } from "@/features/availability/engine";
import { createGoogleCalendarEvent } from "@/features/notifications/google-calendar";
import { notifyAppointmentLifecycle } from "@/features/notifications/email-service";

export async function GET(request: Request) {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const tz = business.timezone || "America/New_York";
    const { searchParams } = new URL(request.url);

    const tab = searchParams.get("tab") || "pending";
    const range = searchParams.get("range") || "all";
    const rawSearch = (searchParams.get("search") || "")
      .replace(/[,()%*]/g, "")
      .trim();
    const sortBy =
      searchParams.get("sortBy") === "created_at" ? "created_at" : "start_at";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(
      25,
      Math.max(1, Number(searchParams.get("pageSize") || 8))
    );
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = admin
      .from("appointments")
      .select("*, services(name, duration_minutes, price_cents, currency)", {
        count: "exact",
      })
      .eq("business_id", business.id);

    if (tab === "pending") {
      query = query.eq("status", "pending_approval");
    } else if (tab === "agenda") {
      query = query.in("status", ["confirmed", "in_progress"]);
      const now = new Date();
      const todayKey = formatInTimeZone(now, tz, "yyyy-MM-dd");
      if (range === "today") {
        const start = fromZonedTime(`${todayKey} 00:00:00`, tz).toISOString();
        const end = fromZonedTime(`${todayKey} 23:59:59`, tz).toISOString();
        query = query.gte("start_at", start).lte("start_at", end);
      } else if (range === "week") {
        const start = fromZonedTime(`${todayKey} 00:00:00`, tz).toISOString();
        const weekKey = formatInTimeZone(addDays(now, 7), tz, "yyyy-MM-dd");
        const end = fromZonedTime(`${weekKey} 23:59:59`, tz).toISOString();
        query = query.gte("start_at", start).lte("start_at", end);
      }
    } else {
      query = query.not(
        "status",
        "in",
        '("pending_approval","confirmed","in_progress")'
      );
    }

    if (rawSearch) {
      query = query.or(
        `client_name.ilike.%${rawSearch}%,client_phone.ilike.%${rawSearch}%`
      );
    }

    const {
      data: rows,
      count,
      error,
    } = await query
      .order(sortBy, { ascending: sortOrder === "asc" })
      .range(from, to);

    if (error) throw error;

    const todayKey = formatInTimeZone(new Date(), tz, "yyyy-MM-dd");
    const todayStart = fromZonedTime(`${todayKey} 00:00:00`, tz).toISOString();
    const todayEnd = fromZonedTime(`${todayKey} 23:59:59`, tz).toISOString();

    const [{ count: pendingCount }, { count: todayConfirmedCount }] =
      await Promise.all([
        admin
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("business_id", business.id)
          .eq("status", "pending_approval"),
        admin
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .eq("business_id", business.id)
          .in("status", ["confirmed", "in_progress"])
          .gte("start_at", todayStart)
          .lte("start_at", todayEnd),
      ]);

    const items = (rows ?? []).map((row) => {
      const srv = Array.isArray(row.services) ? row.services[0] : row.services;
      const startDate = new Date(row.start_at);
      return {
        id: row.id,
        start_at: row.start_at,
        end_at: row.end_at,
        status: row.status,
        source: row.source,
        client_name: row.client_name,
        client_phone: row.client_phone,
        client_email: row.client_email,
        cancellation_reason: row.cancellation_reason,
        service_name: srv?.name ?? "Servicio",
        duration_minutes: srv?.duration_minutes ?? 60,
        final_fare_cents: row.final_fare_cents,
        metadata: (row.metadata as Record<string, unknown>) ?? {},
        formattedDate: formatInTimeZone(startDate, tz, "EEE dd MMM yyyy", {
          locale: es,
        }),
        formattedTime: formatInTimeZone(startDate, tz, "hh:mm a"),
      };
    });

    const total = count ?? 0;

    return NextResponse.json({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      kpis: {
        pendingCount: pendingCount ?? 0,
        todayConfirmedCount: todayConfirmedCount ?? 0,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Error cargando agenda." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const body = await request.json();
    const parsed = adminManualBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const availability = await getAvailableSlots({
      businessSlug: business.slug,
      serviceId: input.serviceId,
      date: input.date,
    });

    const slot = availability.slots.find((s) => s.startAt === input.startAt);
    if (!slot) {
      return NextResponse.json(
        { error: "Ese horario no está disponible." },
        { status: 409 }
      );
    }

    const { data: srv } = await admin
      .from("services")
      .select("name")
      .eq("id", input.serviceId)
      .single();

    const calRes = await createGoogleCalendarEvent({
      businessId: business.id,
      summary: `${srv?.name || "Traslado"} · ${input.clientName}`,
      description: [
        `Cliente: ${input.clientName}`,
        `Teléfono: ${input.clientPhone}`,
        `Recogida: ${input.pickupAddress || "Coordinado por teléfono"}`,
        `Destino: ${input.dropoffAddress || "Coordinado por teléfono"}`,
        input.clientNotes ? `Notas: ${input.clientNotes}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      location: input.pickupAddress || undefined,
      startAt: slot.startAt,
      endAt: slot.endAt,
      timezone: business.timezone || "America/New_York",
      attendeeEmail: input.clientEmail || null,
    });

    const { data: appointment, error: insertError } = await admin
      .from("appointments")
      .insert({
        business_id: business.id,
        resource_id: availability.resourceId,
        service_id: input.serviceId,
        client_id: null,
        client_name: input.clientName,
        client_email: input.clientEmail || null,
        client_phone: input.clientPhone,
        start_at: slot.startAt,
        end_at: slot.endAt,
        occupied_until: slot.occupiedUntil,
        status: "confirmed",
        source: "manual_phone",
        google_calendar_event_id: calRes.eventId,
        metadata: {
          pickup_address: input.pickupAddress || "Coordinado por teléfono",
          pickup_coords: input.pickupCoords ?? null,
          dropoff_address: input.dropoffAddress || "Coordinado por teléfono",
          dropoff_coords: input.dropoffCoords ?? null,
          stops: input.stops ?? [],
          client_notes: input.clientNotes || "Reserva manual del conductor",
        },
      })
      .select("*")
      .single();

    if (insertError) {
      if (insertError.code === "23P01") {
        return NextResponse.json(
          { error: "Conflicto de horario con otra reserva." },
          { status: 409 }
        );
      }
      throw insertError;
    }

    if (appointment.client_email) {
      await notifyAppointmentLifecycle({
        appointmentId: appointment.id,
        event: "confirmed",
      });
    }

    return NextResponse.json(
      {
        appointment,
        calendarWarning: calRes.ok ? undefined : calRes.error,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Error creando reserva manual." },
      { status: 500 }
    );
  }
}
