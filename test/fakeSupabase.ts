/**
 * A fake Supabase backend at the fetch level. The real supabase-js runs on top of it, so tests
 * assert the exact HTTP contract: method, path, query string, headers and JSON body.
 */
import { createSupabaseClient, type AppSupabaseClient } from '@/lib/supabase/client';
import { createMemoryStore, type KeyValueStore } from '@/lib/storage/kv';
import type { SessionStorage } from '@/lib/supabase/sessionStorage';

export const FAKE_URL = 'https://fakeproject.supabase.co';
export const FAKE_ANON_KEY = 'fake-anon-key-for-tests-only';

export interface RecordedRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Record<string, string>;
  body: unknown;
}

export type FakeReply =
  | { status?: number; body?: unknown; headers?: Record<string, string> }
  /** fetch rejects as if the phone had no connection. */
  | 'offline'
  /** No answer until the request is aborted (for timeouts). */
  | 'hang';

type Responder = (request: RecordedRequest) => FakeReply | Promise<FakeReply>;

interface Route {
  method: string;
  path: string | RegExp;
  respond: Responder;
  once: boolean;
}

export interface FakeBackendOptions {
  /** PostgREST's max-rows setting: GET responses never return more rows than this. */
  rowCap?: number;
}

function headersToRecord(headers: HeadersInit | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  new Headers(headers).forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

function parseBody(body: BodyInit | null | undefined): unknown {
  if (body === undefined || body === null) return undefined;
  if (typeof body !== 'string') return body;
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return body;
  }
}

function abortError(signal: AbortSignal): Error {
  const reason: unknown = signal.reason;
  if (reason instanceof Error) return reason;
  return new DOMException('The operation was aborted.', 'AbortError');
}

export function createFakeBackend(options: FakeBackendOptions = {}) {
  const rowCap = options.rowCap ?? 1000;
  const requests: RecordedRequest[] = [];
  let routes: Route[] = [];
  let offline = false;

  const fakeFetch: typeof fetch = async (input, init) => {
    const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(href);
    const request: RecordedRequest = {
      method: (init?.method ?? 'GET').toUpperCase(),
      path: url.pathname,
      query: url.searchParams,
      headers: headersToRecord(init?.headers),
      body: parseBody(init?.body),
    };
    requests.push(request);
    const signal = init?.signal ?? undefined;
    if (signal?.aborted) throw abortError(signal);
    if (offline) throw new TypeError('Network request failed');

    const index = routes.findIndex(
      (route) =>
        route.method === request.method &&
        (typeof route.path === 'string'
          ? route.path === request.path
          : route.path.test(request.path)),
    );
    const route = routes[index];
    if (!route) {
      return Response.json(
        { message: `No fake route for ${request.method} ${request.path}` },
        { status: 404 },
      );
    }
    if (route.once) routes = routes.filter((_, i) => i !== index);

    const reply = await route.respond(request);
    if (reply === 'offline') throw new TypeError('Network request failed');
    if (reply === 'hang') {
      return new Promise<Response>((_, reject) => {
        signal?.addEventListener('abort', () => {
          reject(abortError(signal));
        });
      });
    }

    let body = reply.body;
    if (request.method === 'GET' && request.path.startsWith('/rest/v1/') && Array.isArray(body)) {
      const offset = Number(url.searchParams.get('offset') ?? '0');
      const limit = url.searchParams.get('limit');
      const end = limit === null ? body.length : offset + Number(limit);
      body = body.slice(offset, Math.min(end, offset + rowCap));
    }
    const status = reply.status ?? 200;
    return new Response(body === undefined || status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json', ...reply.headers },
    });
  };

  const add = (
    method: string,
    path: string | RegExp,
    reply: FakeReply | Responder,
    once: boolean,
  ) => {
    routes.push({
      method: method.toUpperCase(),
      path,
      respond: typeof reply === 'function' ? reply : () => reply,
      once,
    });
  };

  return {
    fetch: fakeFetch,
    requests,
    /** Answers every matching request. Earlier routes win. */
    on(method: string, path: string | RegExp, reply: FakeReply | Responder) {
      add(method, path, reply, false);
    },
    /** Answers the next matching request only. */
    once(method: string, path: string | RegExp, reply: FakeReply | Responder) {
      add(method, path, reply, true);
    },
    setOffline(value: boolean) {
      offline = value;
    },
    requestsTo(path: string): RecordedRequest[] {
      return requests.filter((request) => request.path === path);
    },
  };
}

export type FakeBackend = ReturnType<typeof createFakeBackend>;

/** A PostgREST error body, as `RAISE EXCEPTION` or a constraint produces it. */
export function postgrestError(code: string, message: string, status = 400): FakeReply {
  return { status, body: { code, message, details: null, hint: null } };
}

/** A real supabase-js client wired to the fake backend. */
export function createTestClient(
  backend: FakeBackend,
  storage: SessionStorage = memorySessionStorage(),
): AppSupabaseClient {
  return createSupabaseClient({
    url: FAKE_URL,
    anonKey: FAKE_ANON_KEY,
    storage,
    fetch: backend.fetch,
    autoRefreshToken: false,
  });
}

export function memorySessionStorage(store: KeyValueStore = createMemoryStore()): SessionStorage {
  return {
    getItem: (key) => store.getItem(key),
    setItem: (key, value) => store.setItem(key, value),
    removeItem: (key) => store.removeItem(key),
  };
}

/** The JSON GoTrue returns for a password sign-in. */
export function fakeSession(
  userId = '00000000-0000-4000-8000-000000000001',
  email = 'ana@example.com',
) {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: `access-${userId}`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: `refresh-${userId}`,
    user: {
      id: userId,
      aud: 'authenticated',
      role: 'authenticated',
      email,
      app_metadata: { provider: 'email' },
      user_metadata: { name: 'Ana Núñez' },
      created_at: new Date(now * 1000).toISOString(),
    },
  };
}
