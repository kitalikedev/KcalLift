import { z } from "zod";

export const apiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  fields: z.record(z.string(), z.string()).optional(),
});

export const paginationMetaSchema = z.object({
  page: z.number().int().positive(),
  page_size: z.number().int().positive(),
  total_items: z.number().int().nonnegative(),
  total_pages: z.number().int().nonnegative(),
});

export const apiMetaSchema = z.object({
  request_id: z.string().min(1),
  cache: z.enum(["HIT", "MISS"]).optional(),
  pagination: paginationMetaSchema.optional(),
});

export function createApiEnvelopeSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.union([
    z.object({
      data: dataSchema,
      meta: apiMetaSchema,
      error: z.null(),
    }),
    z.object({
      data: z.null(),
      meta: apiMetaSchema,
      error: apiErrorSchema,
    }),
  ]);
}

export const rawApiEnvelopeSchema = createApiEnvelopeSchema(z.unknown());
