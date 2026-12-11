import { NextResponse } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { es } from "date-fns/locale";
import { requireBusinessOwner } from "@/features/admin/auth";

export async function GET(request: Request) {
  try {
    const ctx = await requireBusinessOwner();
    if (!ctx) {
      return NextResponse.json({ error: "No autorizado." }, { status: 403 });
    }

    const { admin, business } = ctx;
    const tz = business.timezone || "America/New_York";
    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status") || "all";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const pageSize = Math.min(
      25,
      Math.max(1, Number(searchParams.get("pageSize") || 10))
    );
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = admin
      .from("notification_logs")
      .select(
        "id, channel, template_name, recipient, status, attempts, created_at, error_message, appointments!inner(business_id)",
        { count: "exact" }
      )
      .eq("appointments.business_id", business.id);

    if (status !== "all") {
      query = query.eq("status", status);
    }

    const {
      data: rows,
      count,
      error,
    } = await query
      .order("created_at", { ascending: sortOrder === "asc" })
      .range(from, to);

    if (error) throw error;

    const items = (rows ?? []).map((n) => ({
      id: n.id,
      channel: n.channel,
      template_name: n.template_name,
      recipient: n.recipient,
      status: n.status,
      attempts: n.attempts,
      error_message: n.error_message,
      formattedDate: formatInTimeZone(
        new Date(n.created_at),
        tz,
        "dd MMM · hh:mm a",
        { locale: es }
      ),
    }));

    const total = count ?? 0;

    return NextResponse.json({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch {
    return NextResponse.json(
      { error: "Error cargando historial de notificaciones." },
      { status: 500 }
    );
  }
}
