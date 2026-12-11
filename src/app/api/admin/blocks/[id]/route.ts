import { NextResponse } from "next/server";
import { requireBusinessOwner } from "@/features/admin/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const { data: block } = await admin
      .from("blocked_slots")
      .select("id, resources(business_id)")
      .eq("id", id)
      .single();

    const resourceBizId = (block?.resources as { business_id?: string } | null)
      ?.business_id;

    if (!block || resourceBizId !== business.id) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { error } = await admin.from("blocked_slots").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Error eliminando bloqueo." },
      { status: 500 }
    );
  }
}
