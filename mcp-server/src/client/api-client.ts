import axios, { AxiosInstance, AxiosResponse } from 'axios';
import {
  ValidationError,
  AuthenticationError,
  NotFoundError,
  ConflictError,
  InternalError,
  MCPError,
} from '../utils/errors';

export interface APIClientConfig {
  baseURL: string;
  token: string;
  timeout: number;
}

export interface RequestOptions {
  mapErrors?: boolean;
}

export class APIClient {
  private axiosInstance: AxiosInstance;
  private config: APIClientConfig;

  constructor(config: APIClientConfig) {
    this.config = config;
    this.axiosInstance = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout,
      headers: this.getHeaders(),
    });
  }

  private getHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.config.token}`,
    };
  }

  private buildURL(path: string): string {
    // Ensure path starts with /
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.config.baseURL}${normalizedPath}`;
  }

  private handleError(error: any, mapErrors: boolean): never {
    if (!mapErrors) {
      throw error;
    }

    // Check if it's an axios error with a response
    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || error.message;

      switch (status) {
        case 400:
          throw new ValidationError(message);
        case 401:
          throw new AuthenticationError(message);
        case 404:
          throw new NotFoundError(message);
        case 409:
          throw new ConflictError(message);
        case 500:
          throw new InternalError(message);
        default:
          throw new InternalError(message);
      }
    }

    // If not an axios response error, throw as-is
    throw error;
  }

  async get<T>(
    path: string,
    params?: Record<string, any>,
    options?: RequestOptions
  ): Promise<T> {
    const mapErrors = options?.mapErrors ?? false;

    try {
      const url = this.buildURL(path);
      const response: AxiosResponse<T> = await this.axiosInstance.get(url, {
        params,
      });
      return response.data;
    } catch (error) {
      this.handleError(error, mapErrors);
    }
  }

  async post<T>(
    path: string,
    data: any,
    options?: RequestOptions
  ): Promise<T> {
    const mapErrors = options?.mapErrors ?? false;

    try {
      const url = this.buildURL(path);
      const response: AxiosResponse<T> = await this.axiosInstance.post(url, data);
      return response.data;
    } catch (error) {
      this.handleError(error, mapErrors);
    }
  }

  async put<T>(
    path: string,
    data: any,
    options?: RequestOptions
  ): Promise<T> {
    const mapErrors = options?.mapErrors ?? false;

    try {
      const url = this.buildURL(path);
      const response: AxiosResponse<T> = await this.axiosInstance.put(url, data);
      return response.data;
    } catch (error) {
      this.handleError(error, mapErrors);
    }
  }

  async patch<T>(
    path: string,
    data: any,
    options?: RequestOptions
  ): Promise<T> {
    const mapErrors = options?.mapErrors ?? false;

    try {
      const url = this.buildURL(path);
      const response: AxiosResponse<T> = await this.axiosInstance.patch(url, data);
      return response.data;
    } catch (error) {
      this.handleError(error, mapErrors);
    }
  }
}
