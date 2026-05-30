# Docker Guide

## Stack Shape

This repo now owns the full local MindCare runtime:

- `mindcare-webapp` on `http://localhost:3100`
- Supabase API via Kong on `http://localhost:8000`
- Supabase Studio on `http://localhost:3000`
- Supabase PostgreSQL on `localhost:5432`
- SearXNG on `http://localhost:8081`

Ollama and Firecrawl stay external and are reached from the Mind Care container through `host.docker.internal`.

## Environment Split

- `.env.docker`: Docker Compose and in-container runtime source of truth
- `.env.local`: host-side `bun dev` and host-side scripts

Server-side code uses:

- `SUPABASE_INTERNAL_URL=http://supabase-kong:8000`

Browser-side code uses:

- `NEXT_PUBLIC_SUPABASE_URL=http://localhost:8000`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY=...`

## Quick Start

```bash
docker compose up -d --build
```

Open:

- Mind Care: `http://localhost:3100`
- Supabase Studio: `http://localhost:3000`

## What Starts

- Mind Care app
- Redis for Mind Care caching
- Supabase DB, Kong, Auth, REST, Storage, Studio, Meta, Edge Functions, Analytics
- SearXNG

## Notes

- Auth redirects are configured for `http://localhost:3100`.
- The Mind Care container does not use `localhost` for Supabase, Ollama, or Firecrawl server-side calls.
- The browser still talks to Supabase at `http://localhost:8000`.
- `supabase-pooler` is intentionally excluded in this stack.

## Useful Commands

```bash
docker compose config
docker compose up -d --build
docker compose logs -f mindcare-webapp
docker compose ps
docker compose down
```

## Reset

```bash
docker compose down
```

To fully reset the repo-owned Supabase data, remove `supabase/volumes/db/data` after the stack is stopped.
