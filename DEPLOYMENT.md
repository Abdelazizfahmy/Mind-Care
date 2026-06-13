# Mind Care Deployment Guide

## Local Development

```bash
npm install
npm run dev
```

## Docker Runtime

```bash
docker compose up -d --build
```

Detected Docker services:

| Service | Purpose |
| --- | --- |
| mindcare | Next.js application container |
| mindcare-redis | Redis cache |
| mailpit | Local email capture |
| supabase-db | PostgreSQL database |
| supabase-analytics | Docker Compose service discovered from docker-compose.yaml |
| supabase-kong | Docker Compose service discovered from docker-compose.yaml |
| supabase-auth | Supabase authentication service |
| supabase-rest | PostgREST API |
| supabase-imgproxy | Docker Compose service discovered from docker-compose.yaml |
| supabase-storage | Supabase storage API |
| supabase-meta | Docker Compose service discovered from docker-compose.yaml |
| supabase-edge-functions | Docker Compose service discovered from docker-compose.yaml |
| supabase-studio | Local Supabase admin UI |
| searxng | Self-hosted metasearch service |

Here is the Deployment Architecture Diagram:

![Deployment Architecture Diagram](docs/diagrams/png/deployment.png)

## Production Notes

Add TLS termination, non-root containers, secret separation, backups, resource limits, and external monitoring before production use.
