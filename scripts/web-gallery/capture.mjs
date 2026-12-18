// Captures the gallery's screens in the states of the Flutter reference renders
// (scripts/flutter-reference/reference_test.dart), in light and dark mode.
// Usage: node capture.mjs <base url> <output dir> <chromium>
// playwright-core is installed in render.sh's build copy only, where this file runs.
// eslint-disable-next-line import/no-unresolved
import { chromium } from 'playwright-core';

const [base, out, executablePath] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath });
const settle = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = false;

for (const mode of ['light', 'dark']) {
  const open = async (path, height = 874) => {
    const context = await browser.newContext({
      viewport: { width: 402, height },
      deviceScaleFactor: 3,
      colorScheme: mode,
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      failed = true;
      console.error(`${mode} ${path}: ${error.message}`);
    });
    await page.goto(base + path);
    return { page, context };
  };
  const shot = async (page, name) => {
    await page.evaluate(() => document.fonts.ready);
    await settle(400); // the label animation takes 167 ms
    await page.screenshot({ path: `${out}/${name}-${mode}.png` });
  };

  let { page, context } = await open('/login');
  await page.getByText('Welcome back').waitFor();
  await shot(page, 'login');
  await page.getByTestId('login-submit').click();
  await page.getByText('Enter your email').waitFor();
  await shot(page, 'login-errors');
  await page.getByTestId('login-email').fill('alex@example.test');
  await page.getByTestId('login-password').fill('secret');
  await page.getByTestId('login-password').focus();
  await shot(page, 'login-filled');
  await context.close();

  ({ page, context } = await open('/register'));
  await page.getByText('Start your cycle').waitFor();
  await shot(page, 'register');
  await page.getByTestId('register-submit').click();
  await page.getByText('Enter a password').waitFor();
  await shot(page, 'register-errors');
  await context.close();

  ({ page, context } = await open('/?user=alex'));
  await page.getByText('Your next rep.').waitFor();
  await shot(page, 'today-empty');
  await context.close();

  // Settings in one tall frame, like the Flutter render.
  ({ page, context } = await open('/settings?user=alex', 2600));
  await page.getByText('Personal details').waitFor();
  await shot(page, 'settings');
  await context.close();
}

await browser.close();
if (failed) process.exit(1);
