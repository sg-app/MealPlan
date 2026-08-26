# MealPlan

**Mobile-optimierte Wochenplanung für Mahlzeiten** – ein Mealplan für Frühstück, Mittag und Abend (7 Tage × 3 Slots). Backend: Node.js + Express + PostgreSQL. Frontend: React 19 + TypeScript + Vite, gestylt hauptsächlich mit **Tailwind CSS** und interaktiven Bausteinen aus **Material UI (MUI)**.

> Single-User ohne Login. Eine Mahlzeit = nur ein Name. Statistik je Mahlzeit: Häufigkeit gesamt, Ø pro Woche, letzte Planung.

---

## Technologie-Stack

| Ebene    | Technologie                                                                            |
| -------- | -------------------------------------------------------------------------------------- |
| Backend  | Node.js (TypeScript), Express 5, pg, Zod, node-pg-migrate                              |
| Frontend | React 19, TypeScript, Vite, **Tailwind CSS**, MUI, React Query, React Router           |
| Tests    | Backend: `node:test` + tsx + Supertest + Testcontainers · Frontend: Vitest + RTL + MSW |
| Docker   | Multi-Stage-Build (Produktion) · Docker-Compose nur für PostgreSQL (Dev)               |
| CI/CD    | GitHub Actions (GitVersion, git-cliff, GHCR-Push, Release)                             |
| Qualität | ESLint + Prettier + Husky + lint-staged (Pre-commit)                                   |

---

## Projektstruktur

```
MealPlan/
  backend/    Express-API (src/), Migrationen (migrations/), Tests (test/), package.json
  frontend/   React-App (src/), Tests (src/test/), package.json
  Dockerfile, docker-compose.yml, GitVersion.yml, cliff.toml
  .husky/pre-commit
  .github/workflows/ci-cd.yml
  .github/copilot-instructions.md
```

## Lokale Entwicklung

Backend und Frontend laufen als lokale Dev-Server (mit Hot-Reload) – nur die Datenbank wird via Docker gestartet.

**1. Abhängigkeiten installieren**

```bash
# an der Repo-Wurzel
npm run install:all
```

**2. Datenbank starten (PostgreSQL via Docker)**

```bash
npm run db:up          # entspricht: docker compose up -d db
```

**3. Migrationen einmalig anwenden**

```bash
cp backend/.env.example backend/.env    # bei Bedarf anpassen
npm run migrate:up
```

**4. Backend + Frontend Dev-Server starten (ein Befehl)**

```bash
npm run dev
# Backend:  http://localhost:8080
# Frontend: http://localhost:5173  (proxied /api -> :8080)
```

Alternativ können die Dev-Server auch getrennt gestartet werden:

```bash
npm run dev:backend     # nur Backend (tsx watch)
npm run dev:frontend    # nur Frontend (Vite)
```

## Docker (nur Datenbank)

Für die lokale Entwicklung wird **nur** die PostgreSQL-Datenbank in Docker betrieben – die App läuft nicht als Container:

```bash
docker compose up -d db     # oder: npm run db:up
# DB: postgres://mealplan:mealplan@localhost:5432/mealplan
docker compose down         # oder: npm run db:down
```

Das Produktions-Image (Multi-Stage-Build, inkl. automatischer Migrationen beim Start) wird direkt über `docker build` bzw. in der CI/CD erzeugt – siehe `Dockerfile`.

## Tests & Qualität

```bash
# Backend-Tests (Testcontainers startet eine isolierte Postgres-Instanz via Docker)
cd backend && npm test

# Frontend-Tests
cd frontend && npm test

# Linting / Formatierung
cd backend && npm run lint
cd frontend && npm run lint
npx prettier --write .        # Formatierung im ganzen Repo
```

Pre-commit prüft automatisch gestagte Dateien per `lint-staged` (ESLint + Prettier).

## API-Überblick (REST unter `/api`)

### Mahlzeiten `/api/meals`

| Methode | Pfad                    | Funktion                                                    |
| ------- | ----------------------- | ----------------------------------------------------------- |
| GET     | `/meals?search=&limit=` | Suche + Liste (case-insensitive, `ILIKE`), alphabetisch     |
| POST    | `/meals`                | Neue Mahlzeit anlegen (Duplikat → `409` mit bestehender ID) |
| PATCH   | `/meals/:id`            | Umbenennen (eindeutig, case-insensitive)                    |
| DELETE  | `/meals/:id`            | Löschen (entfernt Planungen via CASCADE)                    |
| GET     | `/meals/stats`          | Statistik: Häufigkeit, Ø/Woche, letzte Planung              |

### Wochenplan `/api/plans`

| Methode | Pfad                  | Funktion                                        |
| ------- | --------------------- | ----------------------------------------------- |
| GET     | `/plans?week_start=…` | Alle Einträge einer Woche (Montag–Sonntag)      |
| PUT     | `/plans/:slot/:date`  | Eintrag setzen/ändern (Body `{ "meal_id": n }`) |
| DELETE  | `/plans/:slot/:date`  | Eintrag entfernen                               |

**Slot-Coding:** `0`=Frühstück, `1`=Mittag, `2`=Abend. Datumswerte als `YYYY-MM-DD` (UTC).

**Statistik:** Ø pro Woche = Gesamtanzahl ÷ Wochen seit der ersten Planung (Minimum 1).

## Datenmodell

```
mealz    (id, name [UNIQUE case-insensitive], created_at)
plans    (id, meal_id → mealz ON DELETE CASCADE, slot 0-2, plan_date, created_at, UNIQUE(slot, plan_date))
```

---

## Changelog

Siehe [`CHANGELOG.md`](./CHANGELOG.md) (wird bei jedem Release per git-cliff generiert).
