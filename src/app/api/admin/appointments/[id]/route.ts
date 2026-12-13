import { NextResponse } from "next/server";
import { requireBusinessOwner } from "@/features/admin/auth";
import { adminActionSchema } from "@/features/admin/schemas";
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
} from "@/features/notifications/google-calendar";
import { notifyAppointmentLifecycle } from "@/features/notifications/email-service";

const ACTION_TO_STATUS = {
  confirm: "confirmed",
  reject: "rejected",
  cancel: "cancelled_by_owner",
  complete: "completed",
  no_show: "no_show",
} as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const body = await request.json();
    const parsed = adminActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Acción inválida." }, { status: 400 });
    }

    const { action, reason } = parsed.data;

    const { data: appointment, error: fetchError } = await admin
      .from("appointments")
      .select("*, services(name)")
      .eq("id", id)
      .eq("business_id", business.id)
      .single();

    if (fetchError || !appointment) {
      return NextResponse.json(
        { error: "Reserva no encontrada." },
        { status: 404 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      status: ACTION_TO_STATUS[action],
    };

    if (reason && (action === "reject" || action === "cancel")) {
      updatePayload.cancellation_reason = reason;
    }

    let calendarWarning: string | undefined;

    if (action === "confirm" && !appointment.google_calendar_event_id) {
      const meta = (appointment.metadata as Record<string, unknown>) || {};
      const serviceName = appointment.services?.name || "Traslado VIP";
      const calRes = await createGoogleCalendarEvent({
        businessId: business.id,
        summary: `${serviceName} · ${appointment.client_name}`,
        description: [
          `Cliente: ${appointment.client_name}`,
          `Teléfono: ${appointment.client_phone}`,
          `Recogida: ${meta.pickup_address || "-"}`,
          `Destino: ${meta.dropoff_address || "-"}`,
          meta.flight_number ? `Vuelo: ${meta.flight_number}` : null,
          meta.client_notes ? `Notas: ${meta.client_notes}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
        location: (meta.pickup_address as string) || undefined,
        startAt: appointment.start_at,
        endAt: appointment.end_at,
        timezone: business.timezone || "America/New_York",
        attendeeEmail: appointment.client_email,
      });

      if (calRes.ok && calRes.eventId) {
        updatePayload.google_calendar_event_id = calRes.eventId;
      } else if (!calRes.ok) {
        calendarWarning = calRes.error;
      }
    }

    if (action === "cancel" && appointment.google_calendar_event_id) {
      await deleteGoogleCalendarEvent(
        business.id,
        appointment.google_calendar_event_id
      );
      updatePayload.google_calendar_event_id = null;
    }

    const { data: updated, error: updateError } = await admin
      .from("appointments")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) throw updateError;

    if (action === "confirm" || action === "reject" || action === "cancel") {
      await notifyAppointmentLifecycle({
        appointmentId: updated.id,
        event:
          action === "confirm"
            ? "confirmed"
            : action === "reject"
              ? "rejected"
              : "cancelled",
      });
    }

    return NextResponse.json({
      appointment: updated,
      calendarWarning,
    });
  } catch {
    return NextResponse.json(
      { error: "Error actualizando la reserva." },
      { status: 500 }
    );
  }
}
