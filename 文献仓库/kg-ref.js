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
const TOTAL = DATA.length;

const canvas = document.getElementById('graph');
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('tooltip');
const detail = document.getElementById('detail');
const searchInput = document.getElementById('search');
const visibleCount = document.getElementById('visibleCount');

const state = {
  active: new Set(TYPE_ORDER),
  query: '',
  selected: null,
  hover: null,
  zoom: 1,
  panX: 0,
  panY: 0,
  dragging: false,
  dragNode: null,
  moved: false,
  lastX: 0,
  lastY: 0
};

const nodes = DATA.map(d => ({ ...d, kind: 'ku' }));
const links = [];
const groups = new Map();
const anchorList = [];
nodes.forEach(n => {
  const key = n.chapter + '|' + n.type;
  if (!groups.has(key)) groups.set(key, { chapter: n.chapter, type: n.type, items: [] });
  groups.get(key).items.push(n);
});
groups.forEach(g => {
  if (g.items.length < 2) return;
  const anchor = g.items[0];
  anchor.isAnchor = true;
  anchorList.push(anchor);
  for (let i = 0; i < g.items.length; i++) {
    const a = g.items[i];
    const b = g.items[(i + 1) % g.items.length];
    if (a !== b) links.push({ source: a.id, target: b.id, type: g.type, kind: 'group' });
  }
});

// Bridge anchors that share a chapter or a type, so the constellations connect.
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

let W = 0, H = 0, DPR = 1;
let raf = 0;
let sim = null;
let stars = [];
let typeCenters = {};

function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
function typeColor(type) { return css(TYPE_META[type].color); }
function fmt(n) { return n.toLocaleString('zh-CN'); }
function rnd(i) { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }

function resize() {
  const rect = canvas.getBoundingClientRect();
  W = Math.max(1, rect.width);
  H = Math.max(1, rect.height);
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  makeStars();
  makePositions();
}

function makeStars() {
  stars = [];
  const count = Math.min(600, Math.max(180, Math.round((W * H) / 2200)));
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rnd(i + 17) * W,
      y: rnd(i + 5000) * H,
      r: 0.2 + rnd(i + 9000) * 0.9,
      a: 0.08 + rnd(i + 13000) * 0.32
    });
  }
}

function makePositions() {
  if (nodes.some(n => n.x != null)) return;
  const cx = W / 2, cy = H / 2;
  typeCenters = {};
  const cols = 5, rows = 3;
  TYPE_ORDER.forEach((type, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = W * (0.13 + col * 0.145) + (rnd(i + 31) - 0.5) * W * 0.02;
    const y = H * (0.22 + row * 0.26) + (rnd(i + 71) - 0.5) * H * 0.04;
    typeCenters[type] = { x, y };
  });
  byType.forEach((list, type) => {
    const center = typeCenters[type];
    list.forEach((a, j) => {
      const angle = j * 2.399963;
      const r = 12 + Math.sqrt(j) * 15;
      a.x = center.x + Math.cos(angle) * r;
      a.y = center.y + Math.sin(angle) * r;
    });
  });
  const anchorByKey = new Map();
  groups.forEach(g => {
    const a = g.items[0];
    if (a.isAnchor) anchorByKey.set(g.chapter + '|' + g.type, a);
  });
  const memberIndex = new Map();
  nodes.forEach((n, i) => {
    if (n.x != null) return;
    const anchor = anchorByKey.get(n.chapter + '|' + n.type);
    const base = anchor || { x: cx, y: cy };
    const k = memberIndex.get(n.chapter + '|' + n.type) || 0;
    memberIndex.set(n.chapter + '|' + n.type, k + 1);
    const a = k * 2.399963;
    const r = 5 + Math.sqrt(k + 1) * 2.6;
    n.x = base.x + Math.cos(a) * r;
    n.y = base.y + Math.sin(a) * r;
  });
}

