# api-watchdog

Scans a project's `package.json` dependencies and flags ones with a **major
version jump** available on npm — the versions most likely to contain
breaking changes.

## Why

Tools like Dependabot tell you a new version exists. They don't tell you
whether it's *likely to break your code*. A major version bump (semver:
`X.y.z` → `(X+1).y.z`) is the standard signal for breaking changes —
this tool surfaces exactly those, so you know what to actually review
before upgrading.

## Usage

```bash
npm install
npm run build
node dist/index.js /path/to/your/project
```

Or during development:

```bash
npm run dev -- /path/to/your/project
```

## Roadmap (next steps)

- [ ] Pull actual changelog/release notes text per flagged package
- [ ] Use Claude API to summarize *what* changed and whether it likely
      affects the specific functions/imports your code uses
- [ ] Support PyPI / `requirements.txt` for Python projects
- [ ] Ship as a GitHub Action that comments on PRs
- [ ] Cache registry lookups to avoid rate limits on large projects

## Project structure

```
src/
  types.ts      - shared TypeScript interfaces
  scanner.ts     - reads package.json, extracts dependency list
  registry.ts    - looks up latest versions from the npm registry
  index.ts       - CLI entry point (uses commander + chalk)
```
