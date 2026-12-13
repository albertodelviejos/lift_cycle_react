# Checks against the real backend

`e2e/account.e2e.ts` runs the phase 2 acceptance checks on the production Supabase project with
the app's own API modules. It is not part of `npm test` or CI.

- Use a **throwaway account only**. The last step deletes it.
- Credentials come from the environment and are never committed.
- Jest replaces `fetch` with Expo's (stubbed) one, so `e2e/environment.js` passes Node's fetch to
  the script. The steps can be re-run on the same account until the last one deletes it.
- The project requires email confirmation, so it runs in two steps:

```bash
set -a && . ./.env && set +a && E2E_STEP=signup E2E_EMAIL=… E2E_PASSWORD=… npm run e2e:account
```

Confirm the account from the email, then:

```bash
set -a && . ./.env && set +a && E2E_EMAIL=… E2E_PASSWORD=… npm run e2e:account
```
