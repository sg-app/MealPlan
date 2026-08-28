# MealPlan – Implementierungsplan

## 1. Projektübersicht

**MealPlan** ist eine mobile-optimierte Browser-App (Fokus iPhone) zur Wochenplanung von Mahlzeiten. Backend: Node.js + PostgreSQL. Frontend: React + TypeScript + **Tailwind CSS (Haupt-Styling)** + MUI (Material Design). Betrieb als selbst-gehostetes Docker-Image, inkl. Docker-Compose für lokale Entwicklung und als Beispiel. Automatisierte CI/CD-Pipeline über GitHub Actions.

**Geklärte Entscheidungen (Defaults):**

- Single-User ohne Login; DB-Schema zukunftssicher mit Platzhalter für `user_id`
- Mahlzeit = nur Name (keine Zutaten/Rezepte/Kalorien/Bilder)
- Statistik: Häufigkeit gesamt, Ø pro Woche, Datum der letzten Planung (ohne Filter)
- Ein Eintrag pro Tag und Slot (Frühstück/Mittag/Abend)

## 2. Technologie-Stack

| Ebene          | Technologie                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| Backend        | Node.js (TypeScript), Express, PostgreSQL (pg-Pool), Zod für Validierung                                       |
| Frontend       | React 19, TypeScript, Vite, **Tailwind CSS (Haupt-Styling)**, MUI (Material Design), React Query, React Router |
| Tests Backend  | node:test + tsx, Supertest (Router-Tests), Testcontainers/PostgreSQL (DB)                                      |
| Tests Frontend | Vitest + React Testing Library, Mock Service Worker (MSW) für API                                              |
| DB-Migrationen | node-pg-migrate                                                                                                |
| Docker         | Multi-Stage-Build (Backend + Frontend zusammen)                                                                |
| Compose        | postgres + app (lokale Entwicklung)                                                                            |
| Code-Qualität  | ESLint + Prettier, Husky + lint-staged (Pre-commit)                                                            |
| CI/CD          | GitHub Actions mit GitVersion, git-cliff, GHCR-Push, Release                                                   |

> **Sprachen:** TypeScript als Standard für Frontend und Backend. JavaScript nur wo nötig (node-pg-migrate-Migrationen, Lint-/Prettier-Konfigurationen).

> **Aktuelle Versionen:** Es werden ausschließlich aktuelle, stabile Library-Versionen verwendet (kein Altstand). Vor Integration jeder Library wird die aktuellste Version geprüft (z.B. `npm view <pkg> version`) und im Plan/Beschreibung dokumentiert. Veraltete Dependencies werden nicht übernommen und regelmäßig aktualisiert.

> **Styling-Vorgabe:** Das Styling wird **hauptsächlich mit Tailwind CSS** umgesetzt (Utility-first, direkt als `className` in den Komponenten). MUI bleibt primär für interaktive Komponenten und deren Verhalten (Autocomplete, Dialoge, Menüs, Bottom-Navigation) erhalten. Layout, Abstände, Farben, Typografie und die mobile Optimierung werden bevorzugt über Tailwind gestaltet. MUI-Komponenten werden per `className`/Tailwind dort ergänzt, wo es sinnvoll ist. Eigene Styles (separate CSS-Dateien oder MUI-`sx`/`styled`) sind nur ausnahmsweise und bewusst einzusetzen; das MUI-Theme bleibt hauptsächlich für Farb-Primitives (beim Logo) relevant.

## 3. Datenmodell (PostgreSQL)

```
mealz            -- Mahlzeiten-Sammlung
  id            SERIAL PRIMARY KEY
  name          VARCHAR(300) NOT NULL UNIQUE (case-insensitive)
  created_at    TIMESTAMPTZ DEFAULT now()

plans           -- Wochenplanung
  id            SERIAL PRIMARY KEY
  meal_id       INTEGER REFERENCES mealz(id) ON DELETE CASCADE
  slot          SMALLINT NOT NULL CHECK (slot BETWEEN 0 AND 2)  -- 0=Frühstück, 1=Mittag, 2=Abend
  plan_date     DATE NOT NULL
  created_at    TIMESTAMPTZ DEFAULT now()
  UNIQUE (slot, plan_date)          -- ein Eintrag pro Slot und Tag
```

