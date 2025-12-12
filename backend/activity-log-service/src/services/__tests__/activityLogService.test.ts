import { IActivityLog } from '../../models/ActivityLog';
import { ActivityLogRepository } from '../../repositories/activityLogRepository';
import { ActivityLogService } from '../activityLogService';

// Mock the repository
jest.mock('../../repositories/activityLogRepository');

describe('ActivityLogService', () => {
  let service: ActivityLogService;
  let mockRepository: jest.Mocked<ActivityLogRepository>;

  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Create a mock instance of the repository
    mockRepository = new ActivityLogRepository() as jest.Mocked<ActivityLogRepository>;

    // Inject the mock repository into the service
    service = new ActivityLogService(mockRepository);
  });

  describe('createLog', () => {
    it('should successfully create a log entry', async () => {
      // Arrange
      const inputParams = {
        userId: 'user-123',
        action: 'login',
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0',
      };

      const expectedLog: IActivityLog = {
        id: 1,
        user_id: inputParams.userId,
        action: inputParams.action,
        ip_address: inputParams.ipAddress,
        user_agent: inputParams.userAgent,
        created_at: new Date(),
      };

      mockRepository.create.mockResolvedValue(expectedLog);

      // Act
      const result = await service.createLog(inputParams);

      // Assert
      expect(mockRepository.create).toHaveBeenCalledWith(inputParams);
      expect(result).toEqual(expectedLog);
    });

    it('should throw an error if repository fails', async () => {
      // Arrange
      const inputParams = {
        userId: 'user-123',
        action: 'login',
      };
      const error = new Error('Database error');
      mockRepository.create.mockRejectedValue(error);

      // Act & Assert
      await expect(service.createLog(inputParams)).rejects.toThrow('Database error');
    });
  });

  describe('listLogs', () => {
    it('should return a list of logs and count', async () => {
      // Arrange
      const params = { limit: 10, offset: 0 };
      const expectedLogs: IActivityLog[] = [
        { id: 1, user_id: 'u1', action: 'login', created_at: new Date() },
        { id: 2, user_id: 'u1', action: 'logout', created_at: new Date() },
      ];
      const expectedResult = { logs: expectedLogs, count: 2 };

      mockRepository.findAll.mockResolvedValue(expectedResult);

      // Act
      const result = await service.listLogs(params);

      // Assert
      expect(mockRepository.findAll).toHaveBeenCalledWith(params);
      expect(result).toEqual(expectedResult);
    });

    it('should handle filtering by userId', async () => {
      // Arrange
      const params = { userId: 'u1' };
      const expectedResult = { logs: [], count: 0 };
      mockRepository.findAll.mockResolvedValue(expectedResult);

      // Act
      await service.listLogs(params);

      // Assert
      expect(mockRepository.findAll).toHaveBeenCalledWith(params);
    });
  });
});
