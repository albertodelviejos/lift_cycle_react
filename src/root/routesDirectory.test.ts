import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Expo CLI takes `src/app` as the routes folder whenever it exists, ahead of `app/`. A folder by
// that name would silently replace every route in the built app, and Jest would not notice.
it('keeps the routes in app/ only', () => {
  const root = join(__dirname, '..', '..');
  expect(existsSync(join(root, 'src', 'app'))).toBe(false);
  expect(existsSync(join(root, 'app', '_layout.tsx'))).toBe(true);
});
