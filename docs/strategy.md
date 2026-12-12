# Codegeist 2026 — Strategy & Build Plan (written 2026-12-12)

**Assumptions (your brackets were blank):** solo builder, JS/TS + React, ~10 days (deadline Tue Dec 22, 12:00 PM PT; build must finish Dec 21). Tell me your real stack/team and I'll adjust.

**Read this first — gaps in my research:** the Devpost rules/gallery pages returned HTTP 403 to my fetcher, so judging weights, video length, repo/judge-access and Marketplace requirements are **NOT verified**. Section 9's checklist marks every such item. Reddit/HN/Forge-forum mining was thin (search returned mostly Atlassian Community + vendor blogs). Confidence tags: **[H]** verified in an official page I read, **[M]** from secondary source or inference, **[L]** guess.

---

## Executive summary
Past Codegeist winners are **utility apps with real workflow value** (secure notes, HR onboarding, incident reporting, Rovo-powered runbooks/budgets), not games. Marketplace gamification is saturated with **points + badges + leaderboards** (Jiraffe, Synergy, Raidboss.io, Trophies, Collaboration Champion) plus one pet app (Feed the Troll). So a pure game loses on "real problem", and another leaderboard loses on novelty.

**Recommendation: _Atlas Keepers_** — your Confluence + Jira content rendered as a living world map where **staleness is visible terrain decay** (docs and tickets dim into fog). The team *co-operatively* relights "beacons": a Rovo agent shows what changed (linked issues closed, newer pages contradicting), drafts the refresh, a human approves in one click, and the map lights up live for everyone. It attacks the two most-repeated complaints (stale tickets/backlog graveyards and outdated docs), has no individual leaderboard (research says those backfire), and stacks Best Agents + Best MCP, with Teamwork Graph as a stretch. Biggest risks: Rovo MCP/Skill are **Preview**, and canvas rendering in Custom UI is unverified — fallbacks are in §8.

---

## 1. Platform capabilities (official docs, fetched 2026-12-12)

