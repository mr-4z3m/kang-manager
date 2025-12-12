import { activityLogClient, kongClient } from '../clients';
import { ActivityLog } from '../types/activity';
import { DashboardData } from '../types/dashboard';
import { KongService } from '../types/kong';
import { UpstreamResponse } from '../types/upstream';
import logger from '../utils/logger';

export class DashboardService {
  /**
   * Aggregates data for the main dashboard.
   * Fetches services from Kong and recent logs from Activity Log Service.
   */
  static async getDashboardData(): Promise<DashboardData> {
    logger.info('Fetching dashboard data...');

    // We expect the upstream services to return a standard UpstreamResponse structure.
    // For Kong Adapter: UpstreamResponse<{ data: KongService[] }>
    // For Activity Log: UpstreamResponse<{ logs: any[] }>

    const [servicesRes, logsRes] = await Promise.allSettled([
      kongClient.get<UpstreamResponse<{ data: KongService[] }>>('/api/v1/kong/services'),
      activityLogClient.get<UpstreamResponse<{ logs: ActivityLog[] }>>('/api/v1/logs?limit=10'),
    ]);

    let services: KongService[] = [];
    let recentLogs: ActivityLog[] = [];

    // Process Services Response
    if (servicesRes.status === 'fulfilled') {
      const responseData = servicesRes.value.data;
      if (
        responseData &&
        responseData.success &&
        responseData.data &&
        Array.isArray(responseData.data.data)
      ) {
        services = responseData.data.data;
      } else {
        logger.warn('Invalid services response structure', responseData);
      }
    } else {
      logger.error(`Failed to fetch services: ${servicesRes.reason}`);
    }

    // Process Logs Response
    if (logsRes.status === 'fulfilled') {
      const responseData = logsRes.value.data;
      if (
        responseData &&
        responseData.success &&
        responseData.data &&
        Array.isArray(responseData.data.logs)
      ) {
        recentLogs = responseData.data.logs;
      } else {
        logger.warn('Invalid logs response structure', responseData);
      }
    } else {
      logger.error(`Failed to fetch activity logs: ${logsRes.reason}`);
    }

    return {
      services: {
        total: services.length,
        data: services,
      },
      recent_logs: recentLogs,
    };
  }
}
