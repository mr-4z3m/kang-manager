import axios from 'axios';
import config from '../config';

// Create pre-configured Axios instances for each microservice.
// Using centralized configuration for URLs.
export const authClient = axios.create({ baseURL: config.services.auth });
export const rbacClient = axios.create({ baseURL: config.services.rbac });
export const kongClient = axios.create({ baseURL: config.services.kong });
export const activityLogClient = axios.create({ baseURL: config.services.activityLog });
