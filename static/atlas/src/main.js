import { layout, draw, hit } from './map.js';

const $ = (id) => document.getElementById(id);
const canvas = $('map'), ctx = canvas.getContext('2d');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let nodes = [], selected = null, view = 'map';
const bursts = [];
const say = (m) => { $('status').textContent = m || ''; };

// Fake data exists only in local dev (npm run dev) so the map can be styled without Forge.
const demo = () => Array.from({ length: 24 }, (_, i) => ({
  id: `page-${i}`, pageId: String(i), type: i % 3 ? 'page' : 'issue', title: `Demo item ${i}`, spaceId: ['ENG', 'OPS', 'HR'][i % 3],
  score: (i * 37) % 100, state: ['lit', 'dim', 'dark'][i % 3], signals: [{ detail: 'demo data', points: (i * 37) % 100 }],
}));
const call = async (fn, payload) => {
  // Demo mode: only in a dev build opened with ?demo. Never reachable in the deployed app.
  if (import.meta.env.DEV && location.search.includes('demo')) return fn === 'getBeacons' ? { beacons: demo(), summary: { trust: 60 }, team: { light: 3 } } : {};
  const { invoke } = await import('@forge/bridge');
  return invoke(fn, payload);
};

function render(data) {
  nodes = layout(data.beacons, canvas.width, canvas.height);
  $('trustval').textContent = data.summary ? data.summary.trust : '-';
  $('lightval').textContent = data.team ? data.team.light : 0;
  $('empty').hidden = nodes.length > 0;
  $('list').innerHTML = nodes.map((n) =>
    `<li tabindex="0" data-id="${esc(n.id)}"><span class="dot ${n.state}"></span><span>${esc(n.title)}</span>` +
    `<span class="tag">${n.type}</span>${n.sample ? '<span class="tag">Sample</span>' : ''}<span class="tag">${n.score}/100</span></li>`).join('');
}

async function load() {
  say('Scanning...');
  try { render(await call('getBeacons')); say(nodes.length ? '' : 'Nothing found yet.'); if (selected) select(selected, true); }
  catch (e) { say('Scan failed: ' + e.message + '. Check that the app has been granted access, then Rescan.'); }
}

function select(id, keep) {
  const n = nodes.find((x) => x.id === id);
  if (!n) return;
  selected = id;
  const isPage = n.type === 'page';
  $('panel').innerHTML = `<h3>${esc(n.title)}</h3>` + (n.sample ? '<span class="tag">Sample content (simulated age)</span>' : '') +
    `<p>Staleness <b>${n.score}/100</b> (${n.state})</p><ul>` +
    n.signals.map((s) => `<li>${esc(s.detail)} (+${s.points})</li>`).join('') + '</ul>' +
    (isPage ? `<div class="row"><button id="verify">Mark verified</button><button id="edit" class="ghost">Edit and refresh</button><button id="undo" class="ghost">Undo last refresh</button></div><div id="editor"></div>`
            : '<p>Open this issue in Jira to close it with a reason, or reprioritise it.</p>');
  if (!isPage) return;
  $('verify').onclick = () => act('verifyPage', { pageId: n.pageId }, n, 'Relit: verified');
  $('undo').onclick = () => act('undoRefresh', { pageId: n.pageId }, n, 'Restored previous version');
  $('edit').onclick = async () => {
    say('Loading page...');
    const p = await call('getPage', { pageId: n.pageId });
    say('');
    $('editor').innerHTML = `<p>Edit the content below (Confluence storage format), or ask the Cartographer agent in Rovo to draft it. Nothing is saved until you approve.</p><textarea id="body" aria-label="Page content">${esc(p.body)}</textarea>` +
      '<div class="row"><label><input type="checkbox" id="ok"> I reviewed this and approve saving it</label><button id="apply" disabled>Approve and relight</button></div>';
    $('ok').onchange = () => { $('apply').disabled = !$('ok').checked; };
    $('apply').onclick = () => act('applyRefresh', { pageId: n.pageId, newBody: $('body').value, approved: $('ok').checked }, n, 'Relit: refreshed (undo available)');
  };
}

async function act(fn, payload, n, msg) {
  try {
    say('Working...');
    await call(fn, payload);
    bursts.push({ x: n.x, y: n.y, t0: performance.now() });
    say(msg);
    await load();
  } catch (e) { say('Could not complete: ' + e.message); }
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const n = hit(nodes, (e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height));
  if (n) select(n.id);
});
$('list').addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) select(li.dataset.id); });
$('list').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const li = e.target.closest('li'); if (li) select(li.dataset.id); } });
$('gen').onclick = async () => {
  $('gen').disabled = true; say('Creating sample pages and issues...');
  try { await call('generateSample'); await load(); } catch (e) { say('Sample generation failed: ' + e.message); }
  $('gen').disabled = false;
};
$('refresh').onclick = load;
function setView(v) {
  view = v; $('map').hidden = v !== 'map'; $('list').hidden = v !== 'list';
  $('tab-map').setAttribute('aria-selected', v === 'map'); $('tab-list').setAttribute('aria-selected', v === 'list');
}
$('tab-map').onclick = () => setView('map'); $('tab-list').onclick = () => setView('list');

// Live relights from teammates (Forge Realtime). Optional: the app works without it.
import('@forge/realtime').then(({ subscribe }) => subscribe('atlas', (ev) => {
  const p = ev && (ev.payload || ev); if (p && p.type === 'relight') load();
})).catch(() => {});

(function frame(t) { if (view === 'map') draw(ctx, nodes, t, selected, bursts); requestAnimationFrame(frame); })(0);
load();
