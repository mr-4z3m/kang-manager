import { AxiosError } from 'axios';
import { kongClient } from '../clients';
import { KongRoute, KongService, ServiceDetails } from '../types/kong';
import { UpstreamResponse } from '../types/upstream';
import logger from '../utils/logger';

export class ServiceDetailsService {
  /**
   * Fetches detailed information for a specific service, including its routes.
   */
  static async getServiceDetails(serviceId: string): Promise<ServiceDetails> {
    logger.info(`Fetching details for service: ${serviceId}`);

    const [serviceRes, routesRes] = await Promise.allSettled([
      kongClient.get<UpstreamResponse<KongService>>(`/api/v1/kong/services/${serviceId}`),
      kongClient.get<UpstreamResponse<{ data: KongRoute[] }>>(
        `/api/v1/kong/services/${serviceId}/routes`,
      ),
    ]);

    let service: KongService | null = null;
    let routes: KongRoute[] = [];

    // Process Service Response
    if (serviceRes.status === 'fulfilled') {
      const responseData = serviceRes.value.data;
      if (responseData && responseData.success && responseData.data) {
        service = responseData.data;
      }
    } else {
      const reason = serviceRes.reason as AxiosError;
      logger.error(`Failed to fetch service ${serviceId}: ${reason.message}`);

      // Propagate 404 if service not found
      if (reason.response && reason.response.status === 404) {
        throw new Error('Service not found'); // We'll catch this in handler and check message or custom error class
      }
      throw new Error(`Failed to fetch service: ${reason.message}`);
    }

    // Process Routes Response
    if (routesRes.status === 'fulfilled') {
      const responseData = routesRes.value.data;
      if (
        responseData &&
        responseData.success &&
        responseData.data &&
        Array.isArray(responseData.data.data)
      ) {
        routes = responseData.data.data;
      }
    } else {
      logger.error(`Failed to fetch routes for service ${serviceId}: ${routesRes.reason}`);
      // We don't throw here, just return empty routes if fetch fails
    }

    return {
      service,
      routes,
    };
  }
}
