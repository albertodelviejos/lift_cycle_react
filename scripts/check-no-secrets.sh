#!/usr/bin/env bash
# Fails if a tracked file contains a Supabase key or a signing secret.
# Allowed: the words "service_role" in docs and tests that check the app refuses such keys.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

status=0
files=$(git ls-files -co --exclude-standard)

# JWTs (legacy anon and service role keys) and new-style secret keys.
if echo "$files" | xargs grep -nIE 'eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.|sb_secret_[A-Za-z0-9_-]{20,}' -- 2>/dev/null; then
  echo "::error::A Supabase key is in a tracked file. Keys belong in .env, which is not committed."
  status=1
fi

if echo "$files" | grep -vE '(^docs/|^CLAUDE\.md$|\.test\.tsx?$|^scripts/check-no-secrets\.sh$)' |
  xargs grep -nI 'service_role' -- 2>/dev/null; then
  echo "::error::'service_role' appears in app code. The app must only use the anon key."
  status=1
fi

if echo "$files" | grep -E '(^|/)\.env$|\.(p8|p12|mobileprovision|keychain-db)$'; then
  echo "::error::Environment or signing files must not be committed."
  status=1
fi

# The anon key from the local .env must not appear in any tracked file.
if [[ -f .env ]]; then
  key=$(sed -n 's/^EXPO_PUBLIC_SUPABASE_ANON_KEY=//p' .env)
  if [[ -n "$key" ]] && echo "$files" | grep -v '^\.env$' | xargs grep -lF -- "$key" 2>/dev/null; then
    echo "::error::The anon key from .env is in a tracked file."
    status=1
  fi
fi

[[ $status -eq 0 ]] && echo "No secrets found in tracked files."
exit $status
