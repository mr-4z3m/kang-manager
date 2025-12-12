export interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  resource: string;
  details: Record<string, unknown>;
  timestamp: string;
}

export interface ActivityLogResponse {
  logs: ActivityLog[];
  total: number;
}
