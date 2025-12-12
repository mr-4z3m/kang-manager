import { IActivityLog } from '../models/ActivityLog';
import {
  ActivityLogRepository,
  CreateLogParams,
  FindAllParams,
} from '../repositories/activityLogRepository';

export class ActivityLogService {
  private repository: ActivityLogRepository;

  constructor(repository?: ActivityLogRepository) {
    this.repository = repository || new ActivityLogRepository();
  }

  /**
   * Creates a new activity log entry.
   *
   * @param params - The parameters for creating a log entry.
   * @returns The created activity log.
   */
  async createLog(params: CreateLogParams): Promise<IActivityLog> {
    return this.repository.create(params);
  }

  /**
   * Retrieves a paginated list of activity logs.
   *
   * @param params - Pagination and filtering parameters.
   * @returns An object containing the list of logs and the total count.
   */
  async listLogs(params: FindAllParams): Promise<{ logs: IActivityLog[]; count: number }> {
    return this.repository.findAll(params);
  }
}
