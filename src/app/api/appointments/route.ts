import { NextResponse } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { es } from "date-fns/locale";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAvailableSlots } from "@/features/availability/engine";
import { createBookingSchema } from "@/features/booking/schemas";
import { notifyAppointmentLifecycle } from "@/features/notifications/email-service";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scope =
      searchParams.get("scope") === "history" ? "history" : "active";
    const statusFilter = searchParams.get("status") || "all";
    const sortOrder = searchParams.get("sortOrder") === "desc" ? "desc" : "asc";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(
      20,
      Math.max(1, Number(searchParams.get("pageSize") || 6))
    );
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data: business } = await supabase
      .from("businesses")
      .select("timezone")
      .eq("slug", "taxi-vip")
      .single();

    const tz = business?.timezone || "America/New_York";
    const nowIso = new Date().toISOString();

    let query = supabase
      .from("appointments")
      .select(
        "id, start_at, end_at, status, service_id, metadata, cancellation_reason, services(name, duration_minutes, price_cents, currency)",
        { count: "exact" }
      )
      .eq("client_id", user.id);

    if (scope === "active") {
      query = query
        .in("status", ["pending_approval", "confirmed", "in_progress"])
        .gte("start_at", nowIso);
    } else {
      query = query.or(
        `start_at.lt.${nowIso},status.in.(rejected,cancelled_by_client,cancelled_by_owner,completed,no_show)`
      );
    }

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }

    const {
      data: rows,
      count,
      error,
    } = await query
      .order("start_at", { ascending: sortOrder === "asc" })
      .range(from, to);

    if (error) throw error;

    const items = (rows ?? []).map((row) => {
      const srv = Array.isArray(row.services) ? row.services[0] : row.services;
      return {
        id: row.id,
        start_at: row.start_at,
        status: row.status,
        service_id: row.service_id,
        service_name: srv?.name ?? "Servicio",
        duration_minutes: srv?.duration_minutes ?? 60,
        price_cents: srv?.price_cents ?? null,
        currency: srv?.currency ?? "USD",
        cancellation_reason: row.cancellation_reason,
        metadata: (row.metadata as Record<string, unknown>) ?? {},
        formattedDate: formatInTimeZone(
          new Date(row.start_at),
          tz,
          "EEE dd MMM yyyy",
          { locale: es }
        ),
        formattedTime: formatInTimeZone(new Date(row.start_at), tz, "hh:mm a"),
      };
    });

    const total = count ?? 0;

    return NextResponse.json({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch {
    return NextResponse.json(
      { error: "Error consultando tus reservas." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabaseUser = await createClient();
    const {
      data: { user },
    } = await supabaseUser.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para reservar." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    const availability = await getAvailableSlots({
      businessSlug: input.businessSlug,
      serviceId: input.serviceId,
      date: input.date,
    });

    const selectedSlot = availability.slots.find(
      (s) => s.startAt === input.startAt
    );

    if (!selectedSlot) {
      return NextResponse.json(
        { error: "El horario seleccionado ya no está disponible." },
        { status: 409 }
      );
    }

    const admin = createAdminClient();
    const { data: business } = await admin
      .from("businesses")
      .select("id, requires_approval")
      .eq("slug", input.businessSlug)
      .single();

    if (!business) {
      return NextResponse.json(
        { error: "Negocio no encontrado." },
        { status: 404 }
      );
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("email, phone")
      .eq("id", user.id)
      .single();

    if (!profile?.phone) {
      await admin
        .from("profiles")
        .update({ phone: input.clientPhone, full_name: input.clientName })
        .eq("id", user.id);
    }

    const initialStatus = business.requires_approval
      ? "pending_approval"
      : "confirmed";

    const { data: appointment, error: insertError } = await admin
      .from("appointments")
      .insert({
        business_id: business.id,
        resource_id: availability.resourceId,
        service_id: input.serviceId,
        client_id: user.id,
        client_name: input.clientName,
        client_email: profile?.email || user.email,
        client_phone: input.clientPhone,
        start_at: selectedSlot.startAt,
        end_at: selectedSlot.endAt,
        occupied_until: selectedSlot.occupiedUntil,
        status: initialStatus,
        source: "web",
        metadata: {
          pickup_address: input.pickupAddress,
          pickup_coords: input.pickupCoords ?? null,
          dropoff_address: input.dropoffAddress,
          dropoff_coords: input.dropoffCoords ?? null,
          stops: input.stops ?? [],
          flight_number: input.flightNumber || null,
          passengers: input.passengers,
          client_notes: input.clientNotes || null,
        },
      })
      .select("*")
      .single();

    if (insertError) {
      if (insertError.code === "23P01") {
        return NextResponse.json(
          { error: "Ese horario acaba de ser reservado. Elige otro." },
          { status: 409 }
        );
      }
      throw insertError;
    }

    await notifyAppointmentLifecycle({
      appointmentId: appointment.id,
      event: "created",
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo completar la reserva." },
      { status: 500 }
    );
  }
}
