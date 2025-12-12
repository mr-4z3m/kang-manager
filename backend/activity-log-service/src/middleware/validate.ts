import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodSchema } from 'zod';
import { error } from '../utils/response';

/**
 * Middleware to validate request data against a Zod schema.
 *
 * This middleware checks `req.body`, `req.query`, and `req.params` against the provided schema.
 * If validation fails, it returns a 400 Bad Request with detailed error messages.
 * If successful, it assigns the parsed (and potentially transformed) data back to the request object.
 *
 * @param schema - The Zod schema to validate against.
 * @returns Express middleware function.
 */
export const validate =
  (schema: ZodSchema) => async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = (await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      })) as Record<string, unknown>;

      // Assign parsed data back to request to ensure type safety and transformations
      if (result.body) req.body = result.body;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (result.query) req.query = result.query as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (result.params) req.params = result.params as any;

      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errorMessages = err.issues.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        error(res, 400, 'Validation failed', errorMessages);
      } else {
        error(res, 500, 'Internal server error');
      }
    }
  };
