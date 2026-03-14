import { APIClient, APIClientConfig } from '../../src/client/api-client';
import {
  ValidationError,
  AuthenticationError,
  NotFoundError,
  ConflictError,
  InternalError,
} from '../../src/utils/errors';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('APIClient', () => {
  let apiClient: APIClient;
  const config: APIClientConfig = {
    baseURL: 'http://localhost:3000',
    token: 'test-token-123',
    timeout: 5000,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    apiClient = new APIClient(config);
  });

  describe('constructor and config', () => {
    it('should create APIClient with valid config', () => {
      expect(apiClient).toBeDefined();
    });

    it('should store config for later use', () => {
      const client = new APIClient(config);
      expect(client).toBeDefined();
    });

    it('should accept different timeout values', () => {
      const clientWithTimeout = new APIClient({
        ...config,
        timeout: 10000,
      });
      expect(clientWithTimeout).toBeDefined();
    });
  });

  describe('private methods', () => {
    describe('getHeaders', () => {
      it('should return headers with Content-Type and Authorization', () => {
        const headers = (apiClient as any).getHeaders();

        expect(headers).toHaveProperty('Content-Type', 'application/json');
        expect(headers).toHaveProperty('Authorization', 'Bearer test-token-123');
      });

      it('should include the provided token in Authorization header', () => {
        const client = new APIClient({
          ...config,
          token: 'custom-token-abc',
        });
        const headers = (client as any).getHeaders();

        expect(headers.Authorization).toBe('Bearer custom-token-abc');
      });
    });

    describe('buildURL', () => {
      it('should combine baseURL and path', () => {
        const url = (apiClient as any).buildURL('/projects');

        expect(url).toBe('http://localhost:3000/projects');
      });

      it('should handle paths without leading slash', () => {
        const url = (apiClient as any).buildURL('projects');

        expect(url).toBe('http://localhost:3000/projects');
      });

      it('should handle nested paths', () => {
        const url = (apiClient as any).buildURL('/projects/123/tasks');

        expect(url).toBe('http://localhost:3000/projects/123/tasks');
      });
    });

    describe('handleError', () => {
      it('should map 400 to ValidationError when mapErrors=true', () => {
        const axiosError = {
          response: { status: 400, data: { message: 'Bad request' } },
          message: 'Request failed',
        };

        expect(() => {
          (apiClient as any).handleError(axiosError, true);
        }).toThrow(ValidationError);
      });

      it('should map 401 to AuthenticationError when mapErrors=true', () => {
        const axiosError = {
          response: { status: 401, data: { message: 'Unauthorized' } },
          message: 'Request failed',
        };

        expect(() => {
          (apiClient as any).handleError(axiosError, true);
        }).toThrow(AuthenticationError);
      });

      it('should map 404 to NotFoundError when mapErrors=true', () => {
        const axiosError = {
          response: { status: 404, data: { message: 'Not found' } },
          message: 'Request failed',
        };

        expect(() => {
          (apiClient as any).handleError(axiosError, true);
        }).toThrow(NotFoundError);
      });

      it('should map 409 to ConflictError when mapErrors=true', () => {
        const axiosError = {
          response: { status: 409, data: { message: 'Conflict' } },
          message: 'Request failed',
        };

        expect(() => {
          (apiClient as any).handleError(axiosError, true);
        }).toThrow(ConflictError);
      });

      it('should map 500 to InternalError when mapErrors=true', () => {
        const axiosError = {
          response: { status: 500, data: { message: 'Server error' } },
          message: 'Request failed',
        };

        expect(() => {
          (apiClient as any).handleError(axiosError, true);
        }).toThrow(InternalError);
      });

      it('should throw InternalError for unknown status codes when mapErrors=true', () => {
        const axiosError = {
          response: { status: 503, data: { message: 'Service unavailable' } },
          message: 'Request failed',
        };

        expect(() => {
          (apiClient as any).handleError(axiosError, true);
        }).toThrow(InternalError);
      });

      it('should throw original error when mapErrors=false', () => {
        const originalError = new Error('Network error');

        expect(() => {
          (apiClient as any).handleError(originalError, false);
        }).toThrow('Network error');
      });

      it('should use error message from response data if available', () => {
        const axiosError = {
          response: { status: 400, data: { message: 'Validation failed' } },
          message: 'Request failed',
        };

        try {
          (apiClient as any).handleError(axiosError, true);
        } catch (error) {
          expect((error as ValidationError).message).toBe('Validation failed');
        }
      });
    });
  });

  describe('public methods', () => {
    describe('get', () => {
      it('should make a GET request with correct parameters', async () => {
        const responseData = { id: '123', name: 'Test Project' };
        mockedAxios.create.mockReturnValue({
          get: jest.fn().mockResolvedValue({ data: responseData }),
        } as any);

        const client = new APIClient(config);
        const result = await client.get('/projects/123');

        expect(result).toEqual(responseData);
      });

      it('should pass query parameters', async () => {
        const mockGet = jest.fn().mockResolvedValue({ data: { items: [] } });
        mockedAxios.create.mockReturnValue({
          get: mockGet,
        } as any);

        const client = new APIClient(config);
        await client.get('/projects', { page: 1, limit: 10 });

        expect(mockGet).toHaveBeenCalledWith('http://localhost:3000/projects', {
          params: { page: 1, limit: 10 },
        });
      });

      it('should handle mapErrors option', async () => {
        const mockGet = jest
          .fn()
          .mockRejectedValue({
            response: { status: 404, data: { message: 'Not found' } },
          });
        mockedAxios.create.mockReturnValue({
          get: mockGet,
        } as any);

        const client = new APIClient(config);

        await expect(client.get('/invalid', {}, { mapErrors: true })).rejects.toThrow(
          NotFoundError
        );
      });
    });

    describe('post', () => {
      it('should make a POST request with data', async () => {
        const requestData = { name: 'New Project' };
        const responseData = { id: '123', ...requestData };
        const mockPost = jest.fn().mockResolvedValue({ data: responseData });

        mockedAxios.create.mockReturnValue({
          post: mockPost,
        } as any);

        const client = new APIClient(config);
        const result = await client.post('/projects', requestData);

        expect(result).toEqual(responseData);
        expect(mockPost).toHaveBeenCalledWith('http://localhost:3000/projects', requestData);
      });

      it('should handle mapErrors option', async () => {
        const mockPost = jest
          .fn()
          .mockRejectedValue({
            response: { status: 400, data: { message: 'Invalid input' } },
          });

        mockedAxios.create.mockReturnValue({
          post: mockPost,
        } as any);

        const client = new APIClient(config);

        await expect(
          client.post('/projects', { name: '' }, { mapErrors: true })
        ).rejects.toThrow(ValidationError);
      });
    });

    describe('put', () => {
      it('should make a PUT request with data', async () => {
        const requestData = { name: 'Updated Project' };
        const responseData = { id: '123', ...requestData };
        const mockPut = jest.fn().mockResolvedValue({ data: responseData });

        mockedAxios.create.mockReturnValue({
          put: mockPut,
        } as any);

        const client = new APIClient(config);
        const result = await client.put('/projects/123', requestData);

        expect(result).toEqual(responseData);
        expect(mockPut).toHaveBeenCalledWith('http://localhost:3000/projects/123', requestData);
      });

      it('should handle mapErrors option', async () => {
        const mockPut = jest
          .fn()
          .mockRejectedValue({
            response: { status: 401, data: { message: 'Unauthorized' } },
          });

        mockedAxios.create.mockReturnValue({
          put: mockPut,
        } as any);

        const client = new APIClient(config);

        await expect(
          client.put('/projects/123', { name: 'Test' }, { mapErrors: true })
        ).rejects.toThrow(AuthenticationError);
      });
    });

    describe('patch', () => {
      it('should make a PATCH request with data', async () => {
        const requestData = { status: 'done' };
        const responseData = { id: '123', title: 'Task', ...requestData };
        const mockPatch = jest.fn().mockResolvedValue({ data: responseData });

        mockedAxios.create.mockReturnValue({
          patch: mockPatch,
        } as any);

        const client = new APIClient(config);
        const result = await client.patch('/tasks/123', requestData);

        expect(result).toEqual(responseData);
        expect(mockPatch).toHaveBeenCalledWith('http://localhost:3000/tasks/123', requestData);
      });

      it('should handle mapErrors option', async () => {
        const mockPatch = jest
          .fn()
          .mockRejectedValue({
            response: { status: 409, data: { message: 'Conflict' } },
          });

        mockedAxios.create.mockReturnValue({
          patch: mockPatch,
        } as any);

        const client = new APIClient(config);

        await expect(
          client.patch('/tasks/123', { status: 'done' }, { mapErrors: true })
        ).rejects.toThrow(ConflictError);
      });
    });
  });
});
