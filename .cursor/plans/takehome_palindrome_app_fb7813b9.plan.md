---
name: Takehome Palindrome App
overview: Build a blank-slate interview take-home app with a Lit frontend, Node API, Dockerized Postgres persistence, OpenAPI contract, and README instructions. Seed the selected candidate bugs around stale list refresh and inconsistent palindrome normalization.
todos:
  - id: scaffold-workspaces
    content: Create the root npm workspace, Docker Compose Postgres config, env example, and OpenAPI contract.
    status: completed
  - id: build-backend
    content: Implement the Express TypeScript API with Postgres persistence, pagination, validation, and tests.
    status: completed
  - id: build-frontend
    content: Implement the Lit/Vite single-page UI with live palindrome feedback, save action, and paginated list.
    status: completed
  - id: seed-bugs
    content: Introduce the selected stale refresh and normalization mismatch bugs in a controlled, reviewable way.
    status: completed
  - id: write-readme
    content: Document architecture, setup, API usage, and candidate instructions for finding and fixing the issue.
    status: completed
  - id: verify
    content: Install dependencies and run build/tests/manual smoke checks where practical.
    status: completed
isProject: false
---

# Palindrome Take-Home App Plan

## Architecture

Create a small npm workspace monorepo with a Lit/Vite frontend, an Express/TypeScript backend, Docker Compose Postgres, and a root README for candidate setup and exercise instructions.

```mermaid
flowchart LR
  Candidate[Candidate Browser] --> Frontend[Lit Frontend]
  Frontend -->|"GET /palindromes"| Backend[Node Express API]
  Frontend -->|"POST /palindromes"| Backend
  Backend --> Postgres[(Postgres Docker DB)]
  OpenAPI[openapi.yaml] -. documents .-> Backend
```



## Files To Add

- `[package.json](package.json)`: root npm workspace scripts for install, dev, build, test, and DB setup.
- `[docker-compose.yml](docker-compose.yml)`: Postgres service with a named volume and local port mapping.
- `[.env.example](.env.example)`: backend database and port defaults.
- `[openapi.yaml](openapi.yaml)`: OpenAPI 3 contract for `GET /palindromes` and `POST /palindromes`.
- `[README.md](README.md)`: architecture overview, setup steps, API docs, and candidate task instructions.
- `[apps/backend](apps/backend)`: Express API, Postgres client, schema initialization, pagination, duplicate rejection, and tests.
- `[apps/frontend](apps/frontend)`: Lit one-page UI with live palindrome feedback, save button, and paginated saved-palindromes list.

## Implementation Shape

Backend:

- Use `express`, `pg`, `cors`, TypeScript, and `tsx` for local dev.
- Add `GET /palindromes?page=&pageSize=` returning `{ items, page, pageSize, total }`.
- Add `POST /palindromes` accepting `{ word }`, rejecting non-palindromes and duplicates, then returning the created record.
- Initialize a simple `palindromes` table on startup for this take-home so candidates can run it without migrations tooling.

Frontend:

- Use Lit with Vite and TypeScript.
- Render a character-box input, live feedback, save button, API error/success state, and a paginated list.
- The character-box input should capture keyboard text while displaying each character in its own box, adding boxes as the user types.
- Disable save when the current input is not considered a palindrome by the frontend.
- Call the API directly through a configurable `VITE_API_URL`.

Seeded candidate bugs:

- Stale list refresh bug: after a successful save, the UI will not correctly refresh/reset the paginated list, so the saved palindrome may not appear as expected.
- Normalization disagreement bug: frontend palindrome feedback and backend validation will normalize input differently for spaces, case, or punctuation, creating a real full-stack inconsistency for candidates to diagnose.

## Bug Brainstorm

Selected for implementation:

- Stale list refresh after save.
- Frontend/backend normalization mismatch.

Other good alternatives to mention in internal notes or future variants:

- Duplicate checks are case-sensitive, allowing `Racecar` and `racecar`.
- Pagination offset uses `page * pageSize` instead of `(page - 1) * pageSize`.
- Duplicate prevention relies on check-then-insert instead of a database unique constraint.
- The API reports `201 Created` before the insert is committed.
- The frontend saves the raw input including leading/trailing whitespace, making displayed values inconsistent.

## Verification

After implementation, run:

- `npm install`
- `npm run build`
- Backend tests for duplicate and pagination behavior.
- Manual smoke test with `docker compose up -d`, backend dev server, and frontend dev server.

The README will intentionally guide candidates to find and fix the behavior without explicitly revealing the seeded root causes.
