import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import config from './config';
import { getDashboard, getServiceDetails } from './handlers/bff';
import logger from './utils/logger';
import { success } from './utils/response';

const app = express();
const PORT = process.env.PORT || 8080;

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
  success(res, 'BFF Service is healthy');
});

// BFF API Routes
app.get('/api/v1/bff/dashboard', getDashboard);
app.get('/api/v1/bff/services/:id/details', getServiceDetails);

// Start server
app.listen(PORT, () => {
  logger.info(`BFF Service listening on port ${PORT}`);
});
