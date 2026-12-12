import { invoke } from '@forge/bridge';
import { layout, draw, hit } from './map.js';

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
document.getElementById('renderer').textContent = ctx ? 'renderer: canvas2d OK' : 'renderer: canvas unavailable';

// Demo beacons let the map render outside Forge (npm run dev) and before data loads.
const demo = Array.from({ length: 30 }, (_, i) => ({
  id: `demo-${i}`, type: i % 3 ? 'page' : 'issue', title: `Demo item ${i}`, spaceId: ['ENG', 'OPS', 'HR'][i % 3],
  score: (i * 37) % 100, signals: [{ name: 'age', detail: 'demo data', points: (i * 37) % 100 }],
  state: ['lit', 'dim', 'dark'][i % 3],
}));

// Demo data is for local dev only; production builds never show fake content.
let nodes = import.meta.env.DEV ? layout(demo, canvas.width, canvas.height) : [], selected = null;

async function load() {
  try {
    const { beacons, trust } = await invoke('getBeacons');
    if (beacons.length) nodes = layout(beacons, canvas.width, canvas.height);
    document.getElementById('trustval').textContent = trust;
  } catch (e) { console.warn('Using demo data:', e.message); }
}

function show(n) {
  document.getElementById('panel').innerHTML =
    `<h3>${n.title}</h3><p>Staleness ${n.score}/100 (${n.state})</p><ul>` +
    n.signals.map((s) => `<li>${s.detail} (+${s.points})</li>`).join('') + '</ul>' +
    '<button disabled title="Coming Day 5-6">Relight (agent draft)</button>';
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const n = hit(nodes, (e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height));
  if (n) { selected = n.id; show(n); }
});

(function frame(t) { draw(ctx, nodes, t, selected); requestAnimationFrame(frame); })(0);
load();
