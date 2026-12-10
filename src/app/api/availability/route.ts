import { NextResponse } from "next/server";
import { z } from "zod";
import { getAvailableSlots } from "@/features/availability/engine";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const querySchema = z.object({
  businessSlug: z.string().min(1).default("taxi-vip"),
  serviceId: z.string().regex(UUID_REGEX, "Servicio inválido."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      businessSlug: searchParams.get("businessSlug") ?? "taxi-vip",
      serviceId: searchParams.get("serviceId"),
      date: searchParams.get("date"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Parámetros inválidos." },
        { status: 400 }
      );
    }

    const result = await getAvailableSlots(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error calculando disponibilidad.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
