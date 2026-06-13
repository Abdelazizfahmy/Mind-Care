# Mind Care Developer Guide

## Repo Map

| Path | Purpose |
| --- | --- |
| app/ | Next.js pages, layouts, and API routes |
| components/ | Reusable React UI components |
| lib/ | AI tools, config, actions, analytics, utilities |
| drizzle/ | Database schema and migrations |
| supabase/ | Local Supabase config and volumes |
| docs/ | Generated documentation package |

## Architecture State & Navigation Flow

Below is the diagram showing the application navigation map:

![Navigation Diagram](docs/diagrams/png/navigation.png)

The following diagram shows the state flow mapping within the application lifecycle:

![State Diagram](docs/diagrams/png/state.png)

## Docs Commands

```bash
npm run docs:inventory
npm run docs:generate
npm run docs:render
npm run docs:validate
npm run docs:all
```
