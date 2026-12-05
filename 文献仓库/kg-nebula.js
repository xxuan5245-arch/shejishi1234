const DATA = __KG_DATA__;

const TYPE_META = {
  person: { zh: '人物', color: '--c-person' },
  family: { zh: '家族', color: '--c-family' },
  institution: { zh: '机构', color: '--c-institution' },
  'political-entity': { zh: '政治主体', color: '--c-political-entity' },
  civilization: { zh: '文明', color: '--c-civilization' },
  culture: { zh: '文化', color: '--c-culture' },
  place: { zh: '地点', color: '--c-place' },
  building: { zh: '建筑', color: '--c-building' },
  work: { zh: '作品', color: '--c-work' },
  publication: { zh: '出版物', color: '--c-publication' },
  archive: { zh: '档案', color: '--c-archive' },
  term: { zh: '术语', color: '--c-term' },
  concept: { zh: '观念', color: '--c-concept' },
  event: { zh: '事件', color: '--c-event' },
  procedure: { zh: '工序', color: '--c-procedure' }
};
const TYPE_ORDER = Object.keys(TYPE_META);
const TYPE_COUNTS = {};
DATA.forEach(d => { TYPE_COUNTS[d.type] = (TYPE_COUNTS[d.type] || 0) + 1; });
let TOTAL = DATA.length;

const canvas = document.getElementById('graph');
const ctx = canvas.getContext('2d');
const workspace = document.getElementById('workspace');
const tooltip = document.getElementById('tooltip');
const detail = document.getElementById('detail');
const searchInput = document.getElementById('search');
const topCount = document.getElementById('topCount');

const state = {
  activeType: null,
  query: '',
  selected: null,
  hover: null,
  neighbors: new Set(),
  zoom: 1,
  panX: 0,
  panY: 0,
  dragging: false,
  dragNode: null,
  moved: false,
  lastX: 0,
  lastY: 0
};

let nodes = DATA.map(d => ({ ...d, degree: 0 }));
const byId = new Map(nodes.map(n => [n.id, n]));
let links = [];
const groups = new Map();
const anchorList = [];

nodes.forEach(n => {
  const key = n.chapter + '|' + n.type;
  if (!groups.has(key)) groups.set(key, { chapter: n.chapter, type: n.type, items: [] });
  groups.get(key).items.push(n);
});

// Same 3,797 visualization links as the current graph: local chapter/type rings,
// chapter bridges, and cross-chapter type bridges. No node data is altered.
groups.forEach(g => {
  if (g.items.length < 2) return;
  const anchor = g.items[0];
  anchor.isAnchor = true;
  anchorList.push(anchor);
  const n = g.items.length;
  for (let i = 0; i < n; i++) {
    const a = g.items[i];
    const b = g.items[(i + 1) % n];
    if (a !== b) links.push({ source: a.id, target: b.id, type: g.type, kind: 'group' });
  }
});

const bridgeSeen = new Set();
function addBridge(a, b, kind) {
  if (!a || !b || a === b) return;
  const key = [a.id, b.id].sort().join('~');
  if (bridgeSeen.has(key)) return;
  bridgeSeen.add(key);
  links.push({ source: a.id, target: b.id, type: a.type, kind });
}
const byChapter = new Map();
const byType = new Map();
anchorList.forEach(a => {
  if (!byChapter.has(a.chapter)) byChapter.set(a.chapter, []);
  byChapter.get(a.chapter).push(a);
  if (!byType.has(a.type)) byType.set(a.type, []);
  byType.get(a.type).push(a);
});
byChapter.forEach(list => {
  const ordered = [...list].sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type));
  for (let i = 1; i < ordered.length; i++) addBridge(ordered[i - 1], ordered[i], 'chapter-bridge');
});
byType.forEach(list => {
  const ordered = [...list].sort((a, b) => a.chapter.localeCompare(b.chapter, 'zh-CN'));
  for (let i = 1; i < ordered.length; i++) addBridge(ordered[i - 1], ordered[i], 'type-bridge');
});

