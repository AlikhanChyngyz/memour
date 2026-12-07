# memour

A memory management system for personal memories: pictures, videos, GIFs and other media.

memour works like a digital corkboard. You upload your media and add captions, text and other content to it.

## Status

Early development. memour runs locally for now; deployment is planned for later.

The project is being built in small steps, starting with a design system.

## Tech stack

- **Frontend:** Next.js
- **Backend API:** FastAPI (Python), chosen to leave room for media processing and ML features later
- **Database:** Postgres, for metadata (boards, items, captions)
- **Media storage:** object storage, not the database. Local filesystem or MinIO in development; S3-compatible storage when deployed

## Project layout

```
frontend/            Next.js app (TypeScript, App Router)
backend/             FastAPI app (Python 3.13, managed with uv)
  app/               API code
  alembic/           Database migrations
docker-compose.yml   Local Postgres
docs/                Design system and other docs
```

## Running locally

Requirements: Node.js, [uv](https://docs.astral.sh/uv/), and [OrbStack](https://orbstack.dev) (or any other Docker runtime).

1. **Database**
   ```sh
   docker compose up -d
   ```
2. **Backend** (http://localhost:8000, API docs at `/docs`)
   ```sh
   cd backend
   cp .env.example .env   # first time only
   uv sync
   uv run fastapi dev app/main.py
   ```
3. **Frontend** (http://localhost:3000)
   ```sh
   cd frontend
   cp .env.example .env.local   # first time only
   npm install
   npm run dev
   ```

The home page shows whether the API and database are reachable.

Migrations: `cd backend && uv run alembic revision --autogenerate -m "message"`, then `uv run alembic upgrade head`.

## Docs

- [Design system](docs/design-system.md) (draft)
