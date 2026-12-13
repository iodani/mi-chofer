import { z } from "zod";
import { internationalPhoneSchema } from "@/features/profile/schemas";
import { coordsSchema, stopPointSchema } from "@/features/booking/schemas";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(250)
  .refine(
    (val) => val === "" || /^https:\/\/.+/i.test(val),
    "Las redes sociales deben empezar con https://"
  )
  .default("");

export const adminManualBookingSchema = z.object({
  serviceId: z.string().regex(UUID_REGEX, "Selecciona un servicio válido."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  startAt: z.string().datetime("Horario inválido."),
  clientName: z.string().trim().min(2, "Nombre requerido.").max(80),
  clientPhone: internationalPhoneSchema,
  clientEmail: z
    .string()
    .trim()
    .email("Correo inválido.")
    .optional()
    .or(z.literal("")),
  pickupAddress: z.string().trim().max(200).optional().default(""),
  pickupCoords: coordsSchema,
  dropoffAddress: z.string().trim().max(200).optional().default(""),
  dropoffCoords: coordsSchema,
  stops: z.array(stopPointSchema).max(5).optional().default([]),
  clientNotes: z.string().trim().max(400).optional().default(""),
});

export const adminActionSchema = z.object({
  action: z.enum(["confirm", "reject", "cancel", "complete", "no_show"]),
  reason: z.string().trim().max(200).optional(),
});

export const createBlockSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Hora de inicio inválida."),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Hora de fin inválida."),
    reason: z.string().trim().max(120).optional().default("Bloqueo manual"),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: "La hora de fin debe ser posterior a la hora de inicio.",
  });

export const updateAvailabilitySchema = z.object({
  rules: z
    .array(
      z.object({
        day_of_week: z.number().int().min(0).max(6),
        is_active: z.boolean(),
        start_time: z.string().regex(/^\d{2}:\d{2}$/),
        end_time: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .length(7),
});

export const updateBusinessMetadataSchema = z.object({
  name: z.string().trim().min(2, "Nombre requerido.").max(60),
  requires_approval: z.boolean(),
  min_advance_minutes: z.coerce.number().int().min(0).max(1440),
  max_advance_days: z.coerce.number().int().min(1).max(180),
  metadata: z.object({
    tagline: z.string().trim().max(120).default(""),
    description: z.string().trim().max(350).default(""),
    phone: z.string().trim().max(25).default(""),
    whatsapp: z
      .string()
      .trim()
      .max(20)
      .transform((v) => v.replace(/[^\d]/g, ""))
      .default(""),
    whatsapp_prefill: z.string().trim().max(250).default(""),
    email: z
      .string()
      .trim()
      .email("Correo de contacto inválido.")
      .or(z.literal(""))
      .default(""),
    coverage_area: z.string().trim().max(150).default(""),
    schedule_summary: z.string().trim().max(100).default(""),
    social: z.object({
      facebook: optionalHttpsUrl,
      instagram: optionalHttpsUrl,
      tiktok: optionalHttpsUrl,
    }),
  }),
});
