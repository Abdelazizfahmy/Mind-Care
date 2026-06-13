# Mind Care

Mind Care is an AI-assisted mental-care, personal wellness, and research platform built with Next.js, React, Supabase, PostgreSQL, Drizzle ORM, Redis, SearXNG, Firecrawl, and configurable AI providers.

## Features

- AI chat with streamed responses and tool-assisted research.
- Mood, stress, sleep, goals, journal, medication, nutrition, report, and assessment workflows.
- Local Docker runtime with Supabase, PostgreSQL, Redis, SearXNG, and app services.
- Academic thesis and enterprise documentation package generated from repository source.

## Quick Start

```bash
npm install
npm run dev
```

Docker local runtime:

```bash
docker compose up -d --build
```

Open Docker app at `http://localhost:3100` and Supabase Studio at `http://localhost:3000`.

## Documentation Package

Generated academic and enterprise documentation lives in `docs/`. Main artifacts:

- Thesis Markdown: `docs/md/thesis.md`
- Thesis PDF: `docs/pdf/thesis.pdf`
- Static site: `docs/html/index.html`
- Diagrams: `docs/diagrams/`
- Image prompts: `docs/image_prompts/`

Regenerate package:

```bash
npm run docs:all
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