// Reduce the view to ~1,800 nodes: keep every chapter×type anchor plus the
// highest-degree nodes, then keep only original links whose two ends survive.
const NODE_TARGET = 2500;
const fullDegree = new Map();
links.forEach(l => {
  fullDegree.set(l.source, (fullDegree.get(l.source) || 0) + 1);
  fullDegree.set(l.target, (fullDegree.get(l.target) || 0) + 1);
});
const keep = new Set(anchorList.map(a => a.id));
groups.forEach(g => {
  let best = g.items[0];
  g.items.forEach(n => {
    if ((fullDegree.get(n.id) || 0) > (fullDegree.get(best.id) || 0)) best = n;
  });
  keep.add(best.id);
});
const rest = nodes
  .filter(n => !keep.has(n.id))
  .sort((a, b) => (fullDegree.get(b.id) || 0) - (fullDegree.get(a.id) || 0) || a.id.localeCompare(b.id));
for (const n of rest) {
  if (keep.size >= NODE_TARGET) break;
  keep.add(n.id);
}
nodes = nodes.filter(n => keep.has(n.id));
links = links.filter(l => keep.has(l.source) && keep.has(l.target));

// Rebuild local groups for the reduced node set.
groups.clear();
nodes.forEach(n => {
  const key = n.chapter + '|' + n.type;
  if (!groups.has(key)) groups.set(key, { chapter: n.chapter, type: n.type, items: [] });
  groups.get(key).items.push(n);
});
Object.keys(TYPE_COUNTS).forEach(k => { TYPE_COUNTS[k] = 0; });
nodes.forEach(n => { TYPE_COUNTS[n.type] = (TYPE_COUNTS[n.type] || 0) + 1; });
TOTAL = nodes.length;

const adjacency = new Map();
nodes.forEach(n => adjacency.set(n.id, []));
links.forEach(l => {
  const s = byId.get(l.source);
  const t = byId.get(l.target);
  if (!s || !t) return;
  s.degree += 1;
  t.degree += 1;
  adjacency.get(s.id).push({ node: t, kind: l.kind, type: l.type });
  adjacency.get(t.id).push({ node: s, kind: l.kind, type: l.type });
});

let W = 0, H = 0, DPR = 1;
let raf = 0;
let animRaf = 0;
let animT = 0;
let sim = null;
let stars = [];
let particles = [];
let groupCenters = new Map();

function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
function typeColor(type) { return css(TYPE_META[type] ? TYPE_META[type].color : '--c-term'); }
function fmt(n) { return n.toLocaleString('zh-CN'); }
function rnd(i) { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }

function resize() {
  const rect = canvas.getBoundingClientRect();
  W = Math.max(1, rect.width);
  H = Math.max(1, rect.height);
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  makeStars();
}

function makeStars() {
  stars = [];
  const count = Math.min(950, Math.max(280, Math.round((W * H) / 1500)));
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rnd(i + 17) * W,
      y: rnd(i + 5000) * H,
      r: 0.2 + rnd(i + 9000) * 1.15,
      a: 0.10 + rnd(i + 13000) * 0.48,
      tint: rnd(i + 17000) > 0.78 ? 'rgba(180, 160, 255,' : rnd(i + 21000) > 0.6 ? 'rgba(120, 220, 255,' : 'rgba(210, 225, 255,'
    });
  }
}

function nodeRadius(n) {
  return 1.15 + Math.min(3.8, Math.sqrt((n.degree || 0) + 1) * 0.62);
}

function placeGroupCenters() {
  const keys = Array.from(groups.keys());
  groupCenters = new Map();
  const cx = W / 2, cy = H / 2;
  const R = Math.min(W, H) * 0.43;
  keys.forEach((key, i) => {
    const angle = i * 2.399963;
    const t = (i + 0.5) / Math.max(1, keys.length);
    const r = R * Math.sqrt(t);
    const x = cx + Math.cos(angle) * r + (rnd(i + 17) - 0.5) * 24;
    const y = cy + Math.sin(angle) * r + (rnd(i + 71) - 0.5) * 24;
    groupCenters.set(key, { x, y });
  });
}

function seedPositions() {
  placeGroupCenters();
  const cx = W / 2, cy = H / 2;
  groups.forEach((g, key) => {
    const c = groupCenters.get(key) || { x: cx, y: cy };
    const spread = 9 + Math.sqrt(g.items.length) * 7;
    g.items.forEach((n, k) => {
      n.x = c.x + (rnd(k + 401) - 0.5) * spread * 2;
      n.y = c.y + (rnd(k + 809) - 0.5) * spread * 2;
    });
  });
}

