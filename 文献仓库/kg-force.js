const DATA = __KG_DATA__;

const TYPE_META = {
  person: { zh: '人物', color: '--c-person' },
  family: { zh: '家族', color: '--c-family' },
  institution: { zh: '机构', color: '--c-institution' },
  'political-entity': { zh: '政治', color: '--c-political-entity' },
  civilization: { zh: '文明', color: '--c-civilization' },
  culture: { zh: '文化', color: '--c-culture' },
  place: { zh: '地点', color: '--c-place' },
  building: { zh: '建筑', color: '--c-building' },
  work: { zh: '作品', color: '--c-work' },
  publication: { zh: '出版', color: '--c-publication' },
  archive: { zh: '档案', color: '--c-archive' },
  term: { zh: '术语', color: '--c-term' },
  concept: { zh: '观念', color: '--c-concept' },
  event: { zh: '事件', color: '--c-event' },
  procedure: { zh: '工序', color: '--c-procedure' }
};
const TYPE_ORDER = Object.keys(TYPE_META);
const TYPE_COUNTS = {};
const BY_TYPE = {};
TYPE_ORDER.forEach(t => { BY_TYPE[t] = []; });
DATA.forEach(d => { TYPE_COUNTS[d.type] = (TYPE_COUNTS[d.type] || 0) + 1; BY_TYPE[d.type].push(d); });
const TOTAL = DATA.length;
const CHAPTER_COUNTS = {};
DATA.forEach(d => { CHAPTER_COUNTS[d.chapter] = (CHAPTER_COUNTS[d.chapter] || 0) + 1; });
const CHAPTERS = Object.keys(CHAPTER_COUNTS);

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

const typeHubs = TYPE_ORDER.map(type => ({
  id: 'type:' + type,
  kind: 'type',
  type,
  label: TYPE_META[type].zh,
  count: TYPE_COUNTS[type] || 0
}));
const chapterHubs = CHAPTERS.map(ch => ({
  id: 'chapter:' + ch,
  kind: 'chapter',
  chapter: ch,
  label: ch,
  count: CHAPTER_COUNTS[ch] || 0
}));

const kuNodes = DATA.map(d => ({ ...d, kind: 'ku', id: d.id }));
const nodes = [...typeHubs, ...chapterHubs, ...kuNodes];
const links = [];
kuNodes.forEach(n => {
  links.push({ source: n.id, target: 'type:' + n.type, kind: 'type', type: n.type });
});
const chapterTypeCounts = {};
kuNodes.forEach(n => {
  const key = n.chapter + '|' + n.type;
  chapterTypeCounts[key] = (chapterTypeCounts[key] || 0) + 1;
});
CHAPTERS.forEach(ch => {
  TYPE_ORDER.forEach(type => {
    const count = chapterTypeCounts[ch + '|' + type] || 0;
    if (count > 0) {
      links.push({ source: 'chapter:' + ch, target: 'type:' + type, kind: 'chapter', weight: count });
    }
  });
});

let W = 0, H = 0, DPR = 1;
let raf = 0;
let sim = null;
let stars = [];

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
}

function makeStars() {
  stars = [];
  const count = Math.min(1000, Math.max(260, Math.round((W * H) / 620)));
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rnd(i + 11) * W,
      y: rnd(i + 5000) * H,
      r: 0.25 + rnd(i + 9000) * 1.15,
      a: 0.14 + rnd(i + 13000) * 0.62
    });
  }
}

function initPositions() {
  const cx = W / 2, cy = H / 2;
  const R = Math.min(W, H) * 0.20;
  typeHubs.forEach((h, i) => {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / typeHubs.length);
    h.x = cx + Math.cos(a) * R;
    h.y = cy + Math.sin(a) * R;
  });
  chapterHubs.forEach((h, i) => {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / chapterHubs.length) + 0.15;
    h.x = cx + Math.cos(a) * R * 0.55;
    h.y = cy + Math.sin(a) * R * 0.55;
  });
  const typeIndex = {};
  typeHubs.forEach((h, i) => { typeIndex[h.type] = h; });
  kuNodes.forEach((n, i) => {
    const hub = typeIndex[n.type];
    const a = rnd(i) * Math.PI * 2;
    const r = 16 + rnd(i + 7000) * 85;
    n.x = hub.x + Math.cos(a) * r;
    n.y = hub.y + Math.sin(a) * r;
  });
}

