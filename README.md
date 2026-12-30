# KAUSHLIFY — Where Skills Meet Opportunities

**Proof Over Pedigree.** KAUSHLIFY is a full-stack, skill-based recruitment and opportunity platform connecting students, freshers, skilled builders, and recruiters through blind candidate evaluation, practical assessments, and transparent rule-based matching.

---

## Code Folders

- **`frontend/`** — React + TypeScript + Tailwind CSS UI (pages, components, matching engine, blind privacy helper, 12-language i18n, state store, and assessment catalog).
- **`backend/`** — Express server (`server.ts`) handling auth, API routes, salted password hashing, server-side blind redaction, live cross-device sync, 5-admin cap, single Owner login, and retention cleanup.
- **`src/`** — Shared TypeScript types (`src/types/`) and static visual assets (`src/assets/images/`).

---

## Key Features

- **Blind Candidate Evaluation ("Proof Over Pedigree"):** Recruiters view anonymized candidate profiles (`ANS000`, `ANS001`, `ANS002`, ...) with skills, project summaries, and assessment scores. Names, self-photos, colleges, universities, gender, contact details, and personal links are stripped on the server until a shortlisted candidate's identity is explicitly revealed and logged.
- **Sequential Anonymous IDs:** New student registrations automatically receive sequential IDs starting from `ANS000` (repeat logins keep the same ID).
- **Student Workspace:** Profile editor with self-photo upload (PNG/JPG/WebP, up to 2 MB), skill tracking (self-declared vs. in-platform verified), practical projects, self-uploaded certificates, MCQ + coding skill assessments, opportunity applications, and identity-reveal notifications.
- **Recruiter Workspace:** Create and manage internships, fresher roles, projects, competitions, and freelance opportunities with customizable scoring weights (default: 40% technical skills, 25% projects, 20% assessments, 10% certifications, 5% experience), blind candidate review, side-by-side comparison, shortlisting, authorized identity reveal, and analytics.
- **Admin & Single Owner Governance:**
  - Maximum **5 Administrator accounts** enforced on the server.
  - Dedicated **Single Owner Master Login** (one-time bootstrap claim on first run, or configured via environment secrets) with full authority to suspend/remove Students, Recruiters, and Admins, run targeted or full resets (while keeping the Owner login active), and manage timing controls.
  - Horizontal single-line login views for Students, Recruiters, and Admins with date/time, device label, remaining retention countdown, search, CSV export, and **12 hr / 24 hr / 48 hr / 7 days / All** time slot filters.
  - Default **24-hour** retention window for logs, notifications, audit entries, and sessions (configurable up to 7 days, 30 days, or Keep Forever).
- **Cross-Device Sync Server:** Express backend (`backend/server.ts`) shares live data across phones, tablets, and desktops with automatic version-checked syncing.
- **Multilingual UI (12 Indian Languages):** English, Hindi, Marathi, Sanskrit, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, and Urdu (including RTL layout support). Uncovered keys fall back cleanly to English.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Framer Motion, Lucide Icons
- **Backend:** Express (`backend/server.ts`) serving `/api/*` routes with salted `scrypt` password hashing, role-based access control, server-side blind candidate redaction, and atomic JSON persistence (`./data/kaushlify-db.json`, excluded from Git)

---

## Environment Variables

Copy `.env.example` to `.env` and fill in values as needed:

```bash
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"

# Optional: Single Owner Master Login credentials (overrides first-run claim when set)
OWNER_EMAIL=""
OWNER_PASSWORD=""
```

---

## Local Development

```bash
npm install
npm run dev
```

The Express + Vite server runs on port `3000`.

### Build & Lint

```bash
npm run lint
npm run build
npm start
```

---

## Important Notes

- **Matching & Verification Transparency:** Candidate scores use a transparent, configurable rule-based engine. In-platform MCQ and coding assessments verify skills inside the app, while uploaded certificates are explicitly labeled as *self-uploaded* (not independently verified).
- **Persistence:** Runtime accounts and records are stored on the server's local disk (`./data/kaushlify-db.json`) so connected devices share live state while the server runs. For permanent storage across container restarts or redeployments, connect a managed database such as Supabase or Firebase.
- **Security:** Passwords are never hardcoded or returned to browsers; they are salted and hashed server-side. Claim your single **Owner** account (or set `OWNER_EMAIL` / `OWNER_PASSWORD`) before sharing the deployed link broadly.