function makeSimulation() {
  sim = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id)
      .distance(l => l.kind === 'group' ? 26 : l.kind === 'chapter-bridge' ? 150 : 300)
      .strength(l => l.kind === 'group' ? 0.002 : l.kind === 'chapter-bridge' ? 0.006 : 0.0008))
    .force('charge', d3.forceManyBody().strength(d => d.degree > 8 ? -2.8 : -1.6).distanceMax(420))
    .force('collide', d3.forceCollide(d => nodeRadius(d) + 2.1).iterations(1))
    .force('x', d3.forceX(d => (groupCenters.get(d.chapter + '|' + d.type) || { x: W / 2 }).x).strength(0.02))
    .force('y', d3.forceY(d => (groupCenters.get(d.chapter + '|' + d.type) || { y: H / 2 }).y).strength(0.02))
    .alphaDecay(0.035)
    .velocityDecay(0.42)
    .stop();
  for (let i = 0; i < 260; i++) sim.tick();
  sim.stop();
}

function makeParticles() {
  particles = [];
  for (let i = 0; i < 80; i++) {
    const link = links[Math.floor(rnd(i + 1201) * links.length)];
    if (!link || typeof link.source !== 'object' || typeof link.target !== 'object') continue;
    particles.push({
      link,
      phase: rnd(i + 1409),
      speed: 0.000025 + rnd(i + 1601) * 0.000035
    });
  }
}

function fitView() {
  if (!nodes.length) return;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  nodes.forEach(n => {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  });
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const padX = Math.min(70, W * 0.07);
  const padY = Math.min(55, H * 0.07);
  state.zoom = Math.max(0.28, Math.min(1.8, Math.min((W - padX * 2) / bw, (H - padY * 2) / bh)));
  state.panX = W / 2 - ((minX + maxX) / 2) * state.zoom;
  state.panY = H / 2 - ((minY + maxY) / 2) * state.zoom;
}

function prepareDrift() {
  nodes.forEach((n, i) => {
    n.baseX = n.x;
    n.baseY = n.y;
    n.phase = rnd(i + 601) * Math.PI * 2;
    n.drift = 1.1 + rnd(i + 907) * 2.8;
  });
}

function applyDrift(t) {
  animT = t;
  nodes.forEach(n => {
    if (n === state.dragNode) return;
    if (n.baseX == null) { n.baseX = n.x; n.baseY = n.y; n.phase = 0; n.drift = 1; }
    n.x = n.baseX + Math.sin(t * 0.00042 + n.phase) * n.drift;
    n.y = n.baseY + Math.cos(t * 0.00036 + n.phase * 1.3) * n.drift;
  });
}

function startAnimation() {
  let last = 0;
  const frame = t => {
    if (t - last > 32) {
      last = t;
      applyDrift(t);
      draw();
    }
    animRaf = requestAnimationFrame(frame);
  };
  animRaf = requestAnimationFrame(frame);
}

function screenToWorld(x, y) {
  return { x: (x - state.panX) / state.zoom, y: (y - state.panY) / state.zoom };
}

function currentMatches() {
  const q = state.query.toLowerCase();
  if (!q) return null;
  return nodes.filter(n => (n.title + ' ' + n.name + ' ' + n.chapter + ' ' + n.type + ' ' + (TYPE_META[n.type] || {}).zh).toLowerCase().includes(q));
}

function isTypeVisible(n) {
  return !state.activeType || n.type === state.activeType;
}

