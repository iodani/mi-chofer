import { Resend } from "resend";
import { formatInTimeZone } from "date-fns-tz";
import { es } from "date-fns/locale";
import { createAdminClient } from "@/lib/supabase/admin";

type NotificationTemplate =
  | "booking_received"
  | "booking_confirmed"
  | "booking_rejected"
  | "booking_cancelled"
  | "driver_new_request"
  | "reminder_2h";

interface DispatchParams {
  appointmentId: string;
  templateName: NotificationTemplate;
  recipientEmail?: string | null;
  idempotencyKey: string;
  subject: string;
  htmlBody: string;
}

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export async function dispatchEmailNotification(params: DispatchParams) {
  if (!params.recipientEmail) {
    return { ok: false, error: "Sin correo destinatario" };
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("notification_logs")
    .select("id, status, attempts")
    .eq("idempotency_key", params.idempotencyKey)
    .single();

  if (existing?.status === "sent") return { ok: true };

  const attempts = (existing?.attempts ?? 0) + 1;
  let logId = existing?.id;

  if (!logId) {
    const { data: createdLog } = await admin
      .from("notification_logs")
      .insert({
        appointment_id: params.appointmentId,
        channel: "email",
        template_name: params.templateName,
        recipient: params.recipientEmail,
        status: "pending",
        attempts,
        idempotency_key: params.idempotencyKey,
      })
      .select("id")
      .single();
    logId = createdLog?.id;
  } else {
    await admin.from("notification_logs").update({ attempts }).eq("id", logId);
  }

  if (!resend) {
    if (logId) {
      await admin
        .from("notification_logs")
        .update({
          status: "failed",
          error_message: "RESEND_API_KEY no configurada",
        })
        .eq("id", logId);
    }
    return { ok: false, error: "RESEND_API_KEY no configurada" };
  }

  try {
    const fromAddress =
      process.env.EMAIL_FROM || "Mi Chofer <onboarding@resend.dev>";

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: params.recipientEmail,
      subject: params.subject,
      html: params.htmlBody,
    });

    if (error) throw new Error(error.message);

    if (logId) {
      await admin
        .from("notification_logs")
        .update({
          status: "sent",
          provider_message_id: data?.id ?? null,
          error_message: null,
          sent_at: new Date().toISOString(),
        })
        .eq("id", logId);
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error enviando email";
    if (logId) {
      await admin
        .from("notification_logs")
        .update({ status: "failed", error_message: message })
        .eq("id", logId);
    }
    return { ok: false, error: message };
  }
}

