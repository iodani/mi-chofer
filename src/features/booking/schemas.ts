import { z } from "zod";
import { internationalPhoneSchema } from "@/features/profile/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const createBookingSchema = z.object({
  businessSlug: z.string().min(1).default("taxi-vip"),
  serviceId: z.string().regex(UUID_REGEX, "Selecciona un servicio válido."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  startAt: z.string().datetime("Horario inválido."),
  clientName: z.string().trim().min(2, "Ingresa tu nombre completo.").max(80),
  clientPhone: internationalPhoneSchema,
  pickupAddress: z
    .string()
    .trim()
    .min(4, "Indica la dirección de recogida.")
    .max(200),
  dropoffAddress: z
    .string()
    .trim()
    .min(4, "Indica la dirección de destino.")
    .max(200),
  flightNumber: z.string().trim().max(25).optional().nullable(),
  passengers: z.coerce.number().int().min(1).max(8).default(1),
  clientNotes: z.string().trim().max(400).optional().nullable(),
});

export const clientAppointmentPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("cancel"),
    reason: z.string().trim().max(200).optional(),
  }),
  z.object({
    action: z.literal("reschedule"),
    newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
    newStartAt: z.string().datetime("Horario inválido."),
  }),
]);
