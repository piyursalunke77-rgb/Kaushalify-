# KAUSHLIFY — Where Skills Meet Opportunities

**Proof Over Pedigree.** KAUSHLIFY is a full-stack, skill-based recruitment and opportunity platform connecting students, freshers, skilled builders, and recruiters through blind candidate evaluation, practical assessments, and transparent rule-based matching.

---

## Project Structure (Frontend, Backend & Core Modules)

Every folder and file is organized by its responsibility so you can browse the codebase cleanly on GitHub.

```text
kaushlify/
├── server.ts                         # BACKEND: Express server, auth, API routes, live sync & retention
├── index.html                        # FRONTEND ENTRY: HTML shell & SEO metadata
├── package.json                      # Dependencies & npm scripts (dev, build, start, lint)
├── vite.config.ts                    # Vite bundler config & asset copy plugin
├── tsconfig.json                     # TypeScript compiler config
├── .env.example                      # Environment variable placeholders (no secrets)
├── README.md                         # Project documentation & architecture guide
│
└── src/
    ├── main.tsx                      # FRONTEND BOOTSTRAP: React root mount
    ├── App.tsx                       # FRONTEND ROUTER: Maps all 21 pages & role views
    ├── index.css                     # STYLING: Tailwind CSS v4 theme & tokens
    │
    ├── types/
    │   └── index.ts                  # SHARED TYPES: User, Student, Recruiter, Owner, Job, Audit types
    │
    ├── store/
    │   └── useAppStore.tsx           # CLIENT STATE & API SYNC: Talks to server.ts with 4s live polling
    │
    ├── data/
    │   └── seedData.ts               # STATIC CATALOG: Active image paths, quiz bank & coding challenges
    │
    ├── lib/                          # CORE LOGIC & ENGINES
    │   ├── matching.ts               # Rule-based weighted skill-matching engine (0–100 breakdown)
    │   ├── privacy.ts                # Blind recruitment PII redactor (hides identity before reveal)
    │   ├── i18n.ts                   # Multilingual dictionary adapter (12 Indian languages + RTL)
    │   └── utils.ts                  # Formatting, ID generation & className helpers
    │
    ├── components/                   # REUSABLE UI & LAYOUT
    │   ├── layout/
    │   │   ├── PublicHeader.tsx      # Landing/public top navigation bar
    │   │   ├── PublicFooter.tsx      # Public site footer
    │   │   ├── DashboardShell.tsx    # Sidebar & topbar for Student, Recruiter, Admin & Owner
    │   │   ├── LanguageSelector.tsx  # 12-language switcher dropdown
    │   │   └── ToastContainer.tsx    # In-app notification toasts
    │   ├── shared/
    │   │   ├── CandidateScoreCard.tsx # Transparent match score breakdown card
    │   │   └── MediaFallback.tsx     # Safe image container with fallback styling
    │   └── ui/
    │       ├── button.tsx            # Reusable button variants
    │       ├── card.tsx              # Glassmorphic card primitives
    │       ├── dialog.tsx            # Confirmation & detail modal dialogs
    │       ├── input.tsx             # Input, Label & Select form controls
    │       └── progress.tsx          # Animated progress & score bars
    │
    ├── pages/                        # FRONTEND PAGES (21 Views)
    │   ├── LandingPage.tsx           # Public home page with live platform metrics
    │   ├── AboutPage.tsx             # Mission & Proof Over Pedigree principles
    │   ├── HowItWorksPage.tsx        # Step-by-step blind evaluation workflow
    │   ├── OpportunitiesPage.tsx     # Public & student job portal with filters
    │   ├── JobDetailsPage.tsx        # Opportunity details & anonymous apply flow
    │   ├── LoginPage.tsx             # Standard login + Single Owner Master Login / setup
    │   ├── RegisterPage.tsx          # Candidate, Recruiter & Admin (max 5) sign-up
    │   │
    │   ├── StudentDashboard.tsx      # Student KPIs, ANS ID, scores & activity
    │   ├── StudentProfilePage.tsx    # Profile editor with self-photo upload (max 2 MB)
    │   ├── SkillAssessmentPage.tsx   # MCQ + coding challenge verification
    │   ├── ProjectsCertsPage.tsx     # Practical projects & self-uploaded certificates
    │   ├── StudentApplicationsPage.tsx # Application tracking & identity-reveal alerts
    │   │
    │   ├── RecruiterDashboard.tsx    # Recruiter metrics & recent applicants
    │   ├── ManageJobsPage.tsx        # Create/edit/delete jobs with custom scoring weights
    │   ├── BlindCandidatesPage.tsx   # Anonymous candidate review (ANS000, ANS001, ...)
    │   ├── CandidateComparisonPage.tsx # Side-by-side radar & score comparison
    │   ├── ShortlistManagementPage.tsx # Shortlist queue & audited identity reveal
    │   │
    │   ├── AdminDashboard.tsx        # Admin & Owner Master Console (time slots, retention, user controls)
    │   ├── AnalyticsReportsPage.tsx  # Charts, recruitment insights & CSV export
    │   ├── NotificationsPage.tsx     # Role-based notifications center
    │   └── SettingsPage.tsx          # Language settings, storage mode & admin/owner reset
    │
    └── assets/images/                # VISUAL ASSETS
        ├── hero_kaushlify_branded_*.jpg   # Active Landing hero photo (with KAUSHLIFY sign)
        └── prism_option_11_water_*.jpg    # Active Blind Evaluation prism photo
```