function makeSimulation() {
  sim = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id)
      .distance(l => l.kind === 'group' ? 6 : l.kind === 'chapter-bridge' ? 100 : 26)
      .strength(l => l.kind === 'group' ? 0.38 : l.kind === 'chapter-bridge' ? 0.006 : 0.08))
    .force('charge', d3.forceManyBody().strength(d => d.isAnchor ? -16 : -0.42))
    .force('collide', d3.forceCollide(1.0))
    .force('group', alpha => {
      groups.forEach(g => {
        if (g.items.length < 2) return;
        let cx = 0, cy = 0;
        g.items.forEach(n => { cx += n.x; cy += n.y; });
        cx /= g.items.length;
        cy /= g.items.length;
        const k = 0.022 * alpha;
        g.items.forEach(n => {
          n.vx += (cx - n.x) * k;
          n.vy += (cy - n.y) * k;
        });
      });
    })
    .force('center', d3.forceCenter(W / 2, H / 2))
    .force('x', d3.forceX(d => typeCenters[d.type].x).strength(0.10))
    .force('y', d3.forceY(d => typeCenters[d.type].y).strength(0.10))
    .alphaDecay(0.035)
    .velocityDecay(0.38)
    .stop();
  for (let i = 0; i < 170; i++) sim.tick();
  sim.alpha(0.15).restart();
  sim.on('tick', requestDraw);
}

function screenToWorld(x, y) {
  return { x: (x - state.panX) / state.zoom, y: (y - state.panY) / state.zoom };
}

function matches(n) {
  if (!state.query) return true;
  const q = state.query.toLowerCase();
  return (n.title + ' ' + n.name + ' ' + n.chapter + ' ' + n.type).toLowerCase().includes(q);
}
function isVisible(n) {
  return state.active.has(n.type) && matches(n);
}

