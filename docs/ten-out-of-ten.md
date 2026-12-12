# What "10/10" means per criterion (each 20%) - Atlas Keepers

Judges score subjectively, so 10/10 is a target we can design toward, not a guarantee.
Each row lists what must be true, the proof a judge sees, and how we test it.

## 1. Technological Implementation (not a shallow wrapper, not one hardcoded path)
| Must be true | Proof | Test |
|---|---|---|
| Real signals: age + linked-work-after-edit + owner inactivity + Teamwork Graph enrichment | Evidence list on every beacon | Unit tests (done) + live-site check |
| Write-back that works: agent drafts, human approves, page updates, one-click undo | Before/after diff in video | Run on 3 page types incl. one with macros |
| Rovo agent + actions + `rovo:mcp` tools + trust badge in Confluence | Agent answers, external MCP client call | Call via Rovo Studio and an MCP client |
| Scheduled scan (900 s limit) + page/issue event triggers, incremental, paginated, rate-limit safe | Light updates live without refresh | Site with 500+ pages seeded |
| Respects permissions (asUser), handles errors/empty states, no secrets, no fake data in prod | Judge installs on own site, it works | Fresh-site install by someone else |
| Realtime relight across two browsers | Two windows in video | Realtime channel test |

## 2. Design (complete product, not a proof of concept)
First-run wizard + "generate sample content" for empty judge sites; clear empty/loading/error
states; keyboard-accessible, labelled canvas with a list-view alternative; dark/light; motion that
explains state (fog -> light); sound off by default; consistent copy; no dead buttons (the disabled
"Relight" placeholder must be replaced). Test: 5-minute walkthrough by a first-time user with no help.

## 3. Potential Impact (credible, specific, demonstrated)
Specific audience: teams running Rovo/AI over Confluence + Jira. Specific problem: AI answers cite
stale pages. Show a measured before/after on a seeded-but-realistic site: Rovo trust 41% -> 78%,
N pages verified, M tickets closed with reasons, minutes per relight. Label seeded data honestly;
do not claim time-saved numbers we did not measure. Cite one or two external sources for the
stale-docs problem (collect real links).

## 4. Innovation / Idea (differs from existing)
Crowded: stale-doc detectors, living-docs apps (Sherlock Sync), points/badge apps.
Our differentiators to make unmistakable:
1. **Rovo Trust Map**: health measured as "can an AI safely answer from this?" not "is it old?".
2. **Trust oracle for other agents**: MCP tool `check_trust(page)` so external agents (and Rovo) ask
   Atlas before citing a page. Nobody gates AI answers on content health.
3. **In-context trust badge** on Confluence pages.
4. **Co-op, no-leaderboard game layer** grounded in research (autonomy, team-vs-entropy).
Test: the one-sentence pitch must not describe any listed existing app.

## 5. Presentation (video < 5 min, YouTube public, end-to-end)
0-10 s hook: Rovo confidently answers from a stale page, wrong. 10-40 s map + trust meter.
40-120 s core loop live incl. write-back + undo. 120-170 s second browser relights live.
170-220 s MCP trust check from an external agent. 220-270 s impact numbers + how it was built
(modules, Teamwork Graph, bonuses). Captions, no copyrighted music, real run, no cuts that hide errors.
Also: Devpost text, install link + step-by-step instructions, bonus write-ups for Agents/MCP/TWG/Marketplace.

## Schedule (today Dec 12; internal deadline Dec 21)
D3 write-back+undo | D4 empty-site wizard + sample content | D5 agent actions + trust badge |
D6 MCP tools incl. check_trust | D7 realtime + game layer polish | D8 Marketplace listing/review ticket,
install-link test on a fresh site | D9 seed data, record video | D10 submit.
Blocker today: Forge login/register + a developer site (user action).
