import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { syncPendingCalendarEvents } from "@/features/notifications/google-calendar";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const businessId = searchParams.get("state");

  if (!code || !businessId) {
    return NextResponse.redirect(`${origin}/admin?calendar=error`);
  }

  const supabaseUser = await createClient();
  const {
    data: { user },
  } = await supabaseUser.auth.getUser();

  if (!user) return NextResponse.redirect(`${origin}/`);

  const admin = createAdminClient();
  const { data: business } = await admin
    .from("businesses")
    .select("id")
    .eq("id", businessId)
    .eq("owner_id", user.id)
    .single();

  if (!business) {
    return NextResponse.redirect(`${origin}/admin?calendar=unauthorized`);
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${origin}/api/admin/google-calendar/callback`,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    console.error("Error OAuth Calendar:", await tokenRes.text());
    return NextResponse.redirect(`${origin}/admin?calendar=error`);
  }

  const tokens = await tokenRes.json();
  const expiresAt = new Date(
    Date.now() + (tokens.expires_in || 3600) * 1000
  ).toISOString();

  const payload: Record<string, unknown> = {
    business_id: business.id,
    google_calendar_id: "primary",
    google_access_token: tokens.access_token,
    google_token_expires_at: expiresAt,
  };

  if (tokens.refresh_token) {
    payload.google_refresh_token = tokens.refresh_token;
  }

  await admin
    .from("business_integrations")
    .upsert(payload, { onConflict: "business_id" });

  const { syncedCount } = await syncPendingCalendarEvents(business.id);

  return NextResponse.redirect(
    `${origin}/admin?calendar=connected&synced=${syncedCount}`
  );
}
