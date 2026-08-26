import type { z } from 'zod';

/**
 * Validiert `data` gegen das Schema. Bei Fehlern wird ein Error mit
 * `status = 400` geworfen, der vom zentralen Error-Handler verarbeitet wird.
 */
export function validate<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.issues.map((i) => i.message).join('; ');
    const err = new Error(message) as Error & { status: number };
    err.status = 400;
    throw err;
  }
  return result.data;
}
