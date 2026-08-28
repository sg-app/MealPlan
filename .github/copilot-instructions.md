# MealPlan – Copilot / Assistant Instructions

Diese Datei beschreibt die Konventionen, damit Assistenten und Entwickler konsistent am Projekt mitarbeiten können.

## Projektüberblick

**MealPlan** ist eine mobile-optimierte Browser-App (Fokus iPhone) zur Wochenplanung von Mahlzeiten.

- **Stack:** Node.js + TypeScript + Express + PostgreSQL (Backend), React 19 + TypeScript + Vite (Frontend)
- **Styling:** Tailwind CSS als Haupt-Styling (Utility-Classes direkt in Komponenten), MUI (Material) für interaktive Bausteine (Autocomplete, Dialoge, Menüs, Bottom-Navigation)
- **State:** React Query (Server-State) + React Router; Ansichts- und Slot-Einstellungen (Cards/Grid, Slots ein-/ausblendbar) im `localStorage`
- **Betrieb:** selbst-gehostetes Docker-Image (Multi-Stage), Docker-Compose für lokale Entwicklung; CI/CD über GitHub Actions

**Architektur (Monorepo):**

```
MealPlan/
  backend/   Express-API (src/), node-pg-migrate-Migrationen (migrations/), Tests (test/)
  frontend/  React-App (src/), Tests (test/)
  Dockerfile, docker-compose.yml, GitVersion.yml, cliff.toml
  .github/workflows/ci-cd.yml
```

## Naming- und File-Org-Konventionen

- Components werden in Ordner mit PascalCase-Namen abgelegt (z.B. `components/WeekCards/WeekCards.tsx`), Komponenten-Dateinamen im PascalCase.
- API-Typen (Meal, PlanEntry, Stats) leben im Frontend unter `src/api/types.ts`, dedizierte API-Module unter `src/api/`.
- Tab-/Dateinamen: `kebab-case` für generische Dateien (z.B. `vite.config.ts`), PascalCase für React-Komponenten.
- Backend-Routen als Factory-Funktionen (`createMealsRouter(pool)`, `createPlansRouter(pool)`), damit Tests einen eigenen Pool injizieren können.

## API-Konventionen

- REST unter `/api`; Meals: `GET/POST /api/meals`, `PATCH/DELETE /api/meals/:id`, `GET /api/meals/stats`; Plans: `GET /api/plans?week_start=YYYY-MM-DD`, `PUT/DELETE /api/plans/:slot/:date`.
- Validierung mit **Zod**; bei Validierungsfehler → `400`, bei Duplikat → `409` (mit bestehender ID), bei nicht gefunden → `404`.
- Fehlerbehandlung zentral über einen Express-Error-Middleware; `err.status` steuert den HTTP-Status.
- Slot-Coding: `0`=Frühstück, `1`=Mittag, `2`=Abend. Datumswerte immer als `YYYY-MM-DD` (UTC) speichern.

## Datenbank-Konventionen

- Migrationen ausschließlich über **node-pg-migrate** (`backend/migrations/`, JavaScript-Dateien).
- Zeitstempel in **TIMESTAMPTZ / UTC** speichern.
- Mahlzeiten: `mealz` (id, name, created_at) – Name case-insensitiv eindeutig (funktionaler Unique-Index auf `LOWER(name)`).
- Wochenplan: `plans` (id, meal_id → mealz ON DELETE CASCADE, slot, plan_date, created_at) – `UNIQUE (slot, plan_date)`.
- Migrationen anwenden: `npm run migrate:up` (im `backend/`).

## Test-Konventionen

- **Backend:** `node:test` + `tsx` + Supertest + Testcontainers/PostgreSQL (isolierte Test-DB über Docker). Ausführen: `npm test` in `backend/`.
- **Frontend:** Vitest + React Testing Library + MSW (Mock Service Worker) für API-Mocks. Ausführen: `npm test` in `frontend/`.
- Tests für Kernlogik (Stats, Duplikat-Erkennung, Planckollisionen, Wochenlogik) sind Pflicht.

## Pre-commit / CI-Pipeline

- **Husky + lint-staged** führen ESLint + Prettier auf gestagte Dateien vor jedem Commit aus.
- **GitHub Actions** (`ci-cd.yml`): GitVersion → Tests/Lint → Docker-Build (amd64/arm64, GHCR-Push) → Release (git-cliff + softprops/action-gh-release).
- Changelog wird mit **git-cliff** generiert; Konfiguration in `cliff.toml`.

## Styling-Konventionen

- **Hauptstyling: Tailwind CSS** – Utility-Classes direkt als `className` in den Komponenten (Layout, Abstände, Farben, Typografie, Mobile-Optimierung).
- **MUI** für interaktive Bausteine (Autocomplete, Dialoge, Menüs, Bottom-Navigation); optische Feinabstimmung wo möglich per Tailwind-`className`.
- Eigene Styles (separate CSS-Dateien oder MUI-`sx`/`styled`) nur ausnahmsweise und bewusst.
- Das MUI-Theme bleibt hauptsächlich für Farb-Primitives (beim Logo) relevant.
- Mobile: Touch-Zielgrößen ≥ 44px, `font-size ≥ 16px` (gegen iOS-Autozoom), responsive WeekCards/WeekGrid.

## Libraries / Dependencies

- Nur **aktuelle, stabile Versionen** verwenden (kein Altstand). Vor Integration jeder Library die aktuellste Version in der Package-Registry prüfen: `npm view <pkg> version`.
- Veraltete Dependencies werden nicht übernommen und regelmäßig aktualisiert.
