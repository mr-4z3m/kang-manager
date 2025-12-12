import { NextFunction, Request, Response } from 'express';
import { ActivityLogService } from '../../services/activityLogService';
import { ActivityLogHandler, CreateLogRequest, ListLogsQuery } from '../activityLog';

// Mock the service
jest.mock('../../services/activityLogService');

describe('ActivityLogHandler', () => {
  let handler: ActivityLogHandler;
  let mockService: jest.Mocked<ActivityLogService>;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock service
    mockService = new ActivityLogService() as jest.Mocked<ActivityLogService>;
    handler = new ActivityLogHandler(mockService);

    // Setup mock response
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    mockResponse = {
      status: statusMock,
      json: jsonMock,
    };
    mockNext = jest.fn();
  });

  describe('createLog', () => {
    it('should create a log and return 200', async () => {
      // Arrange
      mockRequest = {
        body: {
          user_id: 'u1',
          action: 'login',
        },
        ip: '127.0.0.1',
        get: jest.fn().mockReturnValue('Mozilla/5.0'),
      };

      const expectedLog = { id: 1, ...mockRequest.body };
      mockService.createLog.mockResolvedValue(expectedLog);

      // Act
      await handler.createLog(
        mockRequest as unknown as Request<
          Record<string, never>,
          Record<string, never>,
          CreateLogRequest
        >,
        mockResponse as Response,
        mockNext,
      );

      // Assert
      expect(mockService.createLog).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'u1',
          action: 'login',
          ipAddress: '127.0.0.1',
          userAgent: 'Mozilla/5.0',
        }),
      );
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expectedLog,
        }),
      );
    });

    it('should throw if service fails', async () => {
      // Arrange
      mockRequest = {
        body: {},
        get: jest.fn(),
      };
      const error = new Error('Service error');
      mockService.createLog.mockRejectedValue(error);

      // Act & Assert
      await expect(
        handler.createLog(
          mockRequest as unknown as Request<
            Record<string, never>,
            Record<string, never>,
            CreateLogRequest
          >,
          mockResponse as Response,
          mockNext,
        ),
      ).rejects.toThrow('Service error');
    });
  });

  describe('listLogs', () => {
    it('should return logs and 200', async () => {
      // Arrange
      mockRequest = {
        query: { limit: '10', offset: '0' },
      };

      const expectedResult = { logs: [], count: 0 };
      mockService.listLogs.mockResolvedValue(expectedResult);

      // Act
      await handler.listLogs(
        mockRequest as unknown as Request<
          Record<string, never>,
          Record<string, never>,
          Record<string, never>,
          ListLogsQuery
        >,
        mockResponse as Response,
        mockNext,
      );

      // Assert
      expect(mockService.listLogs).toHaveBeenCalledWith({
        limit: '10',
        offset: '0',
        userId: undefined,
      });
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expectedResult,
        }),
      );
    });

    it('should throw if service fails', async () => {
      // Arrange
      mockRequest = { query: {} };
      const error = new Error('Service error');
      mockService.listLogs.mockRejectedValue(error);

      // Act & Assert
      await expect(
        handler.listLogs(
          mockRequest as unknown as Request<
            Record<string, never>,
            Record<string, never>,
            Record<string, never>,
            ListLogsQuery
          >,
          mockResponse as Response,
          mockNext,
        ),
      ).rejects.toThrow('Service error');
    });
  });
});
