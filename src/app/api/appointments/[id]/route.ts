import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAvailableSlots } from "@/features/availability/engine";
import { clientAppointmentPatchSchema } from "@/features/booking/schemas";
import { deleteGoogleCalendarEvent } from "@/features/notifications/google-calendar";
import { notifyAppointmentLifecycle } from "@/features/notifications/email-service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabaseUser = await createClient();
    const {
      data: { user },
    } = await supabaseUser.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = clientAppointmentPatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Acción inválida." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: appointment, error: fetchError } = await admin
      .from("appointments")
      .select("*, businesses(slug, requires_approval)")
      .eq("id", id)
      .single();

    if (fetchError || !appointment) {
      return NextResponse.json(
        { error: "Reserva no encontrada." },
        { status: 404 }
      );
    }

    if (appointment.client_id !== user.id) {
      return NextResponse.json(
        { error: "No tienes permiso para modificar esta reserva." },
        { status: 403 }
      );
    }

    if (!["pending_approval", "confirmed"].includes(appointment.status)) {
      return NextResponse.json(
        { error: "Solo se pueden modificar reservas activas." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (input.action === "cancel") {
      if (appointment.google_calendar_event_id) {
        await deleteGoogleCalendarEvent(
          appointment.business_id,
          appointment.google_calendar_event_id
        );
      }

      const { data: updated, error: updateError } = await admin
        .from("appointments")
        .update({
          status: "cancelled_by_client",
          cancellation_reason: input.reason || "Cancelado por el cliente",
          google_calendar_event_id: null,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (updateError) throw updateError;

      await notifyAppointmentLifecycle({
        appointmentId: updated.id,
        event: "cancelled",
      });

      return NextResponse.json({ appointment: updated });
    }

    const businessSlug = appointment.businesses?.slug || "taxi-vip";
    const availability = await getAvailableSlots({
      businessSlug,
      serviceId: appointment.service_id,
      date: input.newDate,
    });

    const slot = availability.slots.find((s) => s.startAt === input.newStartAt);
    if (!slot) {
      return NextResponse.json(
        { error: "El nuevo horario elegido ya no está disponible." },
        { status: 409 }
      );
    }

    if (appointment.google_calendar_event_id) {
      await deleteGoogleCalendarEvent(
        appointment.business_id,
        appointment.google_calendar_event_id
      );
    }

    const nextStatus = appointment.businesses?.requires_approval
      ? "pending_approval"
      : "confirmed";

    const { data: updated, error: updateError } = await admin
      .from("appointments")
      .update({
        start_at: slot.startAt,
        end_at: slot.endAt,
        occupied_until: slot.occupiedUntil,
        status: nextStatus,
        google_calendar_event_id: null,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      if (updateError.code === "23P01") {
        return NextResponse.json(
          { error: "Ese horario acaba de ser ocupado por otro cliente." },
          { status: 409 }
        );
      }
      throw updateError;
    }

    return NextResponse.json({ appointment: updated });
  } catch {
    return NextResponse.json(
      { error: "Error actualizando la reserva." },
      { status: 500 }
    );
  }
}
