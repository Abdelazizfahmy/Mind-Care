# Local Docker Gemini + Ollama Setup

## Current Shape

- Mind Care runs in this repo on `http://localhost:3100`
- Supabase is owned by this repo and exposed through Kong on `http://localhost:8000`
- Supabase Studio is exposed on `http://localhost:3000`
- SearXNG is exposed on `http://localhost:8081`
- Ollama remains external and is reached from Docker through `http://host.docker.internal:11434`
- Firecrawl remains external and is reached from Docker through `http://host.docker.internal:3002`

## Environment Split

- `.env.docker` drives Docker Compose and the in-container runtime
- `.env.local` drives host-side `bun dev`
- `SUPABASE_INTERNAL_URL` is for server-side container traffic only
- `NEXT_PUBLIC_SUPABASE_URL` stays browser-facing on `http://localhost:8000`

## Verification Targets

- `docker compose config`
- `bun lint`
- `bun typecheck`
- `bun run test`
- `bun run build`
- `docker compose up -d --build`

## Notes

- Do not point in-container Ollama or Firecrawl calls at `localhost`; use `host.docker.internal`.
- Docker auth flows depend on the public/internal Supabase URL split.
