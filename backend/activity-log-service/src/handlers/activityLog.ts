import { RequestHandler } from 'express';
import { z } from 'zod';
import { createLogSchema, listLogsSchema } from '../schemas/activityLogSchema';
import { ActivityLogService } from '../services/activityLogService';
import { success } from '../utils/response';

export type CreateLogRequest = z.infer<typeof createLogSchema>['body'];
export type ListLogsQuery = z.infer<typeof listLogsSchema>['query'];

export class ActivityLogHandler {
  private service: ActivityLogService;

  constructor(service?: ActivityLogService) {
    this.service = service || new ActivityLogService();
  }

  /**
   * Creates a new activity log.
   *
   * This endpoint receives log details from the request body and metadata from headers/IP.
   * It delegates the creation logic to the ActivityLogService.
   *
   * @route POST /api/v1/logs
   * @param req - Express Request object containing user_id, action, resource, and details in body.
   * @param res - Express Response object.
   */
  createLog: RequestHandler<Record<string, never>, Record<string, never>, CreateLogRequest> =
    async (req, res, _next) => {
      const { user_id, action, resource, details } = req.body;

      // Metadata from request
      const ipAddress = req.ip;
      const userAgent = req.get('user-agent');

      const log = await this.service.createLog({
        userId: user_id,
        action,
        resource,
        details,
        ipAddress,
        userAgent,
      });

      success(res, 'Activity log created', log);
    };

  /**
   * Lists activity logs with pagination and filtering.
   *
   * This endpoint retrieves logs based on query parameters (limit, offset, user_id).
   *
   * @route GET /api/v1/logs
   * @param req - Express Request object containing query parameters.
   * @param res - Express Response object.
   */
  listLogs: RequestHandler<
    Record<string, never>,
    Record<string, never>,
    Record<string, never>,
    ListLogsQuery
  > = async (req, res, _next) => {
    // Query params are already transformed by Zod middleware
    const { limit, offset, user_id } = req.query;

    const result = await this.service.listLogs({
      limit,
      offset,
      userId: user_id,
    });

    success(res, 'Activity logs retrieved', result);
  };
}
