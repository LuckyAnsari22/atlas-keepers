# Atlas Keepers

Codegeist 2026 entry: a co-operative, game-like map of the Confluence pages and Jira issues
that are going stale. Stale content is fog; the team relights beacons together. A Rovo agent
(Cartographer) explains *why* something is stale and drafts a refresh; a human approves.

Status: scaffold (Day 1). See [docs/strategy.md](docs/strategy.md) for the plan.

## Layout
- `manifest.yml` - Forge modules (global page, Rovo agent + action)
- `src/` - resolver, Rovo action, transparent staleness scoring (`npm test`)
- `static/atlas/` - Custom UI (Vite + canvas map)

## Develop
```
npm install && npm --prefix static/atlas install
npm run build:ui
forge register     # replaces the placeholder app id in manifest.yml
forge deploy && forge install
```
Preview the map without Forge: `npm --prefix static/atlas run dev` (uses demo data).