export async function notifyAppointmentLifecycle(params: {
  appointmentId: string;
  event: "created" | "confirmed" | "rejected" | "cancelled";
}) {
  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select(
      "*, businesses(name, timezone, owner_id, profiles:owner_id(email)), services(name)"
    )
    .eq("id", params.appointmentId)
    .single();

  if (!appt) return;

  const tz = appt.businesses?.timezone || "America/New_York";
  const businessName = appt.businesses?.name || "Mi Chofer";
  const serviceName = appt.services?.name || "Traslado VIP";
  const meta = (appt.metadata as Record<string, unknown>) || {};

  const fecha = formatInTimeZone(
    new Date(appt.start_at),
    tz,
    "EEEE dd 'de' MMMM yyyy",
    { locale: es }
  );
  const hora = formatInTimeZone(new Date(appt.start_at), tz, "hh:mm a");

  const detailsHtml = `
    <div style="background:#f8fafc;padding:16px;border-radius:12px;margin:16px 0;font-size:14px;">
      <p style="margin:4px 0;"><strong>Servicio:</strong> ${serviceName}</p>
      <p style="margin:4px 0;"><strong>Fecha:</strong> ${fecha}</p>
      <p style="margin:4px 0;"><strong>Hora:</strong> ${hora}</p>
      <p style="margin:4px 0;"><strong>Recogida:</strong> ${meta.pickup_address || "-"}</p>
      <p style="margin:4px 0;"><strong>Destino:</strong> ${meta.dropoff_address || "-"}</p>
      ${meta.flight_number ? `<p style="margin:4px 0;"><strong>Vuelo:</strong> ${meta.flight_number}</p>` : ""}
    </div>
  `;

  if (params.event === "created") {
    await dispatchEmailNotification({
      appointmentId: appt.id,
      templateName: "booking_received",
      recipientEmail: appt.client_email,
      idempotencyKey: `appt_${appt.id}_created_client`,
      subject: `Solicitud recibida · ${businessName}`,
      htmlBody: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;">
          <h2 style="color:#ea580c;">¡Recibimos tu solicitud de reserva!</h2>
          <p>Hola <strong>${appt.client_name}</strong>, tu horario quedó apartado temporalmente mientras confirmamos tu traslado.</p>
          ${detailsHtml}
          <p style="font-size:13px;color:#64748b;">Te avisaremos apenas el conductor apruebe el viaje.</p>
        </div>
      `,
    });

    const ownerEmail = (
      appt.businesses as { profiles?: { email?: string } | null } | null
    )?.profiles?.email;

    if (ownerEmail) {
      await dispatchEmailNotification({
        appointmentId: appt.id,
        templateName: "driver_new_request",
        recipientEmail: ownerEmail,
        idempotencyKey: `appt_${appt.id}_created_owner`,
        subject: `Nueva reserva por aprobar · ${appt.client_name}`,
        htmlBody: `
          <div style="font-family:sans-serif;max-width:520px;margin:auto;">
            <h2 style="color:#0f172a;">Nueva solicitud de traslado</h2>
            <p><strong>Cliente:</strong> ${appt.client_name} (${appt.client_phone})</p>
            ${detailsHtml}
            <p>Ingresa a tu Panel del Conductor para aprobar o rechazar.</p>
          </div>
        `,
      });
    }
  }

  if (params.event === "confirmed") {
    await dispatchEmailNotification({
      appointmentId: appt.id,
      templateName: "booking_confirmed",
      recipientEmail: appt.client_email,
      idempotencyKey: `appt_${appt.id}_confirmed_${appt.updated_at}`,
      subject: `✅ Reserva Confirmada · ${businessName}`,
      htmlBody: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;">
          <h2 style="color:#059669;">¡Tu traslado está confirmado!</h2>
          <p>Hola <strong>${appt.client_name}</strong>, el conductor confirmó tu reserva y recibirás la invitación en tu Google Calendar.</p>
          ${detailsHtml}
        </div>
      `,
    });
  }

  if (params.event === "rejected" || params.event === "cancelled") {
    const isRejected = params.event === "rejected";
    await dispatchEmailNotification({
      appointmentId: appt.id,
      templateName: isRejected ? "booking_rejected" : "booking_cancelled",
      recipientEmail: appt.client_email,
      idempotencyKey: `appt_${appt.id}_${params.event}_${appt.updated_at}`,
      subject: isRejected
        ? `Reserva no disponible · ${businessName}`
        : `Reserva cancelada · ${businessName}`,
      htmlBody: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;">
          <h2 style="color:#dc2626;">${
            isRejected ? "Solicitud rechazada" : "Reserva cancelada"
          }</h2>
          <p>Hola <strong>${appt.client_name}</strong>, tu traslado ha sido ${
            isRejected ? "rechazado" : "cancelado"
          }.</p>
          ${appt.cancellation_reason ? `<p><strong>Motivo:</strong> ${appt.cancellation_reason}</p>` : ""}
          ${detailsHtml}
        </div>
      `,
    });
  }
}

export async function sendAppointmentReminder(appointmentId: string) {
  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select("*, businesses(name, timezone), services(name)")
    .eq("id", appointmentId)
    .single();

  if (!appt || appt.status !== "confirmed" || !appt.client_email) {
    return { ok: false, skipped: true };
  }

  const tz = appt.businesses?.timezone || "America/New_York";
  const businessName = appt.businesses?.name || "Mi Chofer";
  const serviceName = appt.services?.name || "Traslado VIP";
  const meta = (appt.metadata as Record<string, unknown>) || {};

  const hora = formatInTimeZone(new Date(appt.start_at), tz, "hh:mm a");
  const fecha = formatInTimeZone(new Date(appt.start_at), tz, "dd/MM/yyyy");

  return dispatchEmailNotification({
    appointmentId: appt.id,
    templateName: "reminder_2h",
    recipientEmail: appt.client_email,
    idempotencyKey: `appt_${appt.id}_reminder_2h`,
    subject: `⏰ Recordatorio: tu traslado hoy a las ${hora} · ${businessName}`,
    htmlBody: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;">
        <h2 style="color:#ea580c;">Recordatorio de tu próximo traslado</h2>
        <p>Hola <strong>${appt.client_name}</strong>, te recordamos tu viaje programado:</p>
        <div style="background:#f8fafc;padding:16px;border-radius:12px;margin:16px 0;font-size:14px;">
          <p style="margin:4px 0;"><strong>Servicio:</strong> ${serviceName}</p>
          <p style="margin:4px 0;"><strong>Fecha y Hora:</strong> ${fecha} · ${hora}</p>
          <p style="margin:4px 0;"><strong>Recogida:</strong> ${meta.pickup_address || "-"}</p>
          <p style="margin:4px 0;"><strong>Destino:</strong> ${meta.dropoff_address || "-"}</p>
        </div>
      </div>
    `,
  });
}

export async function runRemindersAndRetries() {
  const admin = createAdminClient();
  const now = new Date();
  const windowEnd = new Date(now.getTime() + 135 * 60_000);

  const { data: upcoming } = await admin
    .from("appointments")
    .select("id")
    .eq("status", "confirmed")
    .gte("start_at", now.toISOString())
    .lte("start_at", windowEnd.toISOString());

  let remindersProcessed = 0;
  for (const appt of upcoming ?? []) {
    await sendAppointmentReminder(appt.id);
    remindersProcessed++;
  }

  const yesterday = new Date(now.getTime() - 24 * 60 * 60_000);
  const { data: failedLogs } = await admin
    .from("notification_logs")
    .select("id, appointment_id, template_name")
    .eq("status", "failed")
    .lt("attempts", 3)
    .gte("created_at", yesterday.toISOString());

  let retriesProcessed = 0;
  for (const log of failedLogs ?? []) {
    if (log.template_name === "reminder_2h") {
      await sendAppointmentReminder(log.appointment_id);
      retriesProcessed++;
    } else if (log.template_name === "booking_confirmed") {
      await notifyAppointmentLifecycle({
        appointmentId: log.appointment_id,
        event: "confirmed",
      });
      retriesProcessed++;
    } else if (log.template_name === "booking_rejected") {
      await notifyAppointmentLifecycle({
        appointmentId: log.appointment_id,
        event: "rejected",
      });
      retriesProcessed++;
    } else if (log.template_name === "booking_cancelled") {
      await notifyAppointmentLifecycle({
        appointmentId: log.appointment_id,
        event: "cancelled",
      });
      retriesProcessed++;
    }
  }

  return {
    remindersProcessed,
    retriesProcessed,
    checkedAt: now.toISOString(),
  };
}
