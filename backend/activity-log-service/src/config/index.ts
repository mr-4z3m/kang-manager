import dotenv from 'dotenv';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
dotenv.config({ quiet: true } as any);

// Determine default log level based on NODE_ENV
// 'debug' for development to see more details
// 'info' for other environments to reduce noise
const nodeEnv = process.env.NODE_ENV || 'development';
const defaultLogLevel = nodeEnv === 'development' ? 'debug' : 'info';

export const config = {
  port: process.env.PORT || 3000,
  logLevel: process.env.LOG_LEVEL || defaultLogLevel,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'kang',
    password: process.env.DB_PASSWORD || 'kang_password',
    database: process.env.DB_NAME || 'kang_db',
  },
  cors: {
    allowedOrigins: process.env.CORS_ALLOWED_ORIGINS || '*',
    allowedHeaders: process.env.CORS_ALLOWED_HEADERS || 'Content-Type,Authorization',
  },
};