function draw() {
  raf = 0;
  const colors = {};
  TYPE_ORDER.forEach(t => { colors[t] = typeColor(t); });
  const muted = css('--muted');
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.46, 0, W * 0.5, H * 0.46, Math.max(W, H) * 0.70);
  g.addColorStop(0, '#0b1e33');
  g.addColorStop(0.52, '#071426');
  g.addColorStop(1, '#040c17');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(state.panX, state.panY);
  ctx.scale(state.zoom, state.zoom);

  stars.forEach(s => {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(170, 205, 245, ${s.a})`;
    ctx.fill();
  });

  links.forEach(l => {
    const s = l.source, t = l.target;
    if (!s || !t) return;
    if (!state.active.has(l.type)) return;
    ctx.strokeStyle = l.kind === 'group'
      ? 'rgba(120, 170, 220, .16)'
      : l.kind === 'chapter-bridge'
        ? 'rgba(120, 170, 220, .10)'
        : 'rgba(120, 170, 220, .055)';
    ctx.lineWidth = l.kind === 'group' ? 0.55 : 0.45;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
  });

  const baseR = Math.max(0.85, 1.55 / Math.sqrt(state.zoom * 0.7 + 0.3));
  nodes.forEach(n => {
    if (!isVisible(n)) return;
    const isHover = state.hover === n;
    const isSel = state.selected === n;
    const q = state.query && matches(n);
    const r = isSel ? baseR * 4 : isHover ? baseR * 2.8 : q ? baseR * 1.7 : baseR;
    if (isSel || isHover) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, r * 3.4, 0, Math.PI * 2);
      ctx.fillStyle = hexA(colors[n.type], 0.18);
      ctx.fill();
      ctx.shadowBlur = 20;
      ctx.shadowColor = colors[n.type];
    }
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isSel || isHover
      ? colors[n.type]
      : hexA(colors[n.type], q ? 1 : 0.82);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  ctx.restore();
}

function hexA(color, alpha) {
  const c = color.trim();
  if (c.startsWith('#')) {
    const h = c.slice(1);
    const full = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
    const n = parseInt(full, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  return c;
}

function requestDraw() { if (!raf) raf = requestAnimationFrame(draw); }

function renderTypeList() {
  const wrap = document.getElementById('typeList');
  wrap.innerHTML = '';
  TYPE_ORDER.forEach(type => {
    const btn = document.createElement('button');
    btn.className = 'type-row';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', state.active.has(type) ? 'true' : 'false');
    btn.innerHTML = `<span class="dot" style="--dot: var(${TYPE_META[type].color})"></span><span>${TYPE_META[type].zh}</span><b>${fmt(TYPE_COUNTS[type] || 0)}</b>`;
    btn.addEventListener('click', () => {
      if (state.active.has(type)) state.active.delete(type);
      else state.active.add(type);
      btn.setAttribute('aria-pressed', state.active.has(type) ? 'true' : 'false');
      updateVisible();
      requestDraw();
    });
    wrap.appendChild(btn);
  });
}

function updateVisible() {
  let count = 0;
  nodes.forEach(n => { n.visible = isVisible(n); if (n.visible) count++; });
  visibleCount.textContent = fmt(count);
  if (state.selected && !state.selected.visible) {
    state.selected = null;
    detail.hidden = true;
  }
}

function renderDetail() {
  if (!state.selected) {
    detail.hidden = true;
    return;
  }
  const n = state.selected;
  detail.hidden = false;
  detail.innerHTML = `
    <div class="detail-top">
      <span class="chip"><span class="dot" style="--dot: var(${TYPE_META[n.type].color})"></span>${TYPE_META[n.type].zh}</span>
      <button class="close" id="closeDetail" type="button" aria-label="关闭">×</button>
    </div>
    <h2>${escapeHtml(n.title)}</h2>
    <p class="en">${escapeHtml(n.name || '—')}</p>
    <div class="detail-meta">
      <span>类型 <b>${TYPE_META[n.type].zh} · ${n.type}</b></span>
      <span>来源 <b>${escapeHtml(n.chapter || '未标注')}</b></span>
      <span>ID <b>${escapeHtml(n.id)}</b></span>
    </div>
  `;
  document.getElementById('closeDetail').addEventListener('click', () => {
    state.selected = null;
    detail.hidden = true;
    requestDraw();
  });
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function pickNode(sx, sy) {
  const w = screenToWorld(sx, sy);
  let best = null;
  let bestD = Infinity;
  const threshold = 8 / state.zoom;
  for (const n of nodes) {
    if (!isVisible(n)) continue;
    const dx = n.x - w.x;
    const dy = n.y - w.y;
    const d = dx * dx + dy * dy;
    if (d < threshold * threshold && d < bestD) {
      bestD = d;
      best = n;
    }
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
    n.fx = n.x;
    n.fy = n.y;
    if (sim) sim.alphaTarget(0.10).restart();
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
    state.dragNode.fx = w.x;
    state.dragNode.fy = w.y;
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
    tooltip.innerHTML = `<strong>${escapeHtml(n.title)}</strong><span>${TYPE_META[n.type].zh} · ${escapeHtml(n.chapter || '')}</span>`;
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
    n.fx = null;
    n.fy = null;
    state.dragNode = null;
    if (sim) sim.alphaTarget(0);
    if (!state.moved) {
      state.selected = n;
      renderDetail();
    }
    canvas.style.cursor = 'grab';
  } else if (state.dragging) {
    state.dragging = false;
    canvas.classList.remove('dragging');
    if (!state.moved) {
      const n = pickNode(p.x, p.y);
      state.selected = n;
      renderDetail();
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
  state.zoom = Math.max(0.45, Math.min(8, state.zoom * Math.exp(-e.deltaY * 0.0012)));
  const after = screenToWorld(p.x, p.y);
  state.panX += (after.x - before.x) * state.zoom;
  state.panY += (after.y - before.y) * state.zoom;
  requestDraw();
}, { passive: false });
canvas.addEventListener('dblclick', () => resetView());

function resetView() {
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  requestDraw();
}
function zoomBy(factor) {
  const cx = W / 2, cy = H / 2;
  const before = screenToWorld(cx, cy);
  state.zoom = Math.max(0.45, Math.min(8, state.zoom * factor));
  const after = screenToWorld(cx, cy);
  state.panX += (after.x - before.x) * state.zoom;
  state.panY += (after.y - before.y) * state.zoom;
  requestDraw();
}

searchInput.addEventListener('input', () => {
  state.query = searchInput.value.trim();
  updateVisible();
  requestDraw();
});
document.getElementById('zoomIn').addEventListener('click', () => zoomBy(1.3));
document.getElementById('zoomOut').addEventListener('click', () => zoomBy(1 / 1.3));
document.getElementById('zoomReset').addEventListener('click', resetView);

window.addEventListener('resize', () => {
  resize();
  if (sim) {
    sim.force('center', d3.forceCenter(W / 2, H / 2));
    sim.force('x', d3.forceX(W / 2).strength(0.012));
    sim.force('y', d3.forceY(H / 2).strength(0.012));
    sim.alpha(0.15).restart();
  }
  requestDraw();
});
new ResizeObserver(() => { resize(); requestDraw(); }).observe(document.getElementById('stage'));

renderTypeList();
document.getElementById('statNodes').textContent = fmt(TOTAL);
document.getElementById('statLinks').textContent = fmt(links.length);
resize();
makeSimulation();
updateVisible();
requestDraw();
