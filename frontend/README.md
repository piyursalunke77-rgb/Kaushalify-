# Frontend Code (`frontend/`)

Contains the React + TypeScript + Tailwind CSS user interface for KAUSHLIFY:

- **`App.tsx` / `main.tsx` / `index.css`:** App entry point, role-based router, and Tailwind theme.
- **`pages/`:** All 21 public, Student, Recruiter, Admin, and Owner views.
- **`components/`:** Shared layout shell, header/footer, language switcher, score cards, and UI primitives.
- **`store/useAppStore.tsx`:** API client state & live cross-device sync.
- **`lib/`:** Rule-based matching engine (`matching.ts`), blind recruitment redactor (`privacy.ts`), 12-language i18n dictionary (`i18n.ts`), and utilities.
- **`data/seedData.ts`:** Active image references, MCQ quiz bank, and coding challenge catalog.
