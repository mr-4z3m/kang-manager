export interface KongService {
  id: string;
  name: string;
  protocol: string;
  host: string;
  port: number;
  path: string;
  created_at: number;
  updated_at: number;
  [key: string]: unknown;
}

export interface KongRoute {
  id: string;
  name: string;
  protocols: string[];
  methods: string[];
  paths: string[];
  service: {
    id: string;
  };
  created_at: number;
  updated_at: number;
  [key: string]: unknown;
}

export interface KongResponse<T> {
  data: T[];
  next?: string;
}

export interface ServiceDetails {
  service: KongService | null;
  routes: KongRoute[];
}
