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
  accessToken: string;
  calendarId: string;
} | null> {
  const admin = createAdminClient();
  const { data: integration } = await admin
    .from("business_integrations")
    .select("*")
    .eq("business_id", businessId)
    .single();

  if (!integration?.google_refresh_token) return null;

  const now = Date.now();
  const expiresAt = integration.google_token_expires_at
    ? new Date(integration.google_token_expires_at).getTime()
    : 0;

  if (integration.google_access_token && expiresAt > now + 120_000) {
    return {
      accessToken: integration.google_access_token,
      calendarId: integration.google_calendar_id || "primary",
    };
  }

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
    console.error("Error renovando token Calendar:", await tokenRes.text());
    return null;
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
    accessToken: tokenData.access_token,
    calendarId: integration.google_calendar_id || "primary",
  };
}

export async function createGoogleCalendarEvent(
  input: CalendarEventInput
): Promise<string | null> {
  const auth = await getValidAccessToken(input.businessId);
  if (!auth) return null;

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

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      auth.calendarId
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
    console.error("Error creando evento Calendar:", await res.text());
    return null;
  }

  const created = await res.json();
  return created.id ?? null;
}

export async function deleteGoogleCalendarEvent(
  businessId: string,
  eventId: string
): Promise<void> {
  const auth = await getValidAccessToken(businessId);
  if (!auth || !eventId) return;

  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      auth.calendarId
    )}/events/${encodeURIComponent(eventId)}?sendUpdates=all`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${auth.accessToken}` },
    }
  );
}
