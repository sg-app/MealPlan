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
| Docker   | Multi-Stage-Build, Docker-Compose (postgres + app)                                     |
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

**1. Abhängigkeiten installieren**

```bash
# an der Repo-Wurzel
npm run install:all
```

**2. Datenbank starten (PostgreSQL via Docker)**

```bash
docker compose up -d db
```

**3. Migrationen anwenden**

```bash
cd backend
cp .env.example .env      # bei Bedarf anpassen
npm run migrate:up
```

**4. Backend starten**

```bash
cd backend
npm run dev       # http://localhost:8080
```

**5. Frontend starten**

```bash
cd frontend
npm run dev       # http://localhost:5173  (proxied /api -> :8080)
```

## Docker (gesamte App)

```bash
docker compose up --build
# App:  http://localhost:8080
# DB:   postgres://mealplan:mealplan@localhost:5432/mealplan
```

Beim Start der App werden ausstehende Migrationen automatisch ausgeführt (inkl. Seed-Daten).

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
