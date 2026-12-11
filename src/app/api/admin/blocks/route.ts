import { NextResponse } from "next/server";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { es } from "date-fns/locale";
import { requireBusinessOwner } from "@/features/admin/auth";
import { createBlockSchema } from "@/features/admin/schemas";

export async function GET() {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const tz = business.timezone || "America/New_York";

    const { data: resource } = await admin
      .from("resources")
      .select("id")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .limit(1)
      .single();

    if (!resource) return NextResponse.json({ items: [] });

    const { data: rows, error } = await admin
      .from("blocked_slots")
      .select("id, start_at, end_at, reason")
      .eq("resource_id", resource.id)
      .gte("end_at", new Date().toISOString())
      .order("start_at", { ascending: true })
      .limit(50);

    if (error) throw error;

    const items = (rows ?? []).map((b) => ({
      id: b.id,
      reason: b.reason,
      formattedRange: `${formatInTimeZone(
        new Date(b.start_at),
        tz,
        "EEE dd MMM · hh:mm a",
        { locale: es }
      )} - ${formatInTimeZone(new Date(b.end_at), tz, "hh:mm a")}`,
    }));

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json(
      { error: "Error cargando bloqueos." },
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
    const parsed = createBlockSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const { data: resource } = await admin
      .from("resources")
      .select("id")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .limit(1)
      .single();

    if (!resource) {
      return NextResponse.json(
        { error: "Recurso no encontrado." },
        { status: 404 }
      );
    }

    const tz = business.timezone || "America/New_York";
    const startAt = fromZonedTime(
      `${parsed.data.date} ${parsed.data.startTime}:00`,
      tz
    );
    const endAt = fromZonedTime(
      `${parsed.data.date} ${parsed.data.endTime}:00`,
      tz
    );

    const { data: block, error } = await admin
      .from("blocked_slots")
      .insert({
        resource_id: resource.id,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        reason: parsed.data.reason,
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ block }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Error creando bloqueo." },
      { status: 500 }
    );
  }
}
