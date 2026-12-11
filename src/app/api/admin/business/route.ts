import { NextResponse } from "next/server";
import { requireBusinessOwner } from "@/features/admin/auth";
import { updateBusinessMetadataSchema } from "@/features/admin/schemas";

export async function GET() {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { business } = ctx;
    return NextResponse.json({
      business: {
        id: business.id,
        name: business.name,
        requires_approval: business.requires_approval,
        min_advance_minutes: business.min_advance_minutes,
        max_advance_days: business.max_advance_days,
        metadata: business.metadata ?? {},
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Error cargando configuración del negocio." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const body = await request.json();
    const parsed = updateBusinessMetadataSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await admin
      .from("businesses")
      .update({
        name: parsed.data.name,
        requires_approval: parsed.data.requires_approval,
        min_advance_minutes: parsed.data.min_advance_minutes,
        max_advance_days: parsed.data.max_advance_days,
        metadata: parsed.data.metadata,
      })
      .eq("id", business.id)
      .select(
        "id, name, requires_approval, min_advance_minutes, max_advance_days, metadata"
      )
      .single();

    if (error) throw error;
    return NextResponse.json({ business: updated });
  } catch {
    return NextResponse.json(
      { error: "Error guardando configuración del negocio." },
      { status: 500 }
    );
  }
}
