import { z } from 'zod';

const dateSchema = z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);

export function parseDateParam(value: string) {
  return dateSchema.parse(value);
}
