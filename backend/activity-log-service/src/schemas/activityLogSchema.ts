import { z } from 'zod';

export const createLogSchema = z.object({
  body: z.object({
    user_id: z.string(),
    action: z.string(),
    resource: z.string().optional(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export const listLogsSchema = z.object({
  query: z.object({
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 50)),
    offset: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 0)),
    user_id: z.string().optional(),
  }),
});