| Area | What's possible | Limit / status | Conf. |
|---|---|---|---|
| Custom UI | Runs in an iframe; "no restrictions" on HTML/CSS/JS/images | Sandbox fixed: allow-scripts, allow-same-origin, allow-forms, allow-modals, allow-pointer-lock, allow-downloads; policies: fullscreen, clipboard-write, camera, mic, display-capture. **Canvas/WebGL/CSP not stated on pages I read** — test on Day 1 | H / canvas L |
| UI Kit | React `@forge/react`, no DOM access, no arbitrary HTML, images only | Unsuitable for a game map. UI Kit worker runtime is EAP, canary-only | H |
| Forge Realtime | Pub/sub in UI Kit + Custom UI, backend `@forge/realtime` | "Now available in Jira and Confluence" (Jun 2026). **50 ops/sec per installation** (subscribe+publish+token), 1 MB/publish | H |
| Rovo agent `rovo:agent` | key, name (≤30), prompt, conversationStarters, actions, skills | Agents run from automation can't call CREATE/UPDATE/DELETE/TRIGGER actions | H |
| Rovo action `action` | Typed inputs (string/int/number/bool), actionVerb GET/CREATE/UPDATE/DELETE/TRIGGER | 55 s runtime; 5 MB data | H |
| Rovo skill `rovo:skill` | SKILL.md-based skills | **Preview**; no scripts, no skill-to-skill deps; SKILL.md ≤500 lines | H |
| Rovo MCP `rovo:mcp` | Expose ≤50 actions as MCP tools; external clients at `mcp.atlassian.com/forge/<appId>` (OAuth 2.1) | **Preview**; external exposure off by default, **site admin must enable**; one module/app; from **Jan 5 2027** requires `app.rovo` metadata (add it now) | H |
| Teamwork Graph connector `graph:connector` | Ingest external objects (e.g. `atlassian:document`) into the graph; Atlassian stores data | Page shows no status label (Team '26 coverage says GA — [M]); prohibited data: email, calendar, HR, regulated finance/health | M |
| Teamwork Graph read | Teamwork Graph tools in Rovo MCP Server (open beta, permission-respecting); CLI beta | Read-side from a Forge app is **not verified by me** | M/L |
| Storage | KVS: value ≤240 KiB, 4,000 reads+4,000 writes/min/install (10 KB units); Custom Entities 20/app; SQL: 1 GiB prod, 200 tables, no FKs | | H |
| Compute | Functions 25 s (UI), 55 s (action/webtrigger), **900 s** (async/scheduled); 1 GB mem | 1,200 invocations/min/user | H |
| Triggers | Scheduled + product events (standard Forge) | exact event keys: check docs | M |
| Pricing | Quotas retired; consumption pricing from Jan 1, 2026 | | H |

**Blockers for game UX:** no WebSocket from backend (use Realtime); 25 s UI function timeout (keep UI calls fast, precompute in scheduled jobs); iframe-only rendering (no page-level takeover); 1 MB realtime payload.

## 2. Competitive landscape

**Codegeist 2025 winners [H, Atlassian blog]:** Software — Secure Notes for Jira, Sherlock Sync, AI Backlog for Jira; Business — Frank (HR/onboarding via Rovo), Sidekick4All, File Field Cloud; Specialized — FleetOps, YardMaster, Compliant Workflows. Best Rovo Apps: AI Backlog, FleetOps, Frank, Sidekick4All, Smart Data Generator, YardMaster. Best Runs-on-Atlassian: Graph Goose, Asset QR Manager, Immutable Ledger, 3D visualizer, PitStop, File Field Cloud.
**2024 [H]:** Images for Confluence, File Approvals, Compass Whiteboard (visual!), Runbook Rabbit, Campaign Analyser, Budgety, Team Stress Analytics.

**Pattern (inference [M]):** winners solve a concrete workflow problem in a vertical, use Rovo agents, and often emphasise data residency. Visual apps (Compass Whiteboard, Flowsense) placed. **No game won; none placed top-3.** The blog gives no judging rationale.

**Marketplace gamification [M, listings]:** Collaboration Champion, Jiraffe, Synergy, Raidboss.io, IncentiWise, Trophies, Tag-A-Go, Spinify (dead), Feed The Troll (XP grows a pixel troll, shared village, no ranking).
**Saturated — avoid:** points/badges/leaderboards; "XP for closing tickets"; kudos/recognition; single pet that grows with output; AI backlog grouping; Rovo "ask my docs" chat.

## 3. Pain points (ranked)
Evidence is anecdotal (Atlassian Community, G2, blog roundups); **no frequency counts exist** — ranking is my judgment [L-M].

| # | Pain | Evidence | Intensity | Game-fit |
|---|---|---|---|---|
| 1 | Backlog graveyard / stale tickets | Community, Atomic Object, G2, Latenode | High | High (clean-up is a chore → quest) |
| 2 | Outdated/unmaintained Confluence | Community admin thread (AI + unmaintained spaces "a nightmare") | High, rising with AI | High |
| 3 | Info split between Jira & Confluence | ONES roundup of Reddit | Med | Med (a map can bridge) |
| 4 | Onboarding / knowledge silos | Frank winning 2025 | Med | High |
| 5 | Slowness/search | Latenode | High | Low |
| 6 | Bad estimates, incident fatigue | common knowledge, not sourced here | Med | Med |

Note: rising AI makes #2 sharper — Rovo answers are only as good as stale pages. That's a timely hook.

## 4. Game design science
- **Overjustification / SDT:** points and rankings can erode intrinsic motivation; autonomy (opt-in) removes most negatives [M, secondary article].
- **Leaderboards:** associated with envy; weaker harm when metrics are seen as fair/relevant [M, 2026 journalist study].
- **Scale of evidence:** ~800 gamification papers, ~300 empirical; leaderboards have support mainly in learning contexts [M, Wharton].
- **Enjoyment + recognition → intrinsic motivation** (review of 18 studies) [M].
- Frameworks (Octalysis, Hooked) I did not source this session — treat as background knowledge [L].

**Principles applied:** (1) opt-in; (2) team-vs-world, never person-vs-person; (3) reward *outcomes that matter* (verified page, closed-with-reason) not clicks; (4) feedback must be instant and visual; (5) metrics must be defensible (fair staleness score, shown transparently); (6) no punishment of individuals for decay.

## 5. Cross-domain mechanics → work data
| Source | Mechanic | Work mapping |
|---|---|---|
| Fog of war (strategy) | Unexplored = hidden | Unverified docs are fogged |
| Tamagotchi | Neglect → decay | Page health decays w/ age + contradicting activity |
| Tower defense | Waves of creeps | Aging tickets approaching SLA/stale thresholds |
| City builder | Districts grow | Spaces = districts; health = prosperity |
| Detective games | Clues → deduction | Postmortem → "cold case" onboarding |
| Escape room | Co-op puzzles | Replay incident with real runbooks |
| Co-op boss | Shared HP bar | Team "entropy" meter |
| Duolingo streak | Daily habit | Team streak (not personal) — gentle |
| Roguelike | Run + upgrades | Sprint "run" |
| Idle game | Passive income | Weak fit |

## 6. Ten ideas
| # | Idea | Pitch | Category | Bonus | 30-sec wow | Why unbuilt | Risk |
|---|---|---|---|---|---|---|---|
| A | **Atlas Keepers** | Confluence/Jira as a map; staleness = fog; relight beacons with agent-drafted refreshes | Software teams (or Business) | Agents, MCP, (TG stretch) | Map dims; click a beacon, agent shows "3 linked issues closed since last edit", approve, region floods with light live | Gamification apps read activity counts, not content freshness; needs content + links | Staleness accuracy; canvas |
| B | Cold Case Files | JSM postmortems become detective mysteries for onboarding | Software/Spec. | Agents, MCP | Agent opens a case from a real (anonymised) incident | Needs LLM-generated puzzles | Quality of generated cases |
| C | Oracle League | Predict cycle time/estimate; calibration scored (Brier) vs real outcomes | Software | Agents | You bet on 3 tickets; instantly shows historical reference class | Planning poker has no calibration | Needs history; slow feedback |
| D | Backlog Tower Defense | Stale tickets as creeps | Software | Agents | Wave appears | Fun but shallow | Gimmick; novelty low |
| E | Fire Drill | Co-op escape room from past incidents | Spec. | Agents, MCP | Team enters a replayed outage | Heavy content design | 10-day infeasible |
| F | Onboarding Quest | Personal dungeon from the graph | Business | Agents, TG | New hire's first quest auto-built | Overlaps Frank | Moderate overlap |
| G | Retro Boss Raid | Retro themes → boss | Business | Agents | Boss HP bar | Low problem value | Gimmick |
| H | Sprint Packer | Capacity roguelike | Software | — | Cards | Weak data tie | Gimmick |
| I | Bus-Factor Bounty | Silo map; quests to pair/document | Business | Agents, TG | Glowing single-point-of-failure nodes | Needs reliable authorship signal | Privacy/optics (HR-sensitive) |
| J | Release Idle | Idle clicker from shipped issues | Software | — | Numbers go up | Gimmick | Low value |

## 7. Scoring (1–10, my judgment, higher = better; Feas. = feasibility in 10 days)
| # | Novelty | Problem | Fun | Feas. | Demo | Bonus | Atlassian-fit | **Total /70** |
|---|---|---|---|---|---|---|---|---|
| **A** | 8 | 9 | 8 | 7 | 9 | 9 | 9 | **59** |
| B | 8 | 7 | 9 | 6 | 9 | 7 | 8 | 54 |
| E | 8 | 7 | 9 | 4 | 9 | 7 | 8 | 52 |
| C | 7 | 8 | 7 | 8 | 7 | 6 | 8 | 51 |
| F | 6 | 8 | 7 | 7 | 7 | 8 | 8 | 51 |
| I | 7 | 8 | 6 | 6 | 6 | 8 | 8 | 49 |
| D | 4 | 7 | 8 | 7 | 8 | 5 | 7 | 46 |
| G | 5 | 6 | 7 | 8 | 7 | 4 | 6 | 43 |
| H | 6 | 6 | 7 | 6 | 7 | 4 | 7 | 43 |
| J | 4 | 3 | 6 | 8 | 6 | 3 | 5 | 35 |

**Top 3:** A (Atlas Keepers), B (Cold Case Files), E (Fire Drill). **Pick: A.** Reason: highest problem value (pains #1–2), lowest content-design burden (the content *is* the customer's own data), best demo visuals, and the AI-hallucination-from-stale-docs angle is timely. B is the backup if the map proves too hard to render.
**Bonus honesty:** Marketplace-published bonus is unrealistic in 10 days unless listing review is fast [L] — treat as stretch, not plan. "Runs on Atlassian" was a 2025 bonus; the 2026 announcement I could read lists four bonuses only. A third-party listing claims 24 bonus prizes — conflicts with that; verify on Devpost.

## 8. Build plan — Atlas Keepers

**Core loop (must feel amazing):** *See fading beacon → click → agent explains why it's stale (evidence) → approve a drafted refresh → beacon relights with animation + live broadcast + team Light meter ticks up.* Under 20 seconds per relight.

**MVP scope:** one global page with a map of one Confluence space + its linked Jira project; staleness score; relight flow for pages (verify / apply drafted edit) and for tickets (close-with-reason / re-prioritise / "still alive" bump); team Light meter; live presence; Rovo agent; MCP tools.

**Staleness score (transparent, shown in UI):** days since edit; linked-issue activity *after* last edit; broken/redirected links; superseding page with similar title; unanswered comments. Weighted 0–100.

**Manifest modules:** `jira:globalPage` (Custom UI, resource dir) · `rovo:agent` "Cartographer" · `action` ×4 (`getDecayReport`, `explainBeacon`, `proposeRefresh`, `applyRefresh` [UPDATE, human-confirmed]) · `rovo:mcp` exposing those actions + `app.rovo` metadata · `scheduledTrigger` (nightly scan, async function up to 900 s) · product event triggers for page/issue updated (live relight) · optional `rovo:skill` (Preview) · optional `graph:connector` (stretch). Scopes (verify exact names): read/write Confluence content, read/write Jira work, `storage:app`.

**Data model (KVS/Custom Entities):** `beacon{id,type,spaceKey,score,signals,state(lit|dim|dark),lastVerifiedBy,lastVerifiedAt}` · `district{key,avgScore,history[]}` · `team{light,streak,season,events[]}` · `proposal{beaconId,diff,createdBy,status}`. Keep values <240 KiB; paginate scans; stay under 4,000 writes/min.

**Day plan (Dec 12 = D1):**
| Day | Goal |
|---|---|
| D1 Dec 12 | `forge create`, deploy hello-world global page; **test canvas/WebGL + CSP in iframe**; confirm Rovo agent responds on dev site |
| D2 | Scan job: pull pages + links + issues; compute scores into KVS |
| D3 | Map renderer v1 (canvas, fallback SVG/CSS grid): districts, beacons, fog |
| D4 | Beacon detail panel + evidence signals |
| D5 | Agent + actions: explain, propose refresh (draft only) |
| D6 | Apply flow (confirm → write to Confluence/Jira) + relight animation |
| D7 | Realtime presence/relight broadcast; Light meter; team streak |
| D8 | `rovo:mcp` + `app.rovo`; test with an MCP client; polish visuals/sound |
| D9 | Seed realistic demo data on a clean site; record video; fix bugs |
| D10 Dec 21 | Submission text, README, final video, **submit by night**; Dec 22 AM = buffer only |

**Cut:** Teamwork Graph connector, Marketplace listing, onboarding mode, per-user stats, seasons, sounds (only if time).

**Risks / fallbacks:**
1. Canvas blocked or janky → SVG + CSS animations (certainly works in an iframe).
2. Rovo MCP external access needs admin enable & Preview → demo it inside Rovo Studio agent; show MCP client only if working.
3. Staleness false positives → show evidence, "not stale" dismissal feeds back.
4. Writes into real docs → proposals only, diff + confirm; never autonomous.
5. Scan scale → cap per run, incremental via events.
6. Realtime 50 ops/s → batch events.
7. Teamwork Graph read from Forge unverified → derive graph from REST links/mentions; call it out honestly.

## 9. Winning submission

**3-minute video:**
- 0:00–0:10 Hook: Rovo answers a question confidently from a 2-year-old page, wrong. "Your AI is only as good as your stalest doc." Cut to a dim map.
- 0:10–0:40 Atlas Keepers map: fog, districts; explain score transparency.
- 0:40–1:30 Core loop live: click beacon → evidence → agent draft → approve → relight; teammate's cursor relights another (realtime).
- 1:30–2:10 Tickets: backlog graveyard district; close-with-reason in 3 clicks.
- 2:10–2:35 Agent + MCP: ask in Rovo "what's fading in Payments?"; show MCP tool call.
- 2:35–3:00 Principles: co-op, opt-in, no leaderboards; data stays in Atlassian; impact metric (docs verified, stale tickets resolved).

**Devpost outline:** Inspiration/problem (stale content poisons AI) · What it does · How built (modules) · Why game design (research) · Challenges · What's next · Built with.
**README outline:** overview, architecture diagram, modules, install/permissions, seed-data script, how judges test, limitations.

**Requirement checklist — all UNVERIFIED (Devpost 403), confirm on codegeist2026.devpost.com/rules:**
- [ ] Forge app, deployed, installable on judges' site (share access method)
- [ ] Category chosen (Software / Business / Specialized)
- [ ] Bonus targets declared (Agents, MCP, Teamwork Graph, Marketplace)
- [ ] Video length/host (YouTube/Vimeo?) and public
- [ ] Text description, images, repo link/visibility, testing instructions
- [ ] Eligibility, team registration, new-vs-existing project rule, AI-use rules
- [ ] Submit before Dec 22, 12:00 PM PT

## 10. Skeptical judge
| Objection | Fix |
|---|---|
| "It's a dashboard with a skin." | The relight flow does real work (agent diff → write-back); show before/after content and measurable counters. |
| "Last-edited ≠ stale." | Composite, evidenced score + dismissal feedback. |
| "AI editing docs is dangerous." | Draft-only, diff, human confirm, audit log. |
| "Gamification gimmick that fades after a week." | Tie to events (relights when content changes), team-level seasons; honest that retention is unproven — say so. |
| "Preview features may break." | Core works without MCP/Skill; those are additive. |
| "Why not Rovo chat?" | Rovo can't show decay across a whole space or coordinate a team clean-up. |
| "Demo data is fake." | Seed with real-looking, messy content; disclose it. |

---

## Sources
- [Codegeist 2026 announcement (Forge community)](https://community.developer.atlassian.com/t/heads-up-developers-codegeist-2026-is-officially-open/103506) [H]
- [Codegeist 2026 listing (Internshala, third party)](https://internshala.com/competitions/codegeist-2026-build-with-context-ship-with-confidence/) [M/L]
- [Codegeist 2025 winners](https://www.atlassian.com/blog/developer/meet-the-winners-of-codegeist-2025-atlassian-williams-racing-edition) · [2024 winners](https://www.atlassian.com/blog/developers/codegeist-2024-winners)
- Forge docs: [rovo:mcp](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/) · [teamwork graph connector](https://developer.atlassian.com/platform/forge/manifest-reference/modules/teamwork-graph-connector/) · [Realtime](https://developer.atlassian.com/platform/forge/realtime/) · [Realtime limits](https://developer.atlassian.com/platform/forge/limits-realtime/) · [invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/) · [KVS limits](https://developer.atlassian.com/platform/forge/limits-kvs-ce/) · [SQL limits](https://developer.atlassian.com/platform/forge/limits-sql/) · [UI Kit](https://developer.atlassian.com/platform/forge/ui-kit/) · [Custom UI iframe](https://developer.atlassian.com/platform/forge/custom-ui/iframe/) · [rovo:agent](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/) · [rovo:skill](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-skill/) · [action](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/)
- [Teamwork Graph in Rovo MCP (open beta)](https://community.atlassian.com/forums/Atlassian-AI-Rovo-articles/Use-Teamwork-Graph-in-Rovo-MCP-Server-Open-Beta/ba-p/3227595) · [Team '26 recap](https://community.atlassian.com/forums/Atlassian-AI-Rovo-articles/Team-26-Recap-Serie-DAY-3-Developer-Announcements-for-Teamwork/ba-p/3245565)
- Marketplace gamification: [Jiraffe](https://marketplace.atlassian.com/apps/1211379/jiraffe-for-jira) · [Synergy](https://marketplace.atlassian.com/apps/1228835/synergy) · [Raidboss.io](https://marketplace.atlassian.com/apps/1227689/raidboss-io-gamification-teammate-recognition-perks) · [Trophies](https://marketplace.atlassian.com/apps/1223472/trophies-gamification-for-jira) · [Feed The Troll](https://marketplace.atlassian.com/apps/1166268458/feed-the-troll-gamification-kudos-for-jira) · [Collaboration Champion](https://community.atlassian.com/t5/App-Central-articles/Gamification-Supercharge-Your-Team-Collaboration-with-a-Fun/ba-p/2816244)
- Pain points: [Jira admin thread](https://community.atlassian.com/forums/Jira-Cloud-Admins-discussions/Hey-Atlassian-why-is-it-so-hard-to-maintain-your-tools/td-p/2975032) · [Latenode](https://community.latenode.com/t/what-are-the-main-issues-people-face-with-jira-software/36643) · [ONES Reddit roundup](https://ones.com/blog/real-talk-from-reddit-jira-project-management-pros-cons/) · [Atlassian Community: 7 reasons](https://community.atlassian.com/t5/Jira-articles/7-reasons-why-use-of-Jira-can-be-frustrating-part-1/ba-p/1013802)
- Gamification research: [IntelligentHQ](https://www.intelligenthq.com/why-so-much-workplace-gamification-quietly-backfires/) · [Wharton](https://knowledge.wharton.upenn.edu/article/people-love-games-but-does-gamification-work/) · [Springer 2025](https://link.springer.com/article/10.1007/s10676-025-09885-8)
