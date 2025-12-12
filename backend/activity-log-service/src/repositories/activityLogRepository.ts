import { db } from '../db';
import { IActivityLog } from '../models/ActivityLog';

export interface CreateLogParams {
  userId: string;
  action: string;
  resource?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export interface FindAllParams {
  limit?: number;
  offset?: number;
  userId?: string;
}

/**
 * Repository for handling Activity Log database operations.
 */
export class ActivityLogRepository {
  /**
   * Inserts a new activity log into the database.
   *
   * @param params - The log details.
   * @returns The inserted activity log.
   */
  async create(params: CreateLogParams): Promise<IActivityLog> {
    const { userId, action, resource, details, ipAddress, userAgent } = params;

    const result = await db
      .insertInto('activity_logs')
      .values({
        user_id: userId,
        action: action,
        resource: resource || null,
        details: details || null,
        ip_address: ipAddress || null,
        user_agent: userAgent || null,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    return result as unknown as IActivityLog;
  }

  /**
   * Finds activity logs with pagination and optional filtering.
   *
   * @param params - Find options (limit, offset, userId).
   * @returns Array of logs and count (currently count is just array length).
   */
  async findAll(params: FindAllParams): Promise<{ logs: IActivityLog[]; count: number }> {
    const { limit = 50, offset = 0, userId } = params;

    let query = db.selectFrom('activity_logs').selectAll();

    if (userId) {
      query = query.where('user_id', '=', userId);
    }

    // Get total count
    let countQuery = db.selectFrom('activity_logs').select(db.fn.count('id').as('count'));

    if (userId) {
      countQuery = countQuery.where('user_id', '=', userId);
    }

    const countResult = await countQuery.executeTakeFirst();
    const totalCount = Number(countResult?.count || 0);

    // Get paginated results
    const logs = await query.orderBy('created_at', 'desc').limit(limit).offset(offset).execute();

    return {
      logs: logs as unknown as IActivityLog[],
      count: totalCount,
    };
  }
}
