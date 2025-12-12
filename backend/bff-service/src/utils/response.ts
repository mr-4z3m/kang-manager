import { Response } from 'express';

interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: unknown;
}

export const success = <T>(res: Response, message: string, data?: T): void => {
  const response: ApiResponse<T> = {
    success: true,
    message,
  };

  if (data !== undefined && data !== null) {
    response.data = data;
  }

  res.status(200).json(response);
};

export const error = (res: Response, code: number, message: string, errorData?: unknown): void => {
  const response: ApiResponse = {
    success: false,
    message,
  };

  if (errorData !== undefined && errorData !== null) {
    response.error = errorData;
  }

  res.status(code).json(response);
};
