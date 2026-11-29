#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [ -f .env.local ]; then
  echo ".env.local already exists; refusing to overwrite it."
  exit 1
fi
command -v openssl >/dev/null 2>&1 || { echo "OpenSSL is required."; exit 1; }
API_KEY="$(openssl rand -hex 32)"
SESSION_SECRET="$(openssl rand -hex 32)"
ENCRYPTION_KEY="$(openssl rand -hex 32)"
WEBHOOK_SECRET="$(openssl rand -hex 32)"
cat > .env.local <<ENV
# Generated locally by scripts-setup.sh. Keep this file private.
DASHBOARD_PASSWORD=@xorvilamaster123
DASHBOARD_SESSION_SECRET=${SESSION_SECRET}
SETTINGS_ENCRYPTION_KEY=${ENCRYPTION_KEY}
UPILERIFY_API_KEY=${API_KEY}
WEBHOOK_SECRET=${WEBHOOK_SECRET}
DEFAULT_UPI_ID=
DEFAULT_UPI_NAME="Xorvila Merchant"
GMAIL_ADDRESS=
GMAIL_APP_PASSWORD=
WEBHOOK_URL=
DATABASE_PATH=./data/xorvila-pay.db
NEXT_PUBLIC_APP_URL=http://localhost:3000
DISABLE_AUTO_POLLING=true
ENV
chmod 600 .env.local
mkdir -p data
printf '\nXorvila Pay environment created.\n'
printf 'Dashboard password: @xorvilamaster123 (change it before any public deployment)\n'
printf 'API key (save this now; it is server-side only): %s\n' "$API_KEY"
printf 'Session + encryption secrets generated and stored in .env.local.\n'
