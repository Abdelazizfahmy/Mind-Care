# Contributing to Mind Care

Thank you for contributing to Mind Care. Keep changes focused, documented, and verified.

## Code of Conduct

By participating in this project, you are expected to uphold [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Development Setup

```bash
npm install
npm run dev
```

## Required Checks

Run these before submitting changes:

```bash
npm run lint
npm run typecheck
npx vitest run
npm run build
npm run docs:validate
```

## Documentation

When changing routes, schema, Docker services, or user-facing workflows, regenerate docs with:

```bash
npm run docs:all
```

## Commit Convention

Use conventional commits such as `feat:`, `fix:`, `docs:`, `chore:`, and `refactor:`.

## License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
