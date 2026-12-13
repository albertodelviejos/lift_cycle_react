import type { PostgrestError } from '@supabase/supabase-js';

import { AppErrorException, classifyPostgrest } from './errors';

/** Below the server's 1000-row cap, so a full page always means "there may be more". */
export const PAGE_SIZE = 500;

interface PageResult<T> {
  data: T[] | null;
  error: PostgrestError | null;
  status: number;
}

/**
 * Loads every row of a query in pages. `page(from, to)` must apply `.range(from, to)` to a query
 * ordered by a stable key (such as `id`), or rows can repeat or go missing between pages.
 */
export async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<PageResult<T>>,
  pageSize: number = PAGE_SIZE,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const result = await page(from, from + pageSize - 1);
    const error = classifyPostgrest(result);
    if (error) throw new AppErrorException(error);
    const data = result.data ?? [];
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}
