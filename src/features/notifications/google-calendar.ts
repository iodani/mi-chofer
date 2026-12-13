import { createAdminClient } from "@/lib/supabase/admin";

interface CalendarEventInput {
  businessId: string;
  summary: string;
  description: string;
  startAt: string;
  endAt: string;
  timezone: string;
  attendeeEmail?: string | null;
  location?: string | null;
}

async function getValidAccessToken(businessId: string): Promise<{
  ok: boolean;
  accessToken?: string;
  calendarId?: string;
  error?: string;
}> {
  const admin = createAdminClient();
  const { data: integration } = await admin
    .from("business_integrations")
    .select("*")
    .eq("business_id", businessId)
    .single();

  if (!integration?.google_refresh_token) {
    return { ok: false, error: "Google Calendar no está conectado." };
  }

  const now = Date.now();
  const expiresAt = integration.google_token_expires_at
    ? new Date(integration.google_token_expires_at).getTime()
    : 0;

  if (integration.google_access_token && expiresAt > now + 120_000) {
    return {
      ok: true,
      accessToken: integration.google_access_token,
      calendarId: integration.google_calendar_id || "primary",
    };
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        refresh_token: integration.google_refresh_token,
        grant_type: "refresh_token",
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error("Error renovando token Calendar:", errText);

      // Si Google revocó o caducó el refresh_token (ej. 7 días en modo Testing), limpiar token
      if (errText.includes("invalid_grant")) {
        await admin
          .from("business_integrations")
          .update({
            google_access_token: null,
            google_refresh_token: null,
            google_token_expires_at: null,
          })
          .eq("business_id", businessId);
      }

      return {
        ok: false,
        error:
          "La sesión de Google Calendar expiró. Reconéctalo desde el panel.",
      };
    }

    const tokenData = await tokenRes.json();
    const newExpiresAt = new Date(
      Date.now() + (tokenData.expires_in || 3600) * 1000
    ).toISOString();

    await admin
      .from("business_integrations")
      .update({
        google_access_token: tokenData.access_token,
        google_token_expires_at: newExpiresAt,
      })
      .eq("business_id", businessId);

    return {
      ok: true,
      accessToken: tokenData.access_token,
      calendarId: integration.google_calendar_id || "primary",
    };
  } catch {
    return { ok: false, error: "Error de red validando Google Calendar." };
  }
}

export async function verifyGoogleCalendarConnection(businessId: string) {
  const auth = await getValidAccessToken(businessId);
  return {
    connected: auth.ok,
    error: auth.error,
  };
}

export async function createGoogleCalendarEvent(
  input: CalendarEventInput
): Promise<{ ok: boolean; eventId: string | null; error?: string }> {
  const auth = await getValidAccessToken(input.businessId);
  if (!auth.ok || !auth.accessToken) {
    return { ok: false, eventId: null, error: auth.error };
  }

  const eventBody: Record<string, unknown> = {
    summary: input.summary,
    description: input.description,
    location: input.location || undefined,
    start: { dateTime: input.startAt, timeZone: input.timezone },
    end: { dateTime: input.endAt, timeZone: input.timezone },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: 120 },
        { method: "popup", minutes: 30 },
      ],
    },
  };

  if (input.attendeeEmail) {
    eventBody.attendees = [{ email: input.attendeeEmail }];
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        auth.calendarId || "primary"
      )}/events?sendUpdates=all`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventBody),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      console.error("Error creando evento Calendar:", text);
      return {
        ok: false,
        eventId: null,
        error: "Google Calendar rechazó el evento. Verifica reconectar.",
      };
    }

    const created = await res.json();
    return { ok: true, eventId: created.id ?? null };
  } catch {
    return {
      ok: false,
      eventId: null,
      error: "Error conectando con Google Calendar.",
    };
  }
}

export async function deleteGoogleCalendarEvent(
  businessId: string,
  eventId: string
): Promise<void> {
  const auth = await getValidAccessToken(businessId);
  if (!auth.ok || !auth.accessToken || !eventId) return;

  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      auth.calendarId || "primary"
    )}/events/${encodeURIComponent(eventId)}?sendUpdates=all`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${auth.accessToken}` },
    }
  );
}

export async function syncPendingCalendarEvents(businessId: string) {
  const admin = createAdminClient();

  const { data: pendingRows } = await admin
    .from("appointments")
    .select("*, businesses(timezone), services(name)")
    .eq("business_id", businessId)
    .eq("status", "confirmed")
    .is("google_calendar_event_id", null)
    .gte("start_at", new Date().toISOString())
    .order("start_at", { ascending: true })
    .limit(20);

  let syncedCount = 0;

  for (const appt of pendingRows ?? []) {
    const meta = (appt.metadata as Record<string, unknown>) || {};
    const serviceName = appt.services?.name || "Traslado VIP";

    const result = await createGoogleCalendarEvent({
      businessId,
      summary: `${serviceName} · ${appt.client_name}`,
      description: [
        `Cliente: ${appt.client_name}`,
        `Teléfono: ${appt.client_phone}`,
        `Recogida: ${meta.pickup_address || "-"}`,
        `Destino: ${meta.dropoff_address || "-"}`,
        meta.flight_number ? `Vuelo: ${meta.flight_number}` : null,
        meta.client_notes ? `Notas: ${meta.client_notes}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      location: (meta.pickup_address as string) || undefined,
      startAt: appt.start_at,
      endAt: appt.end_at,
      timezone: appt.businesses?.timezone || "America/New_York",
      attendeeEmail: appt.client_email,
    });

    if (result.ok && result.eventId) {
      await admin
        .from("appointments")
        .update({ google_calendar_event_id: result.eventId })
        .eq("id", appt.id);
      syncedCount++;
    }
  }

  return { syncedCount };
}
