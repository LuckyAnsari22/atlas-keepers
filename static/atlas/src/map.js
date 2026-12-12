// Beacon map renderer. Canvas 2D first; the renderer label proves it works inside Forge's iframe.
const COLORS = { lit: '#ffd166', dim: '#8d7a4a', dark: '#39425f' };

export function layout(beacons, w, h) {
  const spaces = [...new Set(beacons.map((b) => b.spaceId || '?'))];
  const cols = Math.ceil(Math.sqrt(spaces.length || 1));
  return beacons.map((b, i) => {
    const s = spaces.indexOf(b.spaceId || '?');
    const cx = ((s % cols) + 0.5) * (w / cols), cy = (Math.floor(s / cols) + 0.5) * (h / Math.ceil(spaces.length / cols));
    const n = beacons.filter((o, j) => j < i && (o.spaceId || '?') === (b.spaceId || '?')).length;
    const a = n * 2.4, r = 20 + 14 * Math.sqrt(n);
    return { ...b, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

export function draw(ctx, nodes, t, selectedId) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  for (const n of nodes) {
    const glow = n.state === 'lit' ? 14 + 4 * Math.sin(t / 400 + n.x) : n.state === 'dim' ? 6 : 0;
    ctx.save();
    ctx.shadowColor = COLORS[n.state]; ctx.shadowBlur = glow;
    ctx.fillStyle = COLORS[n.state];
    ctx.beginPath();
    if (n.type === 'page') ctx.arc(n.x, n.y, 8, 0, Math.PI * 2); else ctx.rect(n.x - 7, n.y - 7, 14, 14);
    ctx.fill();
    if (n.id === selectedId) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
}

export function hit(nodes, x, y) {
  return nodes.find((n) => Math.hypot(n.x - x, n.y - y) < 12);
}