---

## Backend API Overview (`server.ts`)

| Area | Endpoint(s) | Purpose |
| :--- | :--- | :--- |
| **Live Sync** | `GET /api/version`, `GET /api/state` | Role-scoped state loading & change detection across devices |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` | Salted `scrypt` auth, max 5 Admins, sequential `ANS000` student IDs |
| **Single Owner** | `GET /api/owner/status`, `POST /api/owner/claim` | One-time Owner Master account setup (locked once claimed or env-set) |
| **Students** | `PUT /api/students/:id/profile`, `POST/DELETE .../projects`, `.../certificates`, `.../assessments` | Profile, photo upload validation, evidence & skill verification |
| **Jobs & Applications** | `POST/PATCH/DELETE /api/jobs`, `POST /api/jobs/:id/apply`, `PATCH /api/applications/:id/status`, `POST /api/applications/:id/reveal` | Job CRUD, blind apply, shortlist & audited identity reveal |
| **Admin & Owner Controls** | `PATCH/DELETE /api/admin/users/:role/:id`, `PATCH /api/admin/settings`, `POST /api/admin/prune`, `POST /api/admin/reset` | Suspend/remove users (Owner can manage Admins), retention timing (default 24 hr), scoped resets |

---

## Key Features

- **Blind Candidate Evaluation ("Proof Over Pedigree"):** Recruiters receive server-redacted profiles (`ANS000`, `ANS001`, ...) until a shortlisted candidate's identity is explicitly revealed and logged.
- **Sequential Anonymous IDs:** New student registrations increment `ANS000` → `ANS001` → `ANS002` (repeat logins keep the same ID).
- **5-Admin Cap + Single Owner Login:** Server enforces a 5-account Administrator cap and supports one single Owner login with full control over Students, Recruiters, Admins, retention duration, and resets.
- **24-Hour Default Retention & Time Slots:** Admin/Owner Console filters logins by **12 hr / 24 hr / 48 hr / 7 days / All**, displays remaining retention time on every row, and lets you adjust retention (`6 hr` to `30 days` or `Keep Forever`) and session duration.
- **Cross-Device Sync:** Shared Express server syncs updates across phones, tablets, and desktops automatically.
- **Multilingual UI (12 Indian Languages):** English, Hindi, Marathi, Sanskrit, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, and Urdu (with RTL support).

---

## Environment Variables

Copy `.env.example` to `.env`:

```bash
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"

# Optional: Single Owner Master Login credentials (overrides first-run claim when set)
OWNER_EMAIL=""
OWNER_PASSWORD=""
```

---

## Run Locally

```bash
npm install
npm run dev      # Starts Express + Vite server on port 3000
```

### Verify & Run Production Build

```bash
npm run lint
npm run build
npm start
```

---

## Important Notes

- **Scoring & Certificates:** Match scores use a transparent rule-based engine. Uploaded certificates are honestly labeled as *self-uploaded* (not independently verified).
- **Storage:** Runtime data is saved on the server's local disk (`./data/kaushlify-db.json`, excluded from Git via `.gitignore`). For permanent storage across container restarts or redeployments, connect a managed database such as Supabase or Firebase.
- **Security:** Passwords are never hardcoded or returned to browsers; they are salted and hashed on the server. Claim your single **Owner** account (or set `OWNER_EMAIL` / `OWNER_PASSWORD`) before sharing the link broadly.
