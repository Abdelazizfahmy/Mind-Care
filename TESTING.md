# Mind Care Testing Documentation

## Test Assets

| Type | Count/Files |
| --- | --- |
| Detected test files | 27 |
| Vitest config | vitest.config.mts |
| Playwright config | playwright.config.ts |
| CI test workflow | .github/workflows/ci.yml, .github/workflows/docker-build.yml, .github/workflows/release.yml |

## Commands

```bash
npm run lint
npm run typecheck
npx vitest run
npm run build
npm run docs:validate
```

## CI/CD Pipeline

Here is the CI/CD Pipeline Diagram:

![CI/CD Pipeline Diagram](docs/diagrams/png/ci-cd.png)