function makeSimulation() {
  sim = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id)
      .distance(l => l.kind === 'type' ? 19 : 110)
      .strength(l => l.kind === 'type' ? 0.48 : 0.04))
    .force('charge', d3.forceManyBody().strength(d =>
      d.kind === 'type' ? -80 : d.kind === 'chapter' ? -55 : -1.2))
    .force('collide', d3.forceCollide(d =>
      d.kind === 'type' ? 15 : d.kind === 'chapter' ? 8 : 1.15))
    .force('center', d3.forceCenter(W / 2, H / 2))
    .force('x', d3.forceX(W / 2).strength(0.04))
    .force('y', d3.forceY(H / 2).strength(0.04))
    .force('bounds', () => {
      nodes.forEach(d => {
        const pad = d.kind === 'type' ? 46 : 18;
        d.x = Math.max(pad, Math.min(W - pad, d.x));
        d.y = Math.max(pad, Math.min(H - pad, d.y));
      });
    })
    .alphaDecay(0.04)
    .velocityDecay(0.36)
    .stop();
  for (let i = 0; i < 150; i++) sim.tick();
  sim.alpha(0.22).restart();
  sim.on('tick', requestDraw);
}

function worldToScreen(x, y) {
  return { x: x * state.zoom + state.panX, y: y * state.zoom + state.panY };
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
  if (n.kind !== 'ku') return true;
  return state.active.has(n.type) && matches(n);
}

