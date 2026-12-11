import { NextResponse } from "next/server";
import { requireBusinessOwner } from "@/features/admin/auth";
import { updateAvailabilitySchema } from "@/features/admin/schemas";

export async function PUT(request: Request) {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const body = await request.json();
    const parsed = updateAvailabilitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Horarios inválidos." },
        { status: 400 }
      );
    }

    for (const r of parsed.data.rules) {
      if (r.end_time <= r.start_time) {
        return NextResponse.json(
          { error: "La hora de cierre debe ser posterior a la apertura." },
          { status: 400 }
        );
      }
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

    await admin
      .from("availability_rules")
      .delete()
      .eq("resource_id", resource.id);

    const { error } = await admin.from("availability_rules").insert(
      parsed.data.rules.map((r) => ({
        resource_id: resource.id,
        day_of_week: r.day_of_week,
        start_time: r.start_time,
        end_time: r.end_time,
        is_active: r.is_active,
      }))
    );

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Error guardando horarios." },
      { status: 500 }
    );
  }
}
