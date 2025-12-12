import { ActivityLog } from './activity';
import { KongService } from './kong';

export interface DashboardData {
  services: {
    total: number;
    data: KongService[];
  };
  recent_logs: ActivityLog[];
}
