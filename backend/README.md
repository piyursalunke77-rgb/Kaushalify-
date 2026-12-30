# Backend Code (`backend/`)

Contains the Express server (`server.ts`) for KAUSHLIFY:

- **Auth & Roles:** Salted `scrypt` password hashing, student registration with sequential `ANS000` IDs, 5-account Admin cap, and single Owner Master login (one-time claim or `OWNER_EMAIL` / `OWNER_PASSWORD`).
- **Blind Privacy:** Strips candidate PII on the server for recruiters before an authorized identity reveal.
- **Live Cross-Device Sync & Retention:** `/api/version` + `/api/state` sync across devices with default 24-hour retention (`6 hr` to `30 days` or `Keep Forever`).
- **Governance:** Admin & Owner endpoints for suspending/removing users, adjusting retention/session windows, running cleanup, and scoped resets.
