# The Leaky Cauldron

**Play it:** https://arun-batman.github.io/leaky-cauldron/

A retro pixel-art time-management game: run a wizard pub, serve guests before their
patience runs out, and keep your reputation above zero.

- `frontend/` React 19 + TypeScript + Vite. Canvas renderer, pure rules engine, Vitest tests.
- `backend/` Spring Boot 4.2 on Java 21 (Maven). High-score API with H2 (swap to Postgres by config).

## Run it

Needs Node 20+ and Java 21+ with Maven.

```bash
# Terminal 1: score server on http://localhost:8080
cd backend
mvn spring-boot:run

# Terminal 2: game on http://localhost:5173
cd frontend
npm install
npm run dev
```

The game works without the server; only saving high scores needs it.

## Check it

```bash
cd frontend && npm test && npm run lint && npm run build
cd backend && mvn test
```

## Play it online (GitHub Pages)

Every push to `main` runs `.github/workflows/pages.yml`: back end and front end tests, lint, a
Pages build, then deploy. Pages only serves static files, so the hosted game keeps high scores
on each player's device (localStorage).

To use a hosted Spring Boot server for a shared leaderboard instead, set two repository
variables (Settings > Secrets and variables > Actions > Variables):

- `SCORE_MODE` = `auto` (server first, device if unreachable) or `remote`
- `API_BASE` = the server URL, for example `https://leaky-cauldron-api.example.com`

and add the Pages origin to `app.cors.allowed-origins` on the server.

## Change the content

- Guests: `frontend/src/game/data/characters.ts`
- Menu and cook times: `frontend/src/game/data/menu.ts`
- Things guests say when clicked: `frontend/src/game/data/lore.ts`
- Balance numbers: `TUNING` in `frontend/src/game/engine.ts`

Character and place names come from a trademarked franchise. That is fine for a personal
project; replace them with original names before publishing.

Design docs (requirements, architecture, high-level and low-level design) are kept in the
project's "Leaky Cauldron game docs".