function draw() {
  raf = 0;
  ctx.clearRect(0, 0, W, H);

  stars.forEach(s => {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = s.tint + s.a + ')';
    ctx.fill();
  });

  ctx.save();
  ctx.translate(state.panX, state.panY);
  ctx.scale(state.zoom, state.zoom);

  const matches = currentMatches();
  const matchSet = matches ? new Set(matches.map(n => n.id)) : null;
  const selected = state.selected;
  const selectedId = selected ? selected.id : null;
  const neighborSet = state.neighbors;

  const linkPulse = 0.86 + 0.14 * Math.sin(animT * 0.0011);
  if (!selectedId && !state.activeType) {
    const batches = [
      { kind: 'group', color: `rgba(126, 120, 246, ${0.30 * linkPulse})`, width: 0.68 },
      { kind: 'chapter-bridge', color: `rgba(108, 138, 246, ${0.32 * linkPulse})`, width: 0.72 },
      { kind: 'type-bridge', color: `rgba(96, 120, 226, ${0.18 * linkPulse})`, width: 0.62 }
    ];
    batches.forEach(batch => {
      ctx.strokeStyle = batch.color;
      ctx.lineWidth = batch.width;
      ctx.beginPath();
      links.forEach(l => {
        if (l.kind !== batch.kind) return;
        const s = l.source, t = l.target;
        if (!s || !t || typeof s !== 'object' || typeof t !== 'object') return;
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
      });
      ctx.stroke();
    });
  } else {
    links.forEach(l => {
      const s = l.source, t = l.target;
      if (!s || !t) return;
      if (typeof s !== 'object' || typeof t !== 'object') return;
      const bothSelected = selectedId && (s.id === selectedId || t.id === selectedId);
      const typeDim = state.activeType && l.type !== state.activeType;
      let alpha;
      if (bothSelected) alpha = 0.72;
      else if (selectedId) alpha = 0.03;
      else if (typeDim) alpha = 0.022;
      else if (l.kind === 'group') alpha = 0.22;
      else if (l.kind === 'chapter-bridge') alpha = 0.24;
      else alpha = 0.11;
      ctx.strokeStyle = bothSelected
        ? 'rgba(120, 225, 255, .8)'
        : l.kind === 'group' ? `rgba(126, 120, 246, ${alpha})` : `rgba(108, 138, 246, ${alpha})`;
      ctx.lineWidth = bothSelected ? 1.1 : 0.65;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    });
  }

  particles.forEach(p => {
    if (!selectedId && !state.activeType) {
      const s = p.link.source, t = p.link.target;
      if (!s || !t || typeof s !== 'object' || typeof t !== 'object') return;
      const u = (animT * p.speed + p.phase) % 1;
      const x = s.x + (t.x - s.x) * u;
      const y = s.y + (t.y - s.y) * u;
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = 'rgba(150, 235, 255, .9)';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  nodes.forEach(n => {
    const color = typeColor(n.type);
    const dimType = state.activeType && n.type !== state.activeType;
    const dimQuery = matchSet && !matchSet.has(n.id);
    const dimSel = selectedId && n.id !== selectedId && !neighborSet.has(n.id);
    const dim = dimType || dimQuery || dimSel;
    const r = nodeRadius(n) * (n.id === selectedId ? 2.2 : state.hover === n ? 1.7 : 1);
    const twinkle = 0.82 + 0.18 * Math.sin(animT * 0.0016 + n.phase);
    const alpha = dim ? 0.07 : (state.hover === n || n.id === selectedId) ? 1 : 0.9 * twinkle;

    if (!dim) {
      ctx.globalAlpha = 0.10 * twinkle;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, Math.max(1.8, r * 2.4), 0, Math.PI * 2);
      ctx.fill();
    }

    if (n.id === selectedId || state.hover === n) {
      ctx.shadowBlur = 18;
      ctx.shadowColor = color;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(n.x, n.y, Math.max(1.0, r), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (!dim && (n.id === selectedId || state.hover === n || (matchSet && matchSet.has(n.id)))) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.beginPath();
      ctx.arc(n.x, n.y, Math.max(0.7, r * 0.34), 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Labels only where they help: hover, selection, and a few search matches.
  const labels = [];
  if (state.hover) labels.push(state.hover);
  if (selected) labels.push(selected);
  if (matches) {
    for (const n of matches) {
      if (labels.length >= 12) break;
      if (!labels.includes(n)) labels.push(n);
    }
  }
  if (selected) {
    let count = 0;
    for (const item of state.neighbors) {
      if (count >= 5) break;
      const n = byId.get(item);
      if (n && !labels.includes(n)) { labels.push(n); count++; }
    }
  }
  ctx.font = '10px "IBM Plex Sans", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  labels.forEach(n => {
    if (!isTypeVisible(n) || (matchSet && !matchSet.has(n.id) && n !== selected && n !== state.hover)) return;
    const r = nodeRadius(n) + 4;
    const label = n.title.length > 26 ? n.title.slice(0, 25) + '…' : n.title;
    ctx.strokeStyle = 'rgba(4, 7, 14, .88)';
    ctx.lineWidth = 3;
    ctx.strokeText(label, n.x + r, n.y - 1);
    ctx.fillStyle = n === selected ? '#9fefff' : 'rgba(226, 238, 255, .92)';
    ctx.fillText(label, n.x + r, n.y - 1);
  });

  ctx.globalAlpha = 1;
  ctx.restore();
}

function requestDraw() { if (!raf) raf = requestAnimationFrame(draw); }

function renderTypeList() {
  const wrap = document.getElementById('typeList');
  wrap.innerHTML = '';

  const all = document.createElement('button');
  all.className = 'type-row';
  all.type = 'button';
  all.setAttribute('aria-pressed', state.activeType === null ? 'true' : 'false');
  all.innerHTML = `<span class="dot" style="--dot: #65e2ff"></span><span>全部知识元</span><b>${fmt(TOTAL)}</b>`;
  all.addEventListener('click', () => {
    state.activeType = null;
    renderTypeList();
    requestDraw();
  });
  wrap.appendChild(all);

  TYPE_ORDER.forEach(type => {
    const btn = document.createElement('button');
    btn.className = 'type-row';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', state.activeType === type ? 'true' : 'false');
    btn.innerHTML = `<span class="dot" style="--dot: var(${TYPE_META[type].color})"></span><span>${TYPE_META[type].zh}</span><b>${fmt(TYPE_COUNTS[type] || 0)}</b>`;
    btn.addEventListener('click', () => {
      state.activeType = state.activeType === type ? null : type;
      renderTypeList();
      requestDraw();
    });
    wrap.appendChild(btn);
  });
}

function updateTopCount() {
  const matches = currentMatches();
  if (state.query) {
    topCount.innerHTML = `<b>${fmt(matches.length)}</b> 个匹配 · 回车定位`;
  } else {
    topCount.innerHTML = `<b>${fmt(TOTAL)}</b> 节点 · <b>${fmt(links.length)}</b> 关系`;
  }
}

function relationLabel(kind) {
  if (kind === 'chapter-bridge') return '同章关联';
  if (kind === 'type-bridge') return '同类型关联';
  return '同章同类';
}

function selectNode(n, center) {
  state.selected = n;
  state.neighbors = new Set(adjacency.get(n.id).map(x => x.node.id));
  if (center) centerOn(n);
  renderDetail();
  requestDraw();
}

function clearSelection() {
  state.selected = null;
  state.neighbors = new Set();
  detail.hidden = true;
  requestDraw();
}

function centerOn(n) {
  state.zoom = Math.max(state.zoom, 0.85);
  state.panX = W / 2 - n.x * state.zoom;
  state.panY = H / 2 - n.y * state.zoom;
}

function renderDetail() {
  const n = state.selected;
  if (!n) { detail.hidden = true; return; }
  const meta = TYPE_META[n.type] || { zh: n.type, color: '--c-term' };
  const rels = adjacency.get(n.id).slice().sort((a, b) => a.kind.localeCompare(b.kind));
  const relHtml = rels.slice(0, 10).map((r, i) =>
    `<button class="rel-item" data-rel="${i}" type="button"><span class="dot" style="--dot: var(${TYPE_META[r.node.type].color})"></span><span>${escapeHtml(r.node.title)}</span></button>`
  ).join('');
  detail.hidden = false;
  detail.innerHTML = `
    <div class="detail-top">
      <span class="chip"><span class="dot" style="--dot: var(${meta.color})"></span>${escapeHtml(meta.zh)}</span>
      <button class="close" id="closeDetail" type="button" aria-label="关闭">×</button>
    </div>
    <h2>${escapeHtml(n.title)}</h2>
    <p class="en">${escapeHtml(n.name && n.name !== '—' ? n.name : '暂无英文名')}</p>
    <div class="detail-meta">
      <span>来源 <b>${escapeHtml(n.chapter || '未标注')}</b></span>
      <span>关联 <b>${rels.length} 个知识元</b></span>
      <span>状态 <b>${escapeHtml(n.status || '—')} · ${escapeHtml(n.route || '—')}</b></span>
    </div>
    ${rels.length ? `<div class="rel-head">Direct connections · 直接关联</div><div class="rel-list">${relHtml}</div>` : ''}
  `;
  document.getElementById('closeDetail').addEventListener('click', clearSelection);
  detail.querySelectorAll('.rel-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = rels[Number(btn.dataset.rel)];
      if (r) selectNode(r.node, true);
    });
  });
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function pickNode(sx, sy) {
  const w = screenToWorld(sx, sy);
  let best = null;
  let bestD = Infinity;
  for (const n of nodes) {
    if (!isTypeVisible(n)) continue;
    const dx = n.x - w.x;
    const dy = n.y - w.y;
    const d = dx * dx + dy * dy;
    const hit = Math.max(7, nodeRadius(n) + 4) / state.zoom;
    if (d < hit * hit && d < bestD) { bestD = d; best = n; }
  }
  return best;
}

function pointerPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  const p = pointerPos(e);
  const n = pickNode(p.x, p.y);
  state.moved = false;
  state.lastX = p.x;
  state.lastY = p.y;
  if (n) {
    state.dragNode = n;
    canvas.style.cursor = 'grabbing';
  } else {
    state.dragging = true;
    canvas.classList.add('dragging');
  }
});

canvas.addEventListener('pointermove', e => {
  const p = pointerPos(e);
  if (state.dragNode) {
    const w = screenToWorld(p.x, p.y);
    state.dragNode.x = w.x;
    state.dragNode.y = w.y;
    state.dragNode.baseX = w.x;
    state.dragNode.baseY = w.y;
    state.moved = true;
    requestDraw();
    return;
  }
  if (state.dragging) {
    const dx = p.x - state.lastX;
    const dy = p.y - state.lastY;
    if (Math.abs(dx) + Math.abs(dy) > 1) state.moved = true;
    state.panX += dx;
    state.panY += dy;
    state.lastX = p.x;
    state.lastY = p.y;
    requestDraw();
    return;
  }
  const n = pickNode(p.x, p.y);
  state.hover = n;
  if (n) {
    tooltip.style.display = 'block';
    tooltip.style.left = p.x + 'px';
    tooltip.style.top = p.y + 'px';
    const meta = TYPE_META[n.type] || { zh: n.type };
    tooltip.innerHTML = `<strong>${escapeHtml(n.title)}</strong><span>${escapeHtml(meta.zh)} · ${escapeHtml(n.chapter || '')} · ${n.degree} 条关联</span>`;
    canvas.style.cursor = 'pointer';
  } else {
    tooltip.style.display = 'none';
    canvas.style.cursor = state.dragging ? 'grabbing' : 'grab';
  }
  requestDraw();
});

canvas.addEventListener('pointerup', e => {
  const p = pointerPos(e);
  if (state.dragNode) {
    const n = state.dragNode;
    n.baseX = n.x;
    n.baseY = n.y;
    state.dragNode = null;
    if (!state.moved) selectNode(n, false);
    canvas.style.cursor = 'grab';
  } else if (state.dragging) {
    state.dragging = false;
    canvas.classList.remove('dragging');
    if (!state.moved) {
      const n = pickNode(p.x, p.y);
      if (n) selectNode(n, false);
      else clearSelection();
    }
  }
  requestDraw();
});

canvas.addEventListener('pointerleave', () => {
  state.hover = null;
  tooltip.style.display = 'none';
  requestDraw();
});

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const p = pointerPos(e);
  const before = screenToWorld(p.x, p.y);
  state.zoom = Math.max(0.30, Math.min(8, state.zoom * Math.exp(-e.deltaY * 0.0011)));
  const after = screenToWorld(p.x, p.y);
  state.panX += (after.x - before.x) * state.zoom;
  state.panY += (after.y - before.y) * state.zoom;
  requestDraw();
}, { passive: false });

