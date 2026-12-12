import axios from 'axios';
import { fa } from '@/i18n/fa';
import type { ApiError } from '@/types';

export class ApiRequestError extends Error {
  readonly status: number;
  readonly fieldErrors: Readonly<Record<string, string>>;
  readonly body: ApiError | null;

  constructor(status: number, message: string, body: ApiError | null = null) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.body = body;
    this.fieldErrors = body?.fieldErrors ?? {};
  }
}

const defaultMessage = (status: number): string => {
  if (status === 0) return fa.errors.network;
  if (status === 400 || status === 422) return fa.errors.validation;
  if (status === 401) return fa.errors.unauthorized;
  if (status === 403) return fa.errors.forbidden;
  if (status === 404) return fa.errors.notFound;
  if (status === 409) return fa.errors.conflict;
  if (status >= 500) return fa.errors.server;
  return fa.errors.unknown;
};

/** Normalises anything thrown by axios into an `ApiRequestError`. */
export const toApiRequestError = (error: unknown): ApiRequestError => {
  if (error instanceof ApiRequestError) return error;
  if (axios.isAxiosError<Partial<ApiError>>(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data;
    const body: ApiError | null =
      data && typeof data === 'object'
        ? {
            timestamp: data.timestamp ?? new Date().toISOString(),
            status,
            error: data.error ?? '',
            message: data.message ?? '',
            path: data.path ?? '',
            fieldErrors: data.fieldErrors,
          }
        : null;
    // Server messages win for 4xx; 5xx stay generic.
    const message = body?.message && status < 500 ? body.message : defaultMessage(status);
    return new ApiRequestError(status, message, body);
  }
  return new ApiRequestError(0, error instanceof Error ? error.message : fa.errors.unknown);
};

/** User-facing message for toasts / error states. */
export const getErrorMessage = (error: unknown): string => toApiRequestError(error).message;

/** Field-level server errors, ready for react-hook-form `setError` (used by the Modal Form engine). */
export const getFieldErrors = (error: unknown): Readonly<Record<string, string>> => toApiRequestError(error).fieldErrors;
