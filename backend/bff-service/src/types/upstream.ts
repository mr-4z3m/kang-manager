export interface UpstreamResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: unknown;
}