function draw() {
  raf = 0;
  const panel = css('--panel');
  const ink = css('--ink');
  const muted = css('--muted');
  const line = css('--line');
  const colors = {};
  TYPE_ORDER.forEach(t => { colors[t] = typeColor(t); });
  ctx.clearRect(0, 0, W, H);
  const space = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, Math.max(W, H) * 0.72);
  space.addColorStop(0, '#0b1830');
  space.addColorStop(0.48, '#060c17');
  space.addColorStop(1, '#02040a');
  ctx.fillStyle = space;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(state.panX, state.panY);
  ctx.scale(state.zoom, state.zoom);

  // star field
  stars.forEach(s => {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(186, 220, 255, ${s.a})`;
    ctx.fill();
  });

  // links
  links.forEach(l => {
    const s = l.source, t = l.target;
    if (!s || !t) return;
    if (l.kind === 'type' && !state.active.has(l.type)) return;
    if (l.kind === 'type') {
      ctx.strokeStyle = hexA(colors[l.type], 0.11);
      ctx.lineWidth = 0.6;
    } else {
      ctx.strokeStyle = hexA('#6fa8ff', 0.06);
      ctx.lineWidth = 0.55;
    }
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
  });

  // KU nodes
  const baseR = Math.max(0.9, 1.55 / Math.sqrt(state.zoom * 0.7 + 0.3));
  kuNodes.forEach(n => {
    if (!isVisible(n)) return;
    const isHover = state.hover === n;
    const isSel = state.selected === n;
    const q = state.query && matches(n);
    const r = isSel ? baseR * 3.6 : isHover ? baseR * 2.5 : q ? baseR * 1.7 : baseR;
    ctx.beginPath();
    ctx.arc(n.x, n.y, Math.max(r * 2.6, 2.4), 0, Math.PI * 2);
    ctx.fillStyle = hexA(colors[n.type], isSel || isHover ? 0.22 : 0.08);
    ctx.fill();
    ctx.shadowBlur = isSel || isHover ? 18 : 0;
    ctx.shadowColor = colors[n.type];
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fillStyle = hexA(colors[n.type], isSel || isHover ? 1 : q ? 0.98 : 0.86);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (isSel) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = colors[n.type];
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  });

  // chapter hubs
  chapterHubs.forEach(h => {
    ctx.beginPath();
    ctx.arc(h.x, h.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = hexA(muted, 0.26);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(h.x, h.y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = hexA(muted, 0.18);
    ctx.lineWidth = 0.7;
    ctx.stroke();
    if (state.zoom > 1.15) {
      ctx.font = '8px "IBM Plex Mono", monospace';
      ctx.fillStyle = hexA(muted, 0.75);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(h.label, h.x + 10, h.y);
    }
  });

  // type hubs
  typeHubs.forEach(h => {
    const active = state.active.has(h.type);
    const c = colors[h.type];
    ctx.shadowBlur = active ? 22 : 0;
    ctx.shadowColor = c;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = hexA(c, active ? 0.32 : 0.08);
    ctx.fill();
    ctx.strokeStyle = hexA(c, active ? 0.95 : 0.20);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.shadowBlur = 0;
    const label = h.label + ' ' + fmt(h.count);
    ctx.font = '600 10px "IBM Plex Sans", sans-serif';
    const tw = ctx.measureText(label).width;
    const bx = h.x - tw / 2 - 6;
    const by = h.y - 34;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw + 12, 18, 3);
    ctx.fillStyle = hexA(panel, 0.94);
    ctx.fill();
    ctx.strokeStyle = hexA(c, active ? 0.38 : 0.12);
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.fillStyle = active ? ink : hexA(ink, 0.3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, h.x, by + 9);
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

function requestDraw() {
  if (!raf) raf = requestAnimationFrame(draw);
}

function renderTypeList() {
  const wrap = document.getElementById('typeList');
  wrap.innerHTML = '';
  TYPE_ORDER.forEach(type => {
    const btn = document.createElement('button');
    btn.className = 'type-btn';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', state.active.has(type) ? 'true' : 'false');
    btn.dataset.type = type;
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
  kuNodes.forEach(n => {
    n.visible = isVisible(n);
    if (n.visible) count++;
  });
  visibleCount.textContent = fmt(count);
  if (state.selected && !state.selected.visible) {
    state.selected = null;
    renderDetail();
  }
}

function renderDetail() {
  if (!state.selected) {
    const chapters = Object.entries(CHAPTER_COUNTS).sort((a, b) => b[1] - a[1]).slice(0, 6);
    detail.innerHTML = `
      <div class="detail-head"><span class="label">网络说明</span><span class="label">Force atlas</span></div>
      <span style="display:block;font-family:var(--display);font-size:42px;line-height:1;margin-bottom:8px;color:var(--ink)">${fmt(TOTAL)}</span>
      <p class="empty">条候选构成力导向网络。颜色表示十五类，连线表示类型归属与来源章归属；拖拽节点可调整布局。</p>
      <div class="chapter-list">
        ${chapters.map(([name, n]) => `<div class="chapter-row"><span>${name}</span><b>${fmt(n)}</b></div>`).join('')}
      </div>
      <div class="meta"><div class="meta-row"><dt>数据</dt><dd>蒸馏队列.csv · 3,291 条</dd></div><div class="meta-row"><dt>分类</dt><dd>15 类知识元体系</dd></div></div>
    `;
    return;
  }
  const n = state.selected;
  detail.innerHTML = `
    <div class="detail-head"><span class="label">选中节点</span><button class="text-btn" id="clearSel" type="button">清除</button></div>
    <span class="chip"><span class="dot" style="--dot: var(${TYPE_META[n.type].color})"></span>${TYPE_META[n.type].zh} · ${n.type}</span>
    <h2>${escapeHtml(n.title)}</h2>
    <p class="en">${escapeHtml(n.name || '—')}</p>
    <div class="meta">
      <div class="meta-row"><dt>类型</dt><dd>${TYPE_META[n.type].zh} · ${n.type}</dd></div>
      <div class="meta-row"><dt>来源</dt><dd>${escapeHtml(n.chapter || '未标注')}</dd></div>
      <div class="meta-row"><dt>ID</dt><dd>${escapeHtml(n.id)}</dd></div>
    </div>
  `;
  document.getElementById('clearSel').addEventListener('click', () => {
    state.selected = null;
    renderDetail();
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
  const threshold = 11 / state.zoom;
  for (const n of nodes) {
    if (n.kind === 'ku' && !isVisible(n)) continue;
    const dx = n.x - w.x;
    const dy = n.y - w.y;
    const d = dx * dx + dy * dy;
    const t = n.kind === 'ku' ? threshold : threshold + 8;
    if (d < t * t && d < bestD) {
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
    if (sim) sim.alphaTarget(0.12).restart();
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
    tooltip.innerHTML = n.kind === 'ku'
      ? `<strong>${escapeHtml(n.title)}</strong><span>${TYPE_META[n.type].zh} · ${escapeHtml(n.chapter || '')}</span>`
      : n.kind === 'chapter'
        ? `<strong>${escapeHtml(n.label)}</strong><span>来源章 · ${fmt(n.count)} 条</span>`
        : `<strong>${escapeHtml(n.label)}</strong><span>类型核心 · ${fmt(n.count)} 条</span>`;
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
  const factor = Math.exp(-e.deltaY * 0.0012);
  state.zoom = Math.max(0.55, Math.min(6, state.zoom * factor));
  const after = screenToWorld(p.x, p.y);
  state.panX += (after.x - before.x) * state.zoom;
  state.panY += (after.y - before.y) * state.zoom;
  requestDraw();
}, { passive: false });
canvas.addEventListener('dblclick', () => {
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  requestDraw();
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value.trim();
  updateVisible();
  requestDraw();
});
document.getElementById('allBtn').addEventListener('click', () => {
  TYPE_ORDER.forEach(t => state.active.add(t));
  document.querySelectorAll('.type-btn').forEach(b => b.setAttribute('aria-pressed', 'true'));
  searchInput.value = '';
  state.query = '';
  updateVisible();
  requestDraw();
});

window.addEventListener('resize', () => {
  resize();
  if (sim) {
    sim.force('center', d3.forceCenter(W / 2, H / 2));
    sim.force('x', d3.forceX(W / 2).strength(0.022));
    sim.force('y', d3.forceY(H / 2).strength(0.022));
    sim.alpha(0.18).restart();
  }
  requestDraw();
});
new ResizeObserver(() => {
  resize();
  requestDraw();
}).observe(canvas.parentElement);

const mo = new MutationObserver(() => requestDraw());
mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', requestDraw);
}

renderTypeList();
resize();
initPositions();
makeSimulation();
updateVisible();
renderDetail();
requestDraw();