Spätere Erweiterung: Spalte `user_id` in beiden Tabellen ergänzbar.

## 4. Backend-API (REST unter `/api`)

### Mahlzeiten

| Methode | Pfad                    | Funktion                                                            |
| ------- | ----------------------- | ------------------------------------------------------------------- |
| GET     | `/meals?search=&limit=` | Suche + Liste (case-insensitive, `ILIKE %term%`), alphabetisch      |
| POST    | `/meals`                | Neue Mahlzeit anlegen, bei Duplikat `409` mit bestehender ID        |
| PATCH   | `/meals/:id`            | Umbenennen (eindeutig, case-insensitive)                            |
| DELETE  | `/meals/:id`            | Löschen (entfernt auch Planungen via CASCADE)                       |
| GET     | `/meals/stats`          | Statistik je Mahlzeit: wie oft geplant, Ø pro Woche, letzte Planung |

### Wochenplan

| Methode | Pfad                           | Funktion                                    |
| ------- | ------------------------------ | ------------------------------------------- |
| GET     | `/plans?week_start=YYYY-MM-DD` | Alle Einträge einer Woche (Montag–Sonntag)  |
| PUT     | `/plans/:slot/:date`           | Eintrag setzen/ändern (Body: `{ meal_id }`) |
| DELETE  | `/plans/:slot/:date`           | Eintrag entfernen                           |

**Statistik-Logik:** Ø pro Woche = Gesamtanzahl Planungen ÷ Anzahl Wochen seit der ersten Planung (Minimum 1). „Zuletzt geplant" zeigt das Datum bzw. „vor X Wochen".

## 5. Frontend-Struktur (React + TS + Tailwind + MUI)

```
src/
  api/            axios-Client + Typen (Meal, PlanEntry, Stats)
  components/
    WeekCards/   Card-Liste (1 Card pro Tag, Frühstück/Mittag/Abend untereinander)
    WeekGrid/    Alternatives Wochenraster (Slots als Spalten; Wahl in den Einstellungen)
    MealPicker/   Sucheingabe mit Autocomplete, „Neue Mahlzeit anlegen"
    AppBar/       Kopfzeile mit Wochen-Navigation + Logo + Einstellungen
  context/        SettingsContext (Ansicht + Slots im Browser-Storage)
  pages/
    WeekPage/     Hauptansicht der aktuellen Woche
    StatsPage/    Statistik-Seite (erreichbar über Bottom-Navigation)
  theme/          MUI-Theme (Farb-Primitives passend zum Logo), Tailwind-Theme
  assets/
    logo.svg      Logo als SVG (Favicon + AppBar)
  styles/         tailwind.css (Tailwind-Direktiven) + zentrale Tailwind-Konfiguration
  test/           Vitest-Setup + Tests
  App.tsx, main.tsx
```

**Styling:** Layout, Layout-Abstände, Farben, Typografie und Mobile-Optimierung werden mit **Tailwind-Util-Classes** direkt in den Komponenten umgesetzt. MUI liefert die interaktiven Bausteine (Autocomplete, Dialoge, Menüs, Bottom-Navigation); ihre optische Feinabstimmung erfolgt wo sinnvoll per Tailwind-`className`.

### Kernfunktionen der UI

- **Wochenansicht:** Card pro Tag mit Frühstück/Mittag/Abend untereinander; der heutige Tag wird hervorgehoben. Tap auf eine Mahlzeit öffnet den MealPicker.
- **MealPicker:** Material Autocomplete; Eingabe sucht live in der DB. Existiert die Eingabe nicht, erscheint „Mahlzeit 'X' anlegen" – speichert und wählt direkt aus.
- **Wochen-Navigation:** Pfeile vor/zurück, „Heute"-Button, Anzeige „KW 35 / 2026". Navigation auf **3 Monate zurück / 1 Monat vor** begrenzt (anpassbar).
- **Ansicht & Slots einstellbar:** Einstellungs-Dialog in der Kopfzeile wählt zwischen Cards- und Grid-Ansicht und blendet einzelne Slots (Frühstück/Mittag/Abend) aus – beides gespeichert im `localStorage`.
- **Statistik (eigene Seite):** Liste aller Mahlzeiten sortiert nach „am längsten nicht geplant"; zeigt Gesamtzahl, Ø/Woche, letzte Planung. Mahlzeiten hier umbenennbar/löschbar (mit Confirm-Dialog).
- **Logo:** Ein SVG-Logo (z.B. Teller mit Häkchen in Material-Farben) wird als **Favicon** (`index.html`, Apple-Touch-Icon) und in der **AppBar** angezeigt.