canvas.addEventListener('dblclick', () => {
  fitView();
  requestDraw();
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value.trim();
  updateTopCount();
  requestDraw();
});
searchInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const matches = currentMatches();
    if (matches && matches.length) selectNode(matches[0], true);
  }
  if (e.key === 'Escape') {
    searchInput.value = '';
    state.query = '';
    updateTopCount();
    clearSelection();
  }
});

document.getElementById('reset').addEventListener('click', () => {
  searchInput.value = '';
  state.query = '';
  state.activeType = null;
  state.selected = null;
  state.neighbors = new Set();
  detail.hidden = true;
  renderTypeList();
  updateTopCount();
  fitView();
  requestDraw();
});

window.addEventListener('resize', () => {
  resize();
  if (nodes.length && nodes[0].x != null) {
    fitView();
    prepareDrift();
  }
});
new ResizeObserver(() => {
  resize();
  if (nodes.length && nodes[0].x != null) {
    fitView();
    prepareDrift();
  }
}).observe(workspace);

// Keyboard escape clears selection.
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.activeElement !== searchInput) {
    state.selected = null;
    state.neighbors = new Set();
    detail.hidden = true;
    requestDraw();
  }
});

renderTypeList();
document.getElementById('brandCount').textContent = fmt(TOTAL);
updateTopCount();

resize();
seedPositions();
makeSimulation();
makeParticles();
fitView();
prepareDrift();
startAnimation();
