import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import 'express-async-errors';
import { config } from './config';
import { ActivityLogHandler } from './handlers/activityLog';
import { errorHandler } from './middleware/errorHandler';
import { validate } from './middleware/validate';
import { createLogSchema, listLogsSchema } from './schemas/activityLogSchema';
import logger from './utils/logger';
import { success } from './utils/response';

const app = express();
const PORT = config.port;

// Initialize Handler
const handler = new ActivityLogHandler();

// Middleware
app.use(express.json());
app.use(
  cors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      const allowedOrigins = config.cors.allowedOrigins.split(',');
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    allowedHeaders: config.cors.allowedHeaders.split(','),
    credentials: true,
  })
);

// Logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (req: Request, res: Response) => {
  success(res, 'Activity Log Service is healthy');
});

// API Routes
app.post(
  '/api/v1/logs',
  validate(createLogSchema),
  handler.createLog as unknown as express.RequestHandler,
);
app.get(
  '/api/v1/logs',
  validate(listLogsSchema),
  handler.listLogs as unknown as express.RequestHandler,
);

// Error Handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  logger.info(`Activity Log Service listening on port ${PORT}`);
});
