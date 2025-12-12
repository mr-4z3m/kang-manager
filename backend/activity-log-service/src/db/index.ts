import { Generated, Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { config } from '../config';
import logger from '../utils/logger';

// Database Interface
export interface ActivityLogsTable {
  id: Generated<number>;
  user_id: string;
  action: string;
  resource: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: Generated<Date>;
}

export interface Database {
  activity_logs: ActivityLogsTable;
}

/**
 * Database Connection Pool
 *
 * Use a connection pool to manage database connections efficiently.
 * This avoids the overhead of establishing a new connection for every request.
 *
 * Configuration is loaded from environment variables with safe defaults for local development.
 */
const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
});

export const db = new Kysely<Database>({
  dialect: new PostgresDialect({
    pool,
  }),
});

// Log successful connection to verify configuration on startup
pool.on('connect', () => {
  logger.info('Connected to PostgreSQL database');
});

// Handle unexpected errors on idle clients to prevent the application from running in an undefined state
pool.on('error', (err) => {
  logger.error('Unexpected error on idle client', err);
  process.exit(-1);
});

export { pool };
