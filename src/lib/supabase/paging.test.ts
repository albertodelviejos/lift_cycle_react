import { createFakeBackend, createTestClient, postgrestError } from '@test/fakeSupabase';

import { AppErrorException } from './errors';
import { PAGE_SIZE, selectAll } from './paging';

const rows = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `id-${String(i).padStart(5, '0')}` }));

describe('selectAll', () => {
  it('loads every row past the 1000-row cap, page by page in id order', async () => {
    const backend = createFakeBackend({ rowCap: 1000 });
    backend.on('GET', '/rest/v1/exercises', { body: rows(1002) });
    const client = createTestClient(backend);

    const result = await selectAll((from, to) =>
      client.from('exercises').select('id').order('id').range(from, to),
    );

    expect(result).toHaveLength(1002);
    expect(new Set(result.map((row) => row.id)).size).toBe(1002);
    const pages = backend.requestsTo('/rest/v1/exercises');
    expect(pages.map((page) => page.query.get('offset'))).toEqual(['0', '500', '1000']);
    expect(pages.every((page) => page.query.get('limit') === String(PAGE_SIZE))).toBe(true);
    expect(pages.every((page) => page.query.get('order') === 'id.asc')).toBe(true);
  });

  it('stops after a short first page', async () => {
    const backend = createFakeBackend();
    backend.on('GET', '/rest/v1/exercises', { body: rows(3) });
    const client = createTestClient(backend);
    const result = await selectAll((from, to) =>
      client.from('exercises').select('id').order('id').range(from, to),
    );
    expect(result).toHaveLength(3);
    expect(backend.requestsTo('/rest/v1/exercises')).toHaveLength(1);
  });

  it('fails with a classified error and returns no partial data', async () => {
    const backend = createFakeBackend();
    backend.once('GET', '/rest/v1/exercises', { body: rows(500) });
    backend.once('GET', '/rest/v1/exercises', postgrestError('42501', 'permission denied', 403));
    const client = createTestClient(backend);
    const promise = selectAll((from, to) =>
      client.from('exercises').select('id').order('id').range(from, to),
    );
    await expect(promise).rejects.toBeInstanceOf(AppErrorException);
    await expect(promise).rejects.toMatchObject({ error: { kind: 'postgrest', code: '42501' } });
  });
});
