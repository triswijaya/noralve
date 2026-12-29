import { z } from "zod";
import { ApiError } from "./errors.js";

/** One line of text without control characters. */
export const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^\P{Cc}*$/u, "Must not contain control characters");

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new ApiError(400, "VALIDATION_FAILED", "Some fields are not valid", {
    fields: result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  });
}
