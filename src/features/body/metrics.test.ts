import { createFakeBackend, createTestClient } from '@test/fakeSupabase';
import { metricRow, USER_ID } from '@test/fixtures';

import { latestMetric } from '@/domain/body/metrics';

import { fetchBodyMetrics, upsertTodayMetric } from './metrics';

// 2026-12-13 08:30 on the phone's clock.
const now = new Date(2026, 11, 13, 8, 30);

describe('body metrics', () => {
  it('loads every metric of the user, newest day first, in pages', async () => {
    const backend = createFakeBackend();
    backend.on('GET', '/rest/v1/body_metrics', { body: [metricRow()] });
    const rows = await fetchBodyMetrics(createTestClient(backend), USER_ID);

    const [request] = backend.requests;
    expect(request?.query.get('user_id')).toBe(`eq.${USER_ID}`);
    expect(request?.query.get('order')).toBe('date.desc,id.asc');
    expect(request?.query.get('offset')).toBe('0');
    expect(rows).toHaveLength(1);
  });

  it('inserts a manual row at local midnight when today has none', async () => {
    const backend = createFakeBackend();
    backend.on('POST', '/rest/v1/body_metrics', { status: 201 });
    const yesterday = metricRow({ date: '2026-12-12T00:00:00+00:00', weight: 80 });

    await upsertTodayMetric(
      createTestClient(backend),
      USER_ID,
      [yesterday],
      { weight: 79.5, bodyFat: null, steps: 8000 },
      now,
    );

    const [request] = backend.requestsTo('/rest/v1/body_metrics');
    expect(request?.method).toBe('POST');
    expect(request?.body).toEqual({
      user_id: USER_ID,
      date: '2026-12-13T00:00:00',
      weight: 79.5,
      body_fat: null,
      steps: 8000,
      source: 'manual',
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    });
  });

  it("updates today's newest row, keeps values not typed, and marks it manual", async () => {
    const backend = createFakeBackend();
    backend.on('PATCH', '/rest/v1/body_metrics', { status: 204 });
    const older = metricRow({
      id: 'older',
      date: '2026-12-13T00:00:00+00:00',
      updated_at: '2026-12-13T06:00:00Z',
    });
    const newer = metricRow({
      id: 'from-health',
      date: '2026-12-13T00:00:00+00:00',
      source: 'healthkit',
      weight: 80,
      steps: 1200,
      updated_at: '2026-12-13T07:00:00Z',
    });

    await upsertTodayMetric(
      createTestClient(backend),
      USER_ID,
      [older, newer],
      { weight: null, bodyFat: 18.5, steps: null },
      now,
    );

    const [request] = backend.requestsTo('/rest/v1/body_metrics');
    expect(request?.method).toBe('PATCH');
    expect(request?.query.get('id')).toBe('eq.from-health');
    expect(request?.body).toEqual({
      body_fat: 18.5,
      source: 'manual',
      updated_at: now.toISOString(),
    });
  });

  it('picks the metric with the newest date as the latest', () => {
    const rows = [
      metricRow({ id: 'a', date: '2026-12-01T00:00:00+00:00' }),
      metricRow({ id: 'b', date: '2026-12-10T00:00:00+00:00' }),
      metricRow({ id: 'c', date: '2026-11-30T00:00:00+00:00' }),
    ];
    expect(latestMetric(rows)?.id).toBe('b');
    expect(latestMetric([])).toBeNull();
  });
});