### Mobile-Optimierung

- Responsive Card-Liste (1 Card pro Tag, Mahlzeiten untereinander)
- Touch-/freundliche Zielgrößen (min. 44px), Bottom-Navigation mit den Seiten „Woche" und „Statistik"
- `viewport`-Meta, PWA-ähnliches Verhalten (kein Zoom auf Input-Fokus, `font-size ≥16px` gegen iOS-Autozoom)

## 6. Docker & Compose

```
docker-compose.yml      (Root)
  services:
    db:      postgres:16-alpine, Volume, Healthcheck
    app:     build: ., Port 8080, depends_on db (healthy)

Dockerfile (Root, Multi-Stage)
  Stage 1: build frontend (node:24-alpine, vite build)
  Stage 2: build backend (node:24-alpine, tsc → dist)
  Stage 3: runtime (node:24-alpine) – Express serviert Frontend-`dist/` statisch + REST-API
  Build-Arg: VERSION (z.B. SemVer aus Pipeline) für Logging/Metadaten
```

## 7. Pre-commit & Code-Qualität

- **Husky** + **lint-staged**: Pre-commit-Hook führt Linter/Formatter auf gestagte Dateien aus
- **ESLint + Prettier** für Frontend und Backend (TypeScript-Regeln, ein Setup pro Package)
- Konfiguration: `.husky/pre-commit` → `lint-staged` → ESLint + Prettier
- Hook-Installation: `npm run prepare` (husky) direkt nach dem Scaffolding
- **Initialer Lauf:** sobald das Projektgerüst komplett ist, löst der erste Commit den Pre-commit-Hook aus

## 8. GitHub Actions Pipeline (`ci-cd.yml`)

Struktur in Anlehnung an CamCare, mit eigenständiger GitVersion-/git-cliff-Konfiguration (kein Shared-Repo).

| Job            | Beschreibung                                                                                                                                                                                             |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **gitversion** | Checkout (fetch-depth: 0), eigene `GitVersion.yml` aus Repo, GitVersion-Action → SemVer-Outputs                                                                                                          |
| **test**       | Node-Setup, Migrationen auf Test-DB, Backend-Tests (node:test/Vitest) + Frontend-Tests (Vitest), Lint                                                                                                    |
| **build**      | Depends on test, Docker-Build (Multi-Platform amd64/arm64), Push zu `ghcr.io/<repo>` nur auf `main`/`develop`, staged Tags (latest, MAJOR, MAJOR.MINOR, SemVer; develop: pre/develop/SemVer)             |
| **release**    | Depends on gitversion/test/build, nur `main`/`develop`: `git-cliff` erzeugt Changelog (eigene `cliff.toml`) → GitHub Release mit `softprops/action-gh-release` (Tag = SemVer, Pre-Release auf `develop`) |

**Zusätzliche Dateien:**

- `GitVersion.yml` im Repo (Mode: ContinuousDelivery, Assembly-Versioning)
- `.github/workflows/ci-cd.yml` – Pipeline
- `cliff.toml` – Changelog-Konfiguration für git-cliff
- `CHANGELOG.md` – wird bei jedem Release generiert

## 9. Projektstruktur (Monorepo)

