# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Implement route components in `octofit-tracker/frontend/src/components` and use the shared `src/api/client.ts` fetch helper. Keep loading, empty, success, and API error states accessible and route-specific. 
- Logic tier decision: Keep Express routes thin and place validation and capability behavior in explicit functions in `octofit-tracker/backend/src/services/octofitService.ts`.
- Data tier decision: Define required fields and relationships with Mongoose schemas, and use the shared database configuration for connections. Seed stable demo records with upserts without clearing existing application data.
- Activity tracking approach: Validate object IDs and existing references before creating an activity, store the submitted user, team, type, and minutes, and compute `points` from minutes. Reject missing or malformed input with a 4xx response.
- Team management approach: Require a non-empty name and mascot, default members to an empty array, preserve submitted members, and return a 400 for invalid input.
- Leaderboard approach: Aggregate `Activity.points` by team, sort totals descending, and assign a 1-based rank to each team entry.
- Workout suggestions approach: Find the user by normalized email, derive the matching focus from recent activity types or the user's fitness goal, return a matching workout with a relevant reason, and return a 404 for unknown users.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Passed: 5 tests. It verifies required Mongoose fields, team member defaults, and idempotent seed behavior.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Passed: 4 tests. It verifies activity and team contracts, leaderboard ordering, and personalized workout suggestions.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Passed: 15 tests. It verifies route data rendering plus accessible loading, empty, and error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Passed. A failure means a TypeScript type or configuration error prevents backend compilation.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Passed. A failure means a TypeScript or Vite bundle issue prevents production frontend output.
