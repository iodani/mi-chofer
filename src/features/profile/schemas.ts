import { z } from "zod";
import { parsePhoneNumberFromString } from "libphonenumber-js";

export const internationalPhoneSchema = z
  .string()
  .trim()
  .min(6, "Ingresa un número de teléfono válido.")
  .max(25, "El número es demasiado largo.")
  .transform((val, ctx) => {
    const parsed = parsePhoneNumberFromString(val);
    if (!parsed || !parsed.isValid()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Usa formato internacional válido con código de país (ej: +1 305 555 0199).",
      });
      return z.NEVER;
    }
    return parsed.number; // Devuelve E.164 limpio, ej: +13055550199
  });

export const updateProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(80, "El nombre es demasiado largo."),
  phone: internationalPhoneSchema,
});