```
MealPlan/
  Plan.md
  ImplementationPlan.md
  docker-compose.yml
  Dockerfile
  README.md
  GitVersion.yml
  cliff.toml
  CHANGELOG.md
  .husky/
    pre-commit
  .github/
    workflows/
      ci-cd.yml
    copilot-instructions.md        (Instruction-Datei für Assistenten)
  backend/
    package.json, tsconfig.json, eslint.config.js, .prettierrc
    src/
      server.ts            Express-App + statisches Frontend
      db.ts                pg-Pool
      routes/meals.ts      Mahlzeiten-API (CRUD + Statistik)
      routes/plans.ts      Wochenplan-API
    migrations/            001_init.js, 002_seed.js  (JS, da von node-pg-migrate benötigt)
    test/                  API-/Unit-Tests (node:test + tsx)
  frontend/
    package.json, vite.config.ts, tsconfig.json, eslint.config.js, .prettierrc
    src/
      (siehe Abschnitt 5 inkl. Logo + Favicon)
    test/                Vitest-Tests (Komponenten, Statistik-, Wochenlogik)
```

## 10. Implementierungsreihenfolge

1. Projekt-Scaffolding (Root, Backend, Frontend), Compose-Datei, Dockerfile; dabei für jede Dependency die aktuellste stabile Version ermitteln (`npm view <pkg> version` / Vite-Templates per `npm create vite@latest`) und festhalten. Inkl. **Tailwind-Setup** (Tailwind installieren, `tailwind.config` + `index.css`-Direktiven anlegen, Content-Pfade auf `src/**/*.{ts,tsx}`)
2. Pre-commit einrichten: Husky-Hook installieren (`npm run prepare`), `lint-staged` + ESLint + Prettier konfigurieren
3. Logo erstellen (SVG) + als Favicon (index.html, manifest, Apple-Icon) und in der AppBar einbinden
4. DB-Migrationen inkl. Seed-Migration `002_seed.js` (erzeugt ca. 5 Beispiel-Mahlzeiten?)
5. Backend: TypeScript-API-Routen Meals/Plans/Stats
6. Backend-Tests: Logik (Stats, Duplikat-Erkennung, Planckollisionen), dann Frontend-Tests (Komponenten, Wochenlogik)
7. Frontend: Wochenansicht + MealPicker + Navigation
8. Frontend: Statistik-Seite (Umbenennen/Löschen)
9. Settings (Ansicht Cards/Grid + Slots) im Browser-Storage
10. Mobile-Feinschliff, Fehlerbehandlung, Ladezustände
11. Docker-Build verifizieren (`docker compose up --build`)
12. GitHub Actions: `ci-cd.yml` anlegen, GitVersion.yml + cliff.toml befüllen
13. GitHub Actions: Initialer Lauf der Pipeline (Trigger über Push) testen
14. Initialer Pre-commit-Lauf (Trigger beim ersten Commit)
15. Manueller End-to-End-Test + README schreiben
16. `.github/copilot-instructions.md` erstellen (siehe Abschnitt 11)

## 11. Instruction-Datei (Assistent-Kontext)

Die Datei **`.github/copilot-instructions.md`** wird nach dem Vorbild von CamCare (`.github/copilot-instructions.md`) erstellt und enthält die wichtigsten Konventionen, damit Assistenten/Entwickler konsistent mitarbeiten können:

- Projektüberblick (Stack, Struktur, Architektur)
- Naming-/File-Org-Konventionen (Components-Ordner, api-Typen, Datei- und Tab-Namen)
- API-Konventionen (Routen, Validierungs-, Fehlerhandling)
- Datenbank-Konventionen (Migrationen über node-pg-migrate, Zeit UTC-Speicherung, Slot-Coding)
- Test-Konventionen (Struktur, Ausführen, Tools)
- Pre-commit/CI-Pipeline-Verhalten
- Logo-/Theme-Umgang (Tailwind für Styling, MUI-Theme für Farb-Primitives)
- Styling-Konventionen: hauptsächlich **Tailwind CSS** (Utility-Classes direkt in Komponenten); eigene CSS-Dateien/`sx`-Props nur ausnahmsweise
- Libraries/Dependencies: Nur aktuelle stabile Versionen verwenden; vor Integration die aktuellste Version in der Package-Registry prüfen (`npm view <pkg> version`)

## 12. Noch offene Punkte (bewusst offen für Review)

Keine offenen Punkte – alle Anforderungen sind geklärt und freigegeben.
