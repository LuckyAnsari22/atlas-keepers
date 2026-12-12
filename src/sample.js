'use strict';
// First-run helper so judges (and new users) can see the whole loop on an empty site.
// Content is real pages/issues; the simulated age lives only in app storage and is labelled "Sample".
const SPEC = [
  { title: 'Atlas Sample - Deployment Runbook', days: 210, issues: [0, 1], body: 'Steps to deploy the payments service. Rollback owner: former on-call lead.' },
  { title: 'Atlas Sample - Onboarding Guide', days: 160, issues: [2], body: 'Setup instructions for new engineers. Uses the retired VPN client.' },
  { title: 'Atlas Sample - API Conventions', days: 20, issues: [], body: 'Naming and versioning rules for public APIs.' },
  { title: 'Atlas Sample - Incident Escalation', days: 95, issues: [], body: 'Who to page, and when. Contact table not reviewed this year.' },
  { title: 'Atlas Sample - Release Checklist', days: 5, issues: [], body: 'Checklist for every release. Reviewed this sprint.' },
];
const ISSUES = [
  { summary: 'Switch deploys to the new pipeline', days: 100, resolve: true },
  { summary: 'Rotate rollback credentials', days: 120, resolve: true },
  { summary: 'Replace VPN client in onboarding', days: 60, resolve: false },
  { summary: 'Backlog item nobody owns', days: 130, resolve: false },
];

async function generateSample({ cf, jira, store }) {
  const spaces = await cf.get('/wiki/api/v2/spaces?limit=25');
  const space = (spaces.results || []).find((s) => s.type === 'global') || (spaces.results || [])[0];
  if (!space) throw new Error('No Confluence space available for sample content');
  const projects = await jira.get('/rest/api/3/project/search?maxResults=1');
  const project = (projects.values || [])[0];
  if (!project) throw new Error('No Jira project available for sample content');

  const keys = [];
  for (const it of ISSUES) {
    const c = await jira.post('/rest/api/3/issue', { fields: { project: { key: project.key }, summary: `[Atlas Sample] ${it.summary}`, issuetype: { name: 'Task' } } });
    keys.push(c.key);
    await store.set(`age:issue-${c.key}`, { days: it.days, sample: true });
    if (it.resolve) {
      try {
        const t = await jira.get(`/rest/api/3/issue/${c.key}/transitions`);
        const done = (t.transitions || []).find((x) => x.to && x.to.statusCategory && x.to.statusCategory.key === 'done');
        if (done) await jira.post(`/rest/api/3/issue/${c.key}/transitions`, { transition: { id: done.id } });
      } catch (e) { /* best effort: workflow may block transitions */ }
    }
  }
  const pageIds = [];
  for (const sp of SPEC) {
    const refs = sp.issues.map((i) => keys[i]).filter(Boolean);
    const body = `<p>${sp.body}</p>` + (refs.length ? `<p>Related work: ${refs.join(', ')}</p>` : '');
    const p = await cf.post('/wiki/api/v2/pages', { spaceId: space.id, status: 'current', title: sp.title, body: { representation: 'storage', value: body } });
    pageIds.push(p.id);
    await store.set(`age:page-${p.id}`, { days: sp.days, sample: true });
  }
  await store.set('sample:created', { pages: pageIds, issues: keys, at: Date.now() });
  return { pages: pageIds.length, issues: keys.length, space: space.key || space.id, project: project.key };
}

module.exports = { generateSample, SPEC, ISSUES };
