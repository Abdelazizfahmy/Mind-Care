# Mind Care Troubleshooting

| Symptom | Likely Cause | Action |
| --- | --- | --- |
| Docker app cannot reach Supabase | Wrong internal URL | Use SUPABASE_INTERNAL_URL inside containers |
| No model appears | Missing provider key or Ollama not running | Check env keys and provider config |
| Search fails | SearXNG/Firecrawl unavailable | Check service URL and logs |
| Docs validation fails | Missing generated artifact | Run npm run docs:all and inspect docs/validation-report.json |
| Tests fail on PowerShell NODE_ENV syntax | Unix env assignment used | Use PowerShell env assignment then npx vitest run |
