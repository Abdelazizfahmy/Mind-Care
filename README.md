<div align="center">

# MindCare

AI-powered research engine with deep web crawling, intelligent search, and generative UI, powered by local Firecrawl, SearXNG, and a repo-owned Supabase stack.

</div>

## Features

- AI-powered search with GenerativeUI and streaming responses
- Local Firecrawl for scrape, crawl, map, and extract workflows
- SearXNG for self-hosted metasearch
- Knowledge base and bookmarks stored in PostgreSQL
- Supabase auth and admin tooling for local multi-user flows
- Docker-first local runtime with Mind Care on `http://localhost:3100`

## Quick Start (Docker)

```bash
git clone <your-repo-url>
cd mind_care/mindcare
docker compose up -d --build
```

Open:

- Mind Care: `http://localhost:3100`
- Supabase Studio: `http://localhost:3000`

## Local Development

```bash
bun install
bun dev
```

Host-side development expects `.env.local` and uses the Docker-owned local services on:

- Supabase API: `http://localhost:8000`
- PostgreSQL: `localhost:5432`
- SearXNG: `http://localhost:8081`

## Key Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection | `postgresql://postgres:***@localhost:5432/postgres` |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-facing Supabase URL | `http://localhost:8000` |
| `SUPABASE_INTERNAL_URL` | In-container Supabase URL | `http://supabase-kong:8000` |
| `SEARXNG_API_URL` | SearXNG URL | `http://localhost:8081` |
| `FIRECRAWL_BASE_URL` | External Firecrawl URL | `http://localhost:3002` |
| `OLLAMA_BASE_URL` | External Ollama URL | `http://localhost:11434` |

## Tech Stack

- Next.js 16 + React 19
- Vercel AI SDK 5
- PostgreSQL + Drizzle ORM
- Redis
- Supabase Auth + Storage + Studio
- Firecrawl + SearXNG

## License

Apache License 2.0. See [LICENSE](LICENSE) for details.
