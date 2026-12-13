import { createFakeBackend, createTestClient, postgrestError } from '@test/fakeSupabase';

import {
  classifyError,
  classifyFunctionError,
  classifyPostgrest,
  hasCode,
  isConnectionError,
  isRaised,
} from './errors';

describe('PostgREST errors', () => {
  it('classifies a dropped connection as a connection error', async () => {
    const backend = createFakeBackend();
    backend.setOffline(true);
    const client = createTestClient(backend);
    const result = await client.rpc('delete_user');
    const error = classifyPostgrest(result);
    expect(error && isConnectionError(error)).toBe(true);
  });

  it('classifies a timeout as a connection error, without retrying', async () => {
    const backend = createFakeBackend();
    backend.on('GET', '/rest/v1/exercises', 'hang');
    const client = createTestClient(backend);
    const result = await client.from('exercises').select('*').abortSignal(AbortSignal.timeout(20));
    expect(classifyPostgrest(result)?.kind).toBe('connection');
    expect(backend.requestsTo('/rest/v1/exercises')).toHaveLength(1);
  });

  it('does not retry reads when the connection drops', async () => {
    const backend = createFakeBackend();
    backend.on('GET', '/rest/v1/exercises', 'offline');
    const client = createTestClient(backend);
    const result = await client.from('exercises').select('*');
    expect(classifyPostgrest(result)?.kind).toBe('connection');
    expect(backend.requestsTo('/rest/v1/exercises')).toHaveLength(1);
  });

  it('keeps the SQLSTATE of a server rejection', async () => {
    const backend = createFakeBackend();
    backend.on(
      'DELETE',
      '/rest/v1/exercises',
      postgrestError('23503', 'update or delete on table "exercises" violates foreign key', 409),
    );
    const client = createTestClient(backend);
    const result = await client.from('exercises').delete().eq('id', 'x');
    const error = classifyPostgrest(result)!;
    expect(error).toMatchObject({ kind: 'postgrest', status: 409, code: '23503' });
    expect(hasCode(error, '23503')).toBe(true);
    expect(isConnectionError(error)).toBe(false);
  });

  it('recognises messages raised by our SQL functions', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/rest/v1/rpc/save_workout', postgrestError('P0001', 'units_changed'));
    const client = createTestClient(backend);
    const result = await client.rpc('save_workout', {
      p_workout_id: 'w',
      p_session_type_id: 's',
      p_program_id: 'p',
      p_start: '2026-12-13T10:00:00.000Z',
      p_end: '2026-12-13T11:00:00.000Z',
      p_sets: [],
      p_use_kg: true,
    });
    const error = classifyPostgrest(result)!;
    expect(isRaised(error, 'units_changed')).toBe(true);
    expect(isRaised(error, 'Invalid workout')).toBe(false);
  });

  it('reports a schema mismatch once, as PGRST204', async () => {
    const backend = createFakeBackend();
    backend.on(
      'PATCH',
      '/rest/v1/exercises',
      postgrestError('PGRST204', "Could not find the 'video_url' column", 400),
    );
    const client = createTestClient(backend);
    const result = await client.from('exercises').update({ video_url: null }).eq('id', 'x');
    expect(hasCode(classifyPostgrest(result)!, 'PGRST204')).toBe(true);
    expect(backend.requestsTo('/rest/v1/exercises')).toHaveLength(1);
  });

  it('returns null for a successful result', () => {
    expect(classifyPostgrest({ error: null, status: 200 })).toBeNull();
  });
});

describe('edge function errors', () => {
  it('unwraps the {error} text and status', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/functions/v1/nutrition-assistant', {
      status: 429,
      body: { error: 'You reached today’s AI limit.' },
    });
    const client = createTestClient(backend);
    const result = await client.functions.invoke('nutrition-assistant', {
      body: { mode: 'search', query: 'yogur' },
    });
    expect(await classifyFunctionError(result.error as unknown)).toEqual({
      kind: 'function',
      status: 429,
      message: 'You reached today’s AI limit.',
    });
    expect(backend.requestsTo('/functions/v1/nutrition-assistant')[0]!.body).toEqual({
      mode: 'search',
      query: 'yogur',
    });
  });

  it('gives a null message when the body has no error text', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/functions/v1/nutrition-assistant', { status: 500, body: 'oops' });
    const client = createTestClient(backend);
    const result = await client.functions.invoke('nutrition-assistant', { body: {} });
    expect(await classifyFunctionError(result.error as unknown)).toEqual({
      kind: 'function',
      status: 500,
      message: null,
    });
  });

  it('classifies a dropped connection as a connection error', async () => {
    const backend = createFakeBackend();
    backend.setOffline(true);
    const client = createTestClient(backend);
    const result = await client.functions.invoke('nutrition-assistant', { body: {} });
    expect((await classifyFunctionError(result.error as unknown)).kind).toBe('connection');
  });
});

describe('classifyError', () => {
  it('treats aborts and network TypeErrors as connection errors', () => {
    expect(classifyError(new DOMException('aborted', 'AbortError')).kind).toBe('connection');
    expect(classifyError(new TypeError('Network request failed')).kind).toBe('connection');
    expect(classifyError(new Error('boom'))).toEqual({ kind: 'unknown', message: 'boom' });
  });
});
