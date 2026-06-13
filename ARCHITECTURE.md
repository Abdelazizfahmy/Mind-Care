# Mind Care Architecture

## Architecture Classification

Mind Care is a hybrid layered full-stack monolith with Docker-composed local services. Next.js owns browser pages and backend API routes. Supporting services are PostgreSQL/Supabase, Redis, SearXNG, and external Firecrawl/Ollama/model providers.

## Layers

| Layer | Primary Paths | Responsibility |
| --- | --- | --- |
| Presentation | app/, components/ | Pages, layouts, chat UI, dashboards, forms |
| API | app/api/**/route.ts | Route handlers and server-side orchestration |
| Domain/Tools | lib/ | AI agents, tools, config, actions, analytics, scoring |
| Persistence | drizzle/, supabase/ | Schema, migrations, storage, local Supabase services |
| Infrastructure | Dockerfile, docker-compose.yaml, .github/workflows | Local runtime, build, CI, release |

## System Architecture Diagrams

Here is the System Architecture Overview diagram:

![System Architecture Overview](docs/diagrams/png/system-architecture.png)

For detailed component responsibility, see the Component Diagram:

![Component Diagram](docs/diagrams/png/component.png)

And for system data flow:

![Data Flow Diagram](docs/diagrams/png/data-flow.png)
