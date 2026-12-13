import {
  AuthRetryableFetchError,
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
  isAuthError,
  type PostgrestError,
} from '@supabase/supabase-js';

/**
 * Every failure the app handles, classified once so screens never parse raw messages.
 * `connection` means no HTTP response arrived (offline, DNS, aborted or timed out); anything with a
 * response is a server answer.
 */
export type AppError =
  | { kind: 'connection'; message: string }
  | {
      kind: 'postgrest';
      status: number;
      code: string;
      message: string;
      details: string | null;
      hint: string | null;
    }
  | { kind: 'function'; status: number; message: string | null }
  | { kind: 'auth'; status: number | null; code: string | null; message: string }
  | { kind: 'unknown'; message: string };

export class AppErrorException extends Error {
  readonly error: AppError;

  constructor(error: AppError) {
    super(
      error.message ??
        `Edge function failed (${error.kind === 'function' ? String(error.status) : '?'})`,
    );
    this.name = 'AppErrorException';
    this.error = error;
  }
}

interface PostgrestResult {
  error: PostgrestError | null;
  status: number;
}

/** postgrest-js reports a fetch that never got a response with status 0. */
export function classifyPostgrest(result: PostgrestResult): AppError | null {
  const { error, status } = result;
  if (!error) return null;
  if (status === 0) return { kind: 'connection', message: error.message };
  return {
    kind: 'postgrest',
    status,
    code: error.code,
    message: error.message,
    details: error.details,
    hint: error.hint,
  };
}

/** Throws an AppErrorException for a failed PostgREST result, otherwise returns its data. */
export function unwrap<T>(result: PostgrestResult & { data: T }): T {
  const error = classifyPostgrest(result);
  if (error) throw new AppErrorException(error);
  return result.data;
}

function isAbort(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError');
}

/**
 * Edge-function errors. `nutrition-assistant` answers every failure with `{ "error": string }`;
 * that text is returned as the message (null when the body has none).
 */
export async function classifyFunctionError(error: unknown): Promise<AppError> {
  if (error instanceof FunctionsFetchError || isAbort(error)) {
    return { kind: 'connection', message: error instanceof Error ? error.message : 'Aborted' };
  }
  if (error instanceof FunctionsHttpError || error instanceof FunctionsRelayError) {
    const response: unknown = error.context;
    if (response instanceof Response) {
      let message: string | null = null;
      try {
        const body: unknown = await response.clone().json();
        if (typeof body === 'object' && body !== null && 'error' in body) {
          message = typeof body.error === 'string' ? body.error : null;
        }
      } catch {
        message = null;
      }
      return { kind: 'function', status: response.status, message };
    }
    return { kind: 'function', status: 0, message: null };
  }
  return classifyError(error);
}

export function classifyAuthError(error: unknown): AppError {
  if (error instanceof AuthRetryableFetchError)
    return { kind: 'connection', message: error.message };
  if (isAuthError(error)) {
    return {
      kind: 'auth',
      status: error.status ?? null,
      code: error.code ?? null,
      message: error.message,
    };
  }
  return classifyError(error);
}

export function classifyError(error: unknown): AppError {
  if (error instanceof AppErrorException) return error.error;
  if (isAbort(error) || (error instanceof TypeError && /network/i.test(error.message))) {
    return { kind: 'connection', message: error instanceof Error ? error.message : 'Aborted' };
  }
  return { kind: 'unknown', message: error instanceof Error ? error.message : String(error) };
}

export function isConnectionError(error: AppError): boolean {
  return error.kind === 'connection';
}

/** A PostgREST error with this SQLSTATE or PostgREST code (`23503`, `42501`, `PGRST204`, …). */
export function hasCode(error: AppError, code: string): boolean {
  return error.kind === 'postgrest' && error.code === code;
}

/** A `RAISE EXCEPTION` from one of our SQL functions (code P0001) with this exact message. */
export function isRaised(error: AppError, message: string): boolean {
  return error.kind === 'postgrest' && error.code === 'P0001' && error.message === message;
}
