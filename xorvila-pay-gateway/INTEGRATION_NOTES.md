# Source integration notes

This unified app uses the UPILerify Next.js app as the single web/API runtime because it already contains the checkout route, UPI intent/QR generation, bank-alert parser, order matcher, UTR de-duplication, SSE feed and signed webhook dispatch.

The FamPayAutoX archive was reviewed for its FamPay-specific email patterns, PostgreSQL/Prisma design and API log inspector. Its email parser and matcher are coupled to a separate Prisma schema and merchant model; copying those files into this SQLite order engine without a schema migration would create a second source of truth. The current parser only accepts senders that pass its trusted-domain and SPF/DKIM/DMARC checks. FamPay-specific email support must not be enabled by guessing a sender domain; add it only after checking an actual authenticated bank-alert email sample.

The YouPI-PG archive includes a separate multi-service backend and an Android notification observer. The observer signs device events with a paired device signing key and posts to YouPI's own `/api/v1/pollers/android/events` protocol. It is not a generic unauthenticated webhook, so its APK/backend pairing protocol has not been copied into this dashboard. The current web build uses IMAP email ingestion; Android notification observation remains a separately paired integration task.

The three archives are therefore not run as three separate websites or databases. The dashboard, checkout and API in this folder are one app. Only compatible features have been carried into the single runtime; incompatible observer/DB services are documented rather than represented as already integrated.
