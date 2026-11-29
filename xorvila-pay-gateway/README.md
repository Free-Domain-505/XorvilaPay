# Xorvila Pay Gateway

A unified Next.js UPI checkout and payment-verification console based on the uploaded UPILerify project. The repository keeps the original order engine, QR/UPI intent generation, email parsing, UTR matching, webhook signing, and SSE event feed, with a Xorvila-branded admin login and settings screen.

## Included in this build

- Single web application and API surface (`/` dashboard, `/settings`, `/login`, `/pay/[orderId]`).
- Dashboard password login using an HTTP-only, signed 12-hour session cookie.
- One server-side API key (`UPILERIFY_API_KEY`) for external API clients. The browser dashboard does not store or expose it.
- Merchant UPI ID/name settings and Gmail-compatible IMAP host/port/TLS/mailbox settings.
- IMAP app password encrypted at rest with AES-256-GCM in `data/gateway-settings.enc`.
- Existing UPI QR/intent checkout, order matching, UTR de-duplication, signed webhooks, and payment event stream.

## Run locally

Requirements: Node.js 20.9+ (Node 22 LTS recommended), npm, OpenSSL.

```bash
npm install
./scripts-setup.sh
npm run dev
```

Open `http://localhost:3000`. Dashboard password is initialized to `@xorvilamaster123` as requested. This password has already been shared in chat; change `DASHBOARD_PASSWORD` in `.env.local` before exposing the site publicly. The setup script generates one unique API key and prints it once. Keep it private.

Open **Gateway Settings** to configure the destination VPA, display name, mailbox, IMAP host, port, TLS and polling interval. Use a Gmail App Password, not your regular Gmail password. Click **Test IMAP connection**, then save.

## API authentication

External API clients use the one server-side key:

```http
Authorization: Bearer YOUR_UPILERIFY_API_KEY
```

Do not put the API key in `NEXT_PUBLIC_*` variables, frontend source, or browser localStorage. Dashboard calls authenticate with the HTTP-only session cookie instead.

## Hosting notes

This version stores orders in SQLite and encrypted settings in the server's `data/` directory. It therefore needs a persistent Node.js host/volume (for example, a VPS). Do not deploy this exact file-storage build to Vercel and assume data will persist: Vercel function filesystems are ephemeral and the in-process polling daemon does not run continuously there. A Vercel production build needs a persistent PostgreSQL settings/order adapter plus a scheduled IMAP worker or separate always-on worker service. `DISABLE_AUTO_POLLING=true` is set by the setup script; trigger `POST /api/imap/sync` with the API key from a scheduler or run a dedicated worker after configuring IMAP.

## Payment verification limitations

IMAP verifies only what the configured mailbox receives. If an app/bank does not send incoming-credit emails, it cannot be detected through IMAP. A manually submitted UTR is a claim, not proof of payment; final verification must come from a trusted bank/provider alert or authorised payment API. UPI QR codes inherently encode the destination VPA and the payer's UPI app may display beneficiary details.

This is a self-hosted payment notification/matching tool, not an RBI-authorised Payment Aggregator or bank. Use it only for payments settling directly to an account you are authorised to use. Do not collect or pool money on behalf of other merchants without the required regulatory approvals. A minor should keep any real-money merchant setup under a parent/guardian and an authorised provider's terms.
