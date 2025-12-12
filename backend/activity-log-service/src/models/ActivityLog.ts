export interface IActivityLog {
  id?: number;
  user_id: string;
  action: string;
  resource?: string | null;
  details?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at?: Date;
}
