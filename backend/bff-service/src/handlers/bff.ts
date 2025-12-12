import { DashboardService } from '@/services/DashboardService';
import { ServiceDetailsService } from '@/services/ServiceDetailsService';
import logger from '@/utils/logger';
import { error, success } from '@/utils/response';
import { Request, Response } from 'express';

/**
 * Aggregates dashboard data from multiple backend services.
 * @route GET /api/v1/bff/dashboard
 */
export async function getDashboard(req: Request, res: Response): Promise<void> {
  try {
    const dashboardData = await DashboardService.getDashboardData();
    success(res, 'Dashboard data retrieved', dashboardData);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.error(`Dashboard Error: ${message}`);
    error(res, 500, 'Failed to retrieve dashboard data', message);
  }
}

/**
 * Aggregates detailed information for a specific service.
 * @route GET /api/v1/bff/services/:id/details
 */
export async function getServiceDetails(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const serviceDetails = await ServiceDetailsService.getServiceDetails(id);
    success(res, 'Service details retrieved', serviceDetails);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    logger.error(`Service Details Error: ${message}`);

    // Check for specific error messages thrown by service
    if (message === 'Service not found') {
      error(res, 404, 'Service not found');
    } else {
      error(res, 500, 'Failed to retrieve service details', message);
    }
  }
}
