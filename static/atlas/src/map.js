// Beacon map renderer (Canvas 2D) with relight bursts. Pure drawing, no Forge calls.
const COLORS = { lit: '#ffd166', dim: '#8d7a4a', dark: '#39425f' };

export function layout(beacons, w, h) {
  const spaces = [...new Set(beacons.map((b) => b.spaceId || '?'))];
  const cols = Math.ceil(Math.sqrt(spaces.length || 1));
  const rows = Math.ceil(spaces.length / cols) || 1;
  const seen = {};
  return beacons.map((b) => {
    const key = b.spaceId || '?';
    const s = spaces.indexOf(key);
    const n = (seen[key] = (seen[key] || 0) + 1) - 1;
    const cx = ((s % cols) + 0.5) * (w / cols), cy = (Math.floor(s / cols) + 0.5) * (h / rows);
    const a = n * 2.4, r = 20 + 14 * Math.sqrt(n);
    return { ...b, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

export function draw(ctx, nodes, t, selectedId, bursts) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  for (const n of nodes) {
    const glow = n.state === 'lit' ? 14 + 4 * Math.sin(t / 400 + n.x) : n.state === 'dim' ? 6 : 0;
    ctx.save();
    ctx.shadowColor = COLORS[n.state]; ctx.shadowBlur = glow; ctx.fillStyle = COLORS[n.state];
    ctx.beginPath();
    if (n.type === 'page') ctx.arc(n.x, n.y, 8, 0, Math.PI * 2); else ctx.rect(n.x - 7, n.y - 7, 14, 14);
    ctx.fill();
    if (n.id === selectedId) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
  for (const b of bursts) {
    const p = (t - b.t0) / 900;
    if (p > 1) continue;
    ctx.save(); ctx.globalAlpha = 1 - p; ctx.strokeStyle = COLORS.lit; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y, 8 + p * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
}

export function hit(nodes, x, y) {
  return nodes.find((n) => Math.hypot(n.x - x, n.y - y) < 12);
}
