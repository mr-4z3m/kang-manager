import dotenv from 'dotenv';

dotenv.config();

interface Config {
  port: number;
  logLevel: string;
  services: {
    auth: string;
    rbac: string;
    kong: string;
    activityLog: string;
  };
  cors: {
    allowedOrigins: string;
    allowedHeaders: string;
  };
}

const getEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${key} is missing`);
  }
  return value;
};

const config: Config = {
  port: parseInt(getEnv('PORT', '8080'), 10),
  logLevel: getEnv('LOG_LEVEL', 'info'),
  services: {
    auth: getEnv('AUTH_SERVICE_URL', 'http://localhost:8081'),
    rbac: getEnv('RBAC_SERVICE_URL', 'http://localhost:8082'),
    kong: getEnv('KONG_ADAPTER_URL', 'http://localhost:8083'),
    activityLog: getEnv('ACTIVITY_LOG_URL', 'http://localhost:8084'),
  },
  cors: {
    allowedOrigins: getEnv('CORS_ALLOWED_ORIGINS', '*'),
    allowedHeaders: getEnv('CORS_ALLOWED_HEADERS', 'Content-Type,Authorization'),
  },
};

export default config;
