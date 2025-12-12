import { NextFunction, Request, Response } from 'express';
import logger from '../utils/logger';
import { error } from '../utils/response';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error(err);

  if (res.headersSent) {
    return next(err);
  }

  return error(res, 500, 'Internal Server Error', err.message);
};
