# Codespaces Setup

Open the repository in GitHub Codespaces and wait for the container setup to finish.

The devcontainer will:

- install npm dependencies
- copy `.env.example` to `apps/backend/.env`
- start Postgres with the existing Docker Compose file
- forward ports `3000`, `3001`, and `55432`

Run the app:

```sh
npm run dev
```

Run verification:

```sh
npm test
npm run build
```

Useful URLs:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:3001`
