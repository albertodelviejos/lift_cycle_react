# Checks against the real backend

`e2e/account.e2e.ts` runs the phase 2 acceptance checks on the production Supabase project with
the app's own API modules. It is not part of `npm test` or CI.

- Use a **throwaway account only**. The last step deletes it.
- Credentials come from the environment and are never committed.
- The project requires email confirmation, so it runs in two steps:

```bash
set -a && . ./.env && set +a && E2E_STEP=signup E2E_EMAIL=… E2E_PASSWORD=… npm run e2e:account
```

Confirm the account from the email, then:

```bash
set -a && . ./.env && set +a && E2E_EMAIL=… E2E_PASSWORD=… npm run e2e:account
```
