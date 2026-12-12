# Atlas Keepers - Plan v2 (supersedes docs/strategy.md sections 7-9)

Source of truth for rules: https://codegeist2026.devpost.com/rules (read 2026-12-12).

## Judging (5 criteria x 20%)
Technological Implementation, Design, Potential Impact, Innovation/Idea, Presentation.
Stage 1 is pass/fail: fits the theme (Teamwork Graph context) and uses the required APIs.

## Prizes we target
- Category: Software Teams (or Business Teams). Grand prizes: 1st/2nd/3rd, one per category.
- Bonus (6 winners x $1,500 each): Best Agents, Best MCP, Best Teamwork Graph, Best Marketplace
  (listing OR review-ticket link is enough). One grand + one bonus can be won by the same entry.

## Submission must-haves
- Public YouTube video < 5 min, shows the app working end to end.
- Installation link for judges (`forge install` sharing link) + setup instructions.
- Text description, category + bonus selection, how the project meets the tech requirement.
- Deadline Tue Dec 22 12:00 PM PT (= Dec 23 01:30 IST). Internal deadline: submit Dec 21.

## v2 changes
1. Teamwork Graph is the engine: staleness comes from context signals, not age alone
   (linked work finished after last edit, owner inactive, superseded by newer page).
2. "Rovo trust" meter per district: how safely an AI agent can answer from that content.
3. Works on a judge's near-empty site: first-run wizard + "generate sample content".
   No hardcoded demo path in production builds.
4. Marketplace listing submitted early (review ticket link).
5. Gamification is capped: map, relight animation, team Light meter, one season. No leaderboards.

## Day-2 gate
Verify whether a Forge app can read the Teamwork Graph API. If not: derive links from
Jira/Confluence REST, and claim the Teamwork Graph bonus via MCP-exposed tools only if eligible.

## Day 2 findings (Teamwork Graph from Forge)
- `api.asUser().requestTeamworkGraph(query, variables, operationName)`; NOT available asApp. Preview/EAP: test orgs only.
- Scopes are per object: `read:graph:page:confluence`, `read:graph:issue:jira`, `read:graph:user:atlassian` (added to manifest).
- Raw Cypher is refused for new apps: use curated or persisted queries (persisted key registration worked only
  from a logged-in browser session in a community report; propagation ~1 min, `QUERY_NOT_FOUND` meanwhile).
- Many failures return HTTP 200 (bad operation name `company_operation`, missing scope, rate limit) - `src/graph.js` handles this.
- Not yet verified on a live site: relationship identifiers (no direct page-links-issue relationship found).
- Implemented now without the graph: linked-work signal from issue keys in page bodies (`src/links.js`). Graph becomes an enrichment.
