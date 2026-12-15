// @ts-nocheck
/* Animated SVG figures for the Demand-First Expert Loading post. Plain DOM code: call it once the figure markup is on the page.
   It returns a function that stops the animation and clears what it drew. The helpers up to `scrubber` are the same
   as in ../cold-starts/draw.ts, and `routing` and `tokenBar` are the same as in ../paged-experts/draw.ts. */
export function mountDemandFirstFigures() {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mod = (a, n) => ((a % n) + n) % n, clamp = v => Math.max(0, Math.min(1, v)), ease = p => p * p * (3 - 2 * p);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON_PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="2.6" height="9" rx="0.8" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx="0.8" fill="currentColor"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L3.9 1.1a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>';

  const ICON_REPLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.3 6a3.7 3.7 0 1 0 1.1-2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M2.6 1.4v2.4H5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_MAX = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.2 1.5h3.3v3.3M4.8 10.5H1.5V7.2M10.5 1.5 7 5M1.5 10.5 5 7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_MIN = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M10.5 4.8H7.2V1.5M1.5 7.2h3.3v3.3M7.2 4.8 10.8 1.2M4.8 7.2 1.2 10.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Bigger view: the figure floats over a dimmed page, sized to fit the window.
  let open = null;
  const backdrop = document.createElement('div');
  backdrop.className = 'csf-backdrop'; backdrop.hidden = true;
  document.querySelector('.csf')?.appendChild(backdrop);
  const fit = () => {
    if (!open) return;
    const vb = open.fig.querySelector('svg[id^="fig-"]').viewBox.baseVal;
    const chrome = open.fig.offsetHeight - open.fig.querySelector('svg[id^="fig-"]').getBoundingClientRect().height;
    const w = Math.min(1240, window.innerWidth * 0.96, (window.innerHeight * 0.94 - chrome) * vb.width / vb.height);
    open.fig.style.width = `${Math.round(w)}px`;
  };
  const setMax = (fig, btn, on) => {
    if (on) {
      if (open) setMax(open.fig, open.btn, false);
      const ph = document.createElement('div'); ph.style.height = `${fig.offsetHeight}px`; ph.className = 'csf-ph';
      fig.after(ph); open = { fig, btn, ph };
      fig.classList.add('is-max'); backdrop.hidden = false; document.documentElement.style.overflow = 'hidden';
      fit(); fit();
    } else if (open && open.fig === fig) {
      fig.classList.remove('is-max'); fig.style.width = ''; open.ph.remove(); open = null;
      backdrop.hidden = true; document.documentElement.style.overflow = '';
    }
    btn.innerHTML = on ? ICON_MIN : ICON_MAX;
    btn.setAttribute('aria-label', on ? 'Close the bigger view' : 'Open in a bigger view');
    btn.setAttribute('aria-expanded', String(on));
  };
  const closeOpen = () => { if (open) setMax(open.fig, open.btn, false); };
  const onKey = e => { if (e.key === 'Escape') closeOpen(); };
  backdrop.addEventListener('click', closeOpen);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', fit);

  // Speed slider, replay, play/pause and bigger view, the same for every figure.
  function controls(id, f) {
    const host = document.querySelector(`[data-fig="${id}"]`);
    host.innerHTML = `<label class="spd"><span class="spd-l">Speed</span><input type="range" min="0.1" max="1" step="0.05" value="${f.speed}" aria-label="Animation speed"></label><button type="button" class="pp rp" aria-label="Replay from the start">${ICON_REPLAY}</button><button type="button" class="pp pl"></button><button type="button" class="pp mx"></button>`;
    const spd = host.querySelector('input'), btn = host.querySelector('.pl');
    const label = () => { btn.innerHTML = f.playing ? ICON_PAUSE : ICON_PLAY; btn.setAttribute('aria-label', f.playing ? 'Pause' : 'Play'); };
    btn.addEventListener('click', () => { f.playing = !f.playing; label(); });
    spd.addEventListener('input', () => { f.speed = Number(spd.value); });
    const mx = host.querySelector('.mx'), fig = host.closest('figure');
    setMax(fig, mx, false);
    mx.addEventListener('click', () => setMax(fig, mx, !fig.classList.contains('is-max')));
    host.querySelector('.rp').addEventListener('click', () => { f.t = 0; f.draw(0); f.playing = true; label(); });
    label();
    return label;
  }
  // Drag (or arrow keys) on a strip of the figure to scrub through time.
  function scrubber(svg, f, box, T, toLocal, fromLocal, draw, label) {
    const hit = el('rect', { ...box, rx: 6, class: 'hit', tabindex: 0, role: 'slider', 'aria-label': 'Timeline: drag to scrub through the animation', 'aria-valuemin': 0, 'aria-valuemax': T.toFixed(1) }, svg);
    const toT = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return toLocal(pt.matrixTransform(svg.getScreenCTM().inverse()).x); };
    let held = false, was = false;
    const set = t => { f.t = Math.max(0, Math.min(T - 0.001, t)); draw(f.t); hit.setAttribute('aria-valuenow', f.t.toFixed(1)); };
    hit.addEventListener('pointerdown', e => { held = true; was = f.playing; f.playing = false; label(); hit.setPointerCapture(e.pointerId); set(toT(e)); e.preventDefault(); });
    hit.addEventListener('pointermove', e => { if (held) set(toT(e)); });
    const up = () => { if (held) { held = false; f.playing = was; label(); } };
    hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up);
    hit.addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; f.playing = false; label(); set(fromLocal(f.t, e.key === 'ArrowRight' ? 1 : -1, e.shiftKey)); e.preventDefault(); });
  }


  /* ---------------- Shared: one layer's routing, simulated ---------------- */
  // The routing below is an illustration, not a trace of the model: experts get a skewed popularity and a token
  // tends to come back to the experts the last few tokens used.
  const E = 384, TOPK = 6, KRES = 157;
  function routing(seed, nTok) {
    const r = rng(seed);
    const order = Array.from({ length: E }, (_, i) => i);
    for (let i = E - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    const base = new Array(E);
    order.forEach((e, rank) => { base[e] = 1 / Math.pow(rank + 4, 1.05); });
    const recent = new Array(E).fill(0), picks = [];
    for (let t = 0; t < nTok; t++) {
      const chosen = [];
      for (let k = 0; k < TOPK; k++) {
        let tot = 0;
        for (let e = 0; e < E; e++) if (!chosen.includes(e)) tot += base[e] * (1 + 6 * recent[e]);
        let x = r() * tot, pick = -1;
        for (let e = 0; e < E; e++) { if (chosen.includes(e)) continue; pick = e; x -= base[e] * (1 + 6 * recent[e]); if (x <= 0) break; }
        chosen.push(pick);
      }
      picks.push(chosen);
      for (let e = 0; e < E; e++) recent[e] *= 0.7;
      chosen.forEach(e => { recent[e] = 1; });
    }
    return { picks, order };
  }
  // A strip with one segment per token: it fills as the animation runs and scrubs when dragged.
  function tokenBar(svg, y, n, x0, w) {
    const segW = w / n, segs = [];
    el('text', { x: 20, y: y + 10, class: 'cap' }, svg, 'TOKEN');
    for (let i = 0; i < n; i++) {
      el('rect', { x: x0 + i * segW + 1, y, width: segW - 2, height: 12, rx: 2, class: 'track' }, svg);
      segs.push(el('rect', { x: x0 + i * segW + 1, y, width: 0, height: 12, rx: 2, class: 'fillc' }, svg));
    }
    return { segW, fill: (k, u) => segs.forEach((s, i) => s.setAttribute('width', Math.max(0, (segW - 2) * (i < k ? 1 : i === k ? u : 0)))) };
  }

  /* ---------------- Figure 1: the memory tiers, and a full load climbing them ---------------- */
  function loadFigure(svg) {
    // The cold start measured for the last post (the product app's start of 2026-12-13, seconds per phase from the
    // engine's own log lines; the same numbers as that post's last figure). The 52 GiB of the last beat is run m4.
    // Sizes are to scale (K px per GiB). Speeds are the published ones: volume 1 to 4 GiB/s (last post), PCIe about
    // 52.8 GB/s and HBM 4.8 TB/s on an H200.
    const PH = [
      { id: 'init', d: 67, label: 'Starting the container and the engine', note: 'Nothing is in host or GPU memory yet' },
      { id: 'dense', d: 120, label: 'Reading the dense weights', note: 'About 18 GiB, through host memory to the GPU' },
      { id: 'engram', d: 152, label: 'Reading the Engram tables', note: '189 GiB of lookup rows, into host memory' },
      { id: 'experts', d: 351, label: 'Reading the experts', note: '269 GiB into host memory, and a cache of them on the GPU' },
      { id: 'init', d: 43, label: 'Capturing the decode graph', note: 'All 476 GiB are where they need to be' },
    ];
    let acc = 0; PH.forEach(p => { p.a = acc; acc += p.d; p.b = acc; });
    const SIM = acc, T1 = 9.5, T = 15.5, X0 = 20, W = 720;
    const K = 0.4, CW = 196, PAD = 10, IW = CW - 2 * PAD, BASE = 318;
    const COL = { s: 20, h: 282, g: 544 };
    const H = { ex: 269 * K, en: 189 * K, de: 18 * K, gc: 110 * K };
    // boxes: the volume holds the whole model, host memory is 560 GiB, an H200 has 141 GB (131 GiB) of HBM
    const box = (x, gib, name, sub, speed) => {
      const h = gib * K + 6;
      el('rect', { x, y: BASE - h, width: CW, height: h, rx: 9, class: 'box' }, svg);
      el('text', { x, y: 22, class: 'cap' }, svg, name);
      el('text', { x, y: 40, 'font-size': 12.5, class: 't-mut' }, svg, sub);
      el('text', { x, y: 56, 'font-size': 12.5, class: 't-2' }, svg, speed);
    };
    box(COL.s, 590, 'NETWORK STORAGE', "The model's volume, holds it all", 'Read at 1 to 4 GiB/s');
    box(COL.h, 560, 'HOST MEMORY', '560 GiB of DRAM', 'Read by the GPU at about 53 GB/s');
    box(COL.g, 131, 'GPU MEMORY', '141 GB of HBM on an H200', 'Read by the chip at 4.8 TB/s');
    // the expert grid: 48 tiles for 269 GiB, 8 across and 6 up
    const GC = 8, GR = 6, gp = IW / GC, gq = H.ex / GR;
    const tiles = (x, parent) => { const out = []; for (let i = 0; i < GC * GR; i++) { const c = i % GC, r = Math.floor(i / GC); out.push(el('rect', { x: (x + PAD + c * gp + 1).toFixed(2), y: (BASE - 3 - (r + 1) * gq + 1).toFixed(2), width: (gp - 2).toFixed(2), height: (gq - 2).toFixed(2), rx: 2.5, class: 'fillc' }, parent)); } return out; };
    const yEx = BASE - 3 - H.ex, yEn = yEx - H.en, yDe = yEn - H.de;
    // storage: the whole model, always there
    tiles(COL.s, svg).forEach(t => t.setAttribute('fill-opacity', 0.32));
    el('rect', { x: COL.s + PAD, y: yEn + 1, width: IW, height: H.en - 2, rx: 3, class: 'layer', 'fill-opacity': 0.3 }, svg);
    el('rect', { x: COL.s + PAD, y: yDe, width: IW, height: H.de - 1, rx: 2, class: 'layer' }, svg);
    // a label on a small paper-coloured pill, so it reads over the tiles
    const lab = (x, y, txt) => {
      const pill = el('rect', { y: y - 13.5, height: 19, rx: 9.5, style: 'fill:var(--paper)', 'fill-opacity': 0.92 }, svg);
      const t = el('text', { x: x + CW / 2, y, 'font-size': 12.5, 'font-weight': 600, class: 't-ink', 'text-anchor': 'middle' }, svg, '');
      const set = v => { if (t.textContent === v) return; t.textContent = v; const w = v ? v.length * 6.9 + 18 : 0; pill.setAttribute('width', w); pill.setAttribute('x', x + CW / 2 - w / 2); };
      set(txt); return { set };
    };
    lab(COL.s, yEx + H.ex / 2 + 4, 'Experts · 269 GiB'); lab(COL.s, yEn + H.en / 2 + 4, 'Engram tables · 189 GiB');
    el('text', { x: COL.s + CW / 2, y: yDe - 6, 'font-size': 12, class: 't-mut', 'text-anchor': 'middle' }, svg, 'The rest · 18 GiB');
    // host memory: pinned and empty at first, filled as the engine reads
    el('rect', { x: COL.h + PAD, y: yEx, width: IW, height: H.ex, rx: 3, class: 'track' }, svg);
    el('rect', { x: COL.h + PAD, y: yEn + 1, width: IW, height: H.en - 2, rx: 3, class: 'track' }, svg);
    const hTiles = tiles(COL.h, svg);
    const hEn = el('rect', { x: COL.h + PAD, y: yEn + 1, width: IW, height: 0, rx: 3, class: 'layer', 'fill-opacity': 0.3 }, svg);
    const hLabEx = lab(COL.h, yEx + H.ex / 2 + 4, ''), hLabEn = lab(COL.h, yEn + H.en / 2 + 4, '');
    // GPU memory: the dense part and the expert cache (157 of 384 experts in each layer)
    const gY = BASE - 3;
    el('rect', { x: COL.g + PAD, y: gY - H.de - H.gc, width: IW, height: H.gc + H.de, rx: 3, class: 'track' }, svg);
    const gDe = el('rect', { x: COL.g + PAD, y: gY, width: IW, height: 0, rx: 2, class: 'layer' }, svg);
    const gEx = el('rect', { x: COL.g + PAD, y: gY - H.de, width: IW, height: 0, rx: 3, class: 'fillc' }, svg);
    const gLab = lab(COL.g, gY - H.de - H.gc / 2 + 4, '');
    el('text', { x: COL.g + CW / 2, y: BASE + 18, 'font-size': 12, class: 't-mut', 'text-anchor': 'middle' }, svg, 'The rest · 18 GiB');
    // the two links, each a dashed line that runs while bytes cross it
    const LY = BASE - 30;
    const link = (x1, x2, txt) => { el('text', { x: (x1 + x2) / 2, y: LY - 10, class: 'cap', 'text-anchor': 'middle' }, svg, txt); return el('line', { x1: x1 + 6, y1: LY, x2: x2 - 6, y2: LY, class: 'rd' }, svg); };
    const w1 = link(COL.s + CW, COL.h, 'VOLUME'), w2 = link(COL.h + CW, COL.g, 'PCIe');
    // status, the request's wait, and the time axis
    const big = el('text', { x: X0, y: BASE + 46, 'font-size': 14.5, 'font-weight': 600, class: 't-ink' }, svg, '');
    const note = el('text', { x: X0, y: BASE + 64, 'font-size': 12.5, class: 't-mut' }, svg, '');
    const wait = el('text', { x: X0 + W, y: BASE + 46, class: 'mono t-ink', 'font-size': 11.5, 'text-anchor': 'end' }, svg, '');
    const AY = BASE + 96, AMAX = SIM, xAt = s => X0 + Math.min(s, AMAX) / AMAX * W;
    el('line', { x1: X0, y1: AY, x2: X0 + W, y2: AY, stroke: 'var(--hair)', 'stroke-width': 1 }, svg);
    for (let m = 0; m * 60 <= AMAX; m++) {
      el('line', { x1: xAt(m * 60), y1: AY, x2: xAt(m * 60), y2: AY + 5, stroke: 'var(--hair)', 'stroke-width': 1 }, svg);
      if (m % 2 === 0) el('text', { x: xAt(m * 60), y: AY + 19, class: 'mono t-mut', 'font-size': 10.5, 'text-anchor': m === 0 ? 'start' : 'middle' }, svg, m === 0 ? '0 min' : String(m));
    }
    const prog = el('line', { x1: X0, y1: AY, x2: X0, y2: AY, stroke: 'var(--ours)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
    const knob = el('circle', { cx: X0, cy: AY, r: 4.5, class: 'knob' }, svg);
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    // what the first token read, for the last beat: 6 of the 48 tiles (13%), the dense part and a few Engram rows
    const HOT = new Set([2, 13, 19, 28, 34, 45]);
    const sliver = el('rect', { x: COL.h + PAD + 40, y: yEn + 1, width: 3, height: H.en - 2, rx: 1, class: 'layer', opacity: 0 }, svg);
    function draw(t) {
      const s = Math.min(SIM, t / T1 * SIM), done = s >= SIM;
      const frac = id => { const p = PH.find(q => q.id === id); return clamp((s - p.a) / p.d); };
      const fe = frac('experts'), fn = frac('engram'), fd = frac('dense');
      const r = ease(clamp((t - T1 - 1.6) / 1.2));
      const nEx = Math.floor(fe * GC * GR + 1e-6);
      hTiles.forEach((tl, i) => tl.setAttribute('fill-opacity', i < nEx ? (HOT.has(i) ? 1 : 1 - 0.82 * r).toFixed(2) : 0));
      hEn.setAttribute('height', ((H.en - 2) * fn).toFixed(1)); hEn.setAttribute('y', (yEn + 1 + (H.en - 2) * (1 - fn)).toFixed(1));
      hEn.setAttribute('fill-opacity', (0.3 - 0.2 * r).toFixed(2)); sliver.setAttribute('opacity', r.toFixed(2));
      gDe.setAttribute('height', (H.de * fd).toFixed(1)); gDe.setAttribute('y', (gY - H.de * fd).toFixed(1));
      gEx.setAttribute('height', (H.gc * fe).toFixed(1)); gEx.setAttribute('y', (gY - H.de - H.gc * fe).toFixed(1));
      gEx.setAttribute('fill-opacity', (0.85 - 0.5 * r).toFixed(2));
      hLabEx.set(fe > 0.45 ? 'Experts' : ''); hLabEn.set(fn > 0.6 ? 'Engram tables' : '');
      gLab.set(fe > 0.6 ? 'Expert cache · 110 GiB' : '');
      const cur = PH.find(p => s < p.b) || PH[PH.length - 1];
      const on1 = !done && cur.id !== 'init', on2 = !done && (cur.id === 'dense' || cur.id === 'experts');
      // bytes crawl over the volume link and race over PCIe
      w1.setAttribute('stroke-opacity', on1 ? 0.95 : 0.25); if (on1) w1.setAttribute('stroke-dashoffset', (-t * 14).toFixed(1));
      w2.setAttribute('stroke-opacity', on2 ? 0.95 : 0.25); if (on2) w2.setAttribute('stroke-dashoffset', (-t * 90).toFixed(1));
      const gib = Math.round(18 * fd + 189 * fn + 269 * fe);
      wait.textContent = r > 0.5 ? 'READ BY THE FIRST TOKEN · 52 OF 476 GiB' : done ? `FIRST TOKEN AFTER ${fmt(SIM)}` : `IN MEMORY ${gib} OF 476 GiB · A REQUEST HAS WAITED ${fmt(s)}`;
      big.textContent = r > 0.5 ? 'The first token read 52 GiB of it' : done ? 'First token after 12 minutes' : cur.label;
      note.textContent = r > 0.5 ? '13% of the experts, the dense part and a few Engram rows' : done ? 'The request waited for all 476 GiB to climb out of storage' : cur.note;
      const x = xAt(s); prog.setAttribute('x2', x.toFixed(1)); knob.setAttribute('cx', x.toFixed(1));
    }
    const f = { t: reduce ? T - 0.5 : 0, playing: !reduce, speed: 0.5, T, rate: 1.5, draw };
    const label = controls('load', f);
    scrubber(svg, f, { x: X0 - 6, y: AY - 12, width: W + 12, height: 36 }, T, x => { const u = clamp((x - X0) / W); return u >= 0.995 ? T - 0.01 : u * T1; }, (t, dir, bigStep) => t + dir * (bigStep ? 1 : 0.15), draw, label);
    return f;
  }

  /* ---------------- Figure 2: how much of the model an answer reads ---------------- */
  function touchFigure(svg) {
    // Run m4, 2026-12-14: the background fill is off, so host memory holds only the experts that requests were
    // routed to. Each point is [tokens written in that answer, distinct experts in host memory]. The counts are
    // measured; which squares light up is an illustration.
    const ANS = [
      { name: 'first', n: 1500, pts: [[1, 1973], [2, 2015], [5, 2173], [10, 2374], [20, 3152], [50, 4346], [100, 5562], [200, 6663], [1250, 10794], [1500, 11132]] },
      { name: 'second', n: 1095, pts: [[1, 11422], [10, 11422], [200, 11998], [500, 12379], [1094, 12738], [1095, 12738]] },
      { name: 'third', n: 964, pts: [[1, 12798], [300, 13173], [947, 13425], [964, 13425]] },
    ];
    ANS.forEach((a, i) => { a.pts.unshift([0, i ? ANS[i - 1].pts[ANS[i - 1].pts.length - 1][1] : 0]); });
    const valAt = (a, n) => { const P = ANS[a].pts; for (let i = 1; i < P.length; i++) if (n <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (n - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
    // the animation's five stretches: [seconds, label, answer, from token, to token]
    const SEG = [[2.2, 'First token', 0, 0, 1], [3.2, '100 tokens', 0, 1, 100], [3.6, '1,500 tokens', 0, 100, 1500], [2.6, 'A second answer', 1, 0, 1095], [2.6, 'A third answer', 2, 0, 964]]
      .map(([d, name, ans, a, b]) => ({ d, name, ans, a, b }));
    let acc = 0; SEG.forEach(s => { s.t0 = acc; acc += s.d; });
    const RUN = acc, T = RUN + 1.6, ALL = 15360, GIB = 17.9 / 1024, COLS = 96, ROWS = 40, NC = COLS * ROWS;
    // where the answer is at time t: which answer, how many tokens of it, how many experts read
    const at = t => {
      const tt = Math.max(0, Math.min(RUN - 1e-6, t)), s = SEG.find(q => tt < q.t0 + q.d), u = (tt - s.t0) / s.d;
      const n = s.a + (s.b - s.a) * (s === SEG[0] ? ease(clamp((u - 0.2) / 0.5)) : u);
      return { s, n, v: valAt(s.ans, n) };
    };
    // one square stands for 4 experts; they light up in a fixed shuffled order
    const r = rng(7), order = Array.from({ length: NC }, (_, i) => i);
    for (let i = NC - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    const GX = 20, GY = 108, P = 7.5, C = 6;
    el('text', { x: GX, y: GY - 12, class: 'cap' }, svg, 'ALL 15,360 EXPERTS · ONE ROW PER LAYER · ONE SQUARE IS 4 EXPERTS');
    const rank = new Int32Array(NC), cells = new Array(NC), state = new Int8Array(NC).fill(-1);
    order.forEach((c, k) => { rank[c] = k; });
    for (let c = 0; c < NC; c++) cells[c] = el('rect', { x: (GX + (c % COLS) * P).toFixed(1), y: (GY + Math.floor(c / COLS) * P).toFixed(1), width: C, height: C, rx: 1.4 }, svg);
    const RX = 250;
    el('text', { x: GX, y: 18, class: 'cap' }, svg, 'TOKENS WRITTEN');
    const tokBig = el('text', { x: GX, y: 50, 'font-size': 26, 'font-weight': 600, class: 't-ink' }, svg, '');
    const tokSub = el('text', { x: GX, y: 69, 'font-size': 12.5, class: 't-mut' }, svg, '');
    el('text', { x: RX, y: 18, class: 'cap' }, svg, 'EXPERTS READ SO FAR');
    const pctBig = el('text', { x: RX, y: 50, 'font-size': 26, 'font-weight': 600, class: 't-ink' }, svg, '');
    const pctSub = el('text', { x: RX, y: 69, 'font-size': 12.5, class: 't-mut' }, svg, '');
    const SY = GY + ROWS * P + 22, sx0 = 20, sw = 720, bars = SEG.map(s => {
      const x = sx0 + s.t0 / RUN * sw, w = s.d / RUN * sw;
      el('rect', { x: x + 1, y: SY, width: w - 2, height: 12, rx: 2, class: 'track' }, svg);
      el('text', { x: x + w / 2, y: SY + 28, class: 'mono t-mut', 'font-size': 10, 'text-anchor': 'middle' }, svg, s.name);
      return { s, w: w - 2, r: el('rect', { x: x + 1, y: SY, width: 0, height: 12, rx: 2, class: 'fillc' }, svg) };
    });
    const LEVELS = 6, FRESH = 0.7;
    function draw(t) {
      const now = at(t), before = at(t - FRESH), lit = now.v / ALL * NC, old = t < FRESH ? 0 : Math.min(lit, before.v / ALL * NC);
      for (let c = 0; c < NC; c++) {
        const k = rank[c];
        // 0 not read, 1 read a while ago, 2.. read just now (the newest are the strongest)
        const st = k >= lit ? 0 : k < old ? 1 : 2 + Math.min(LEVELS - 1, Math.floor((k - old) / Math.max(1, lit - old) * LEVELS));
        if (st === state[c]) continue;
        state[c] = st;
        cells[c].setAttribute('class', st ? 'fillc' : 'track');
        cells[c].setAttribute('fill-opacity', st === 0 ? 1 : st === 1 ? 0.5 : (0.58 + 0.42 * (st - 1) / LEVELS).toFixed(2));
      }
      const shown = now.n < 1 ? Math.round(now.v) : now.v >= ANS[now.s.ans].pts[ANS[now.s.ans].pts.length - 1][1] ? Math.round(now.v) : Math.round(now.v / 10) * 10;
      tokBig.textContent = now.n < 1 ? '0' : Math.round(now.n).toLocaleString('en-US');
      tokSub.textContent = `of the ${ANS[now.s.ans].name} answer`;
      pctBig.textContent = `${Math.round(now.v / ALL * 100)}%`;
      pctSub.textContent = `${shown.toLocaleString('en-US')} of 15,360 experts · ${Math.round(now.v * GIB)} of 269 GiB`;
      bars.forEach(b => b.r.setAttribute('width', Math.max(0, b.w * clamp((t - b.s.t0) / b.s.d)).toFixed(1)));
    }
    const f = { t: reduce ? SEG[2].t0 - 0.01 : 0, playing: !reduce, speed: 0.5, T, rate: 1.5, draw };
    const label = controls('touch', f);
    scrubber(svg, f, { x: sx0 - 6, y: SY - 8, width: sw + 12, height: 42 }, T, x => clamp((x - sx0) / sw) * (RUN - 0.001), (t, dir, bigStep) => t + dir * (bigStep ? 1 : 0.15), draw, label);
    return f;
  }

  /* ---------------- Figure 3: host memory as a cache of the storage volume ---------------- */
  // One layer, drawn as an illustration: the fill speed and the routing are not a trace of the model.
  function tiersFigure(svg) {
    const N = 30, TOK = 1.0, T = N * TOK, R = routing(11, N);
    const F0 = 0.16 * E, FEND = 23 * TOK;
    // experts the background fill has brought in by time t; it reads them in the order they are drawn
    const filled = t => Math.min(E, F0 + (E - F0) * t / FEND);
    const demand = new Map(), slotOf = new Map(), slotExp = new Array(KRES).fill(-1), used = new Array(KRES).fill(-1e9);
    const steps = [];
    R.picks.forEach((picks, i) => {
      const f = filled(i * TOK + 0.15 * TOK);
      const reads = picks.filter(e => e >= f && !demand.has(e));
      reads.forEach(e => demand.set(e, i));
      const snap = slotExp.slice(), copies = [];
      picks.forEach(e => { if (slotOf.has(e)) used[slotOf.get(e)] = i; });
      picks.forEach(e => {
        if (slotOf.has(e)) return;
        let s = 0; for (let q = 1; q < KRES; q++) if (used[q] < used[s]) s = q;
        if (slotExp[s] >= 0) slotOf.delete(slotExp[s]);
        slotExp[s] = e; slotOf.set(e, s); used[s] = i; copies.push({ e, s });
      });
      steps.push({ picks, reads, snap, copies });
    });
    // layout: storage volume, host memory, GPU slots
    const BY = 96, BH = 270, BW = 208, VX = 20, HX = 276, GX = 532;
    const hp = 10.6, hc = 8.6, cols = 16, gw = cols * hp - (hp - hc), gh = 24 * hp - (hp - hc);
    const sp = 15.6, sc = 12.6, sCols = 12, sw = sCols * sp - (sp - sc), sh = 14 * sp - (sp - sc);
    const cell = (X, e) => [X + (BW - gw) / 2 + (e % cols) * hp, BY + (BH - gh) / 2 + Math.floor(e / cols) * hp];
    const sPos = s => [GX + (BW - sw) / 2 + (s % sCols) * sp, BY + (BH - sh) / 2 + Math.floor(s / sCols) * sp];
    el('text', { x: 20, y: 22, class: 'cap' }, svg, 'THE ROUTER PICKS 6 EXPERTS FOR THIS TOKEN');
    const chips = [];
    for (let i = 0; i < TOPK; i++) {
      const x = 20 + i * 76;
      chips.push({ r: el('rect', { x, y: 34, width: 68, height: 26, rx: 7, fill: 'none', 'stroke-width': 1.3 }, svg), t: el('text', { x: x + 34, y: 51.5, class: 'mono', 'font-size': 11.5, 'text-anchor': 'middle' }, svg, '') });
    }
    const status = el('text', { x: 740, y: 51.5, class: 'mono t-ink', 'font-size': 11.5, 'text-anchor': 'end' }, svg, '');
    el('text', { x: VX, y: BY - 10, class: 'cap' }, svg, 'STORAGE VOLUME · ALL 384');
    const hostCap = el('text', { x: HX, y: BY - 10, class: 'cap' }, svg, '');
    el('text', { x: GX, y: BY - 10, class: 'cap' }, svg, 'GPU · 157 SLOTS');
    [VX, HX, GX].forEach(x => el('rect', { x, y: BY, width: BW, height: BH, rx: 12, class: 'box' }, svg));
    const wy = BY + BH / 2;
    el('text', { x: (VX + BW + HX) / 2, y: wy - 12, class: 'cap', 'text-anchor': 'middle' }, svg, 'READ');
    const wire = el('line', { x1: VX + BW + 7, y1: wy, x2: HX - 7, y2: wy, class: 'rd' }, svg);
    el('text', { x: (HX + BW + GX) / 2, y: wy - 12, class: 'cap', 'text-anchor': 'middle' }, svg, 'PCIe');
    const wire2 = el('line', { x1: HX + BW + 7, y1: wy, x2: GX - 7, y2: wy, class: 'rd' }, svg);
    const vCells = [], hCells = [], sCells = [];
    for (let e = 0; e < E; e++) { const [x, y] = cell(VX, e); vCells.push(el('rect', { x, y, width: hc, height: hc, rx: 2 }, svg)); }
    for (let e = 0; e < E; e++) { const [x, y] = cell(HX, e); hCells.push(el('rect', { x, y, width: hc, height: hc, rx: 2 }, svg)); }
    for (let s = 0; s < KRES; s++) { const [x, y] = sPos(s); sCells.push(el('rect', { x, y, width: sc, height: sc, rx: 3 }, svg)); }
    const movers = [0, 1, 2, 3, 4, 5].map(() => el('rect', { width: 10, height: 10, rx: 2.5, class: 'miss', opacity: 0 }, svg));
    const LY = BY + BH + 24;
    const leg = (x, cls, op, txt) => { el('rect', { x, y: LY - 9, width: 10, height: 10, rx: 2, class: cls, 'fill-opacity': op }, svg); el('text', { x: x + 16, y: LY, 'font-size': 12.5, class: 't-mut' }, svg, txt); };
    leg(20, 'layer', 0.34, 'in host memory'); leg(142, 'miss', 1, 'read from storage while a token waits'); leg(398, 'fillc', 1, 'used by this token'); leg(538, 'fillc', 0.5, 'the background fill');
    const SY = LY + 26, bx0 = 74, bw = 666, bar = tokenBar(svg, SY, N, bx0, bw);
    steps.forEach((st, i) => { if (st.reads.length) el('circle', { cx: bx0 + (i + 0.5) * bar.segW, cy: SY + 22, r: 2.6, class: 'miss' }, svg); });
    el('text', { x: 20, y: SY + 26, class: 'mono t-mut', 'font-size': 10 }, svg, 'reads');
    function draw(t) {
      const k = Math.min(N - 1, Math.floor(t / TOK)), u = t / TOK - k, st = steps[k];
      const pick = ease(clamp(u / 0.15)), rd = clamp((u - 0.18) / 0.36), inHost = u >= 0.54, cp = ease(clamp((u - 0.58) / 0.25));
      const f = filled(t), reading = new Set(st.reads), copyS = new Map(st.copies.map(c => [c.s, c]));
      let have = 0;
      for (let e = 0; e < E; e++) {
        const on = st.picks.includes(e), isRead = reading.has(e);
        const byDemand = demand.has(e) && (demand.get(e) < k || (demand.get(e) === k && inHost));
        const present = e < f || byDemand;
        if (present) have++;
        // storage volume: everything is here; the fill's readers and the reads a token waits for stand out
        const vc = vCells[e];
        if (isRead && !inHost) { vc.setAttribute('class', 'miss'); vc.setAttribute('fill-opacity', (0.3 + 0.7 * pick).toFixed(2)); }
        else if (e >= f && e < f + 8) { vc.setAttribute('class', 'fillc'); vc.setAttribute('fill-opacity', 0.5); }
        else { vc.setAttribute('class', 'layer'); vc.setAttribute('fill-opacity', 0.22); }
        // host memory: empty until the fill or a waiting token brings an expert in
        const h = hCells[e];
        if (on && isRead) { h.setAttribute('class', inHost ? 'miss' : 'track'); h.setAttribute('fill-opacity', 1); }
        else if (on && present) { h.setAttribute('class', 'fillc'); h.setAttribute('fill-opacity', (0.34 + 0.66 * pick).toFixed(2)); }
        else if (present) { h.setAttribute('class', 'layer'); h.setAttribute('fill-opacity', 0.34); }
        else { h.setAttribute('class', 'track'); h.setAttribute('fill-opacity', 1); }
      }
      sCells.forEach((c, s) => {
        const cpy = copyS.get(s), exp = st.snap[s];
        if (cpy && cp > 0) { c.setAttribute('class', 'fillc'); c.setAttribute('fill-opacity', (0.1 + 0.9 * cp).toFixed(2)); }
        else if (exp < 0 || cpy) { c.setAttribute('class', 'track'); c.setAttribute('fill-opacity', 1); }
        else { c.setAttribute('class', 'fillc'); c.setAttribute('fill-opacity', st.picks.includes(exp) ? (0.3 + 0.7 * pick).toFixed(2) : 0.3); }
      });
      movers.forEach((m, i) => {
        const e = st.reads[i];
        if (e == null || rd <= 0 || inHost) { m.setAttribute('opacity', 0); return; }
        const [ax, ay] = cell(VX, e), [bx, by] = cell(HX, e), p1 = [VX + BW + 7, wy - 5], p2 = [HX - 17, wy - 5];
        const seg = rd < 0.3 ? [ax, ay, p1[0], p1[1], rd / 0.3] : rd < 0.7 ? [p1[0], p1[1], p2[0], p2[1], (rd - 0.3) / 0.4] : [p2[0], p2[1], bx - 0.7, by - 0.7, (rd - 0.7) / 0.3];
        const q = ease(seg[4]);
        m.setAttribute('x', (seg[0] + (seg[2] - seg[0]) * q).toFixed(1)); m.setAttribute('y', (seg[1] + (seg[3] - seg[1]) * q).toFixed(1)); m.setAttribute('opacity', 1);
      });
      const live = st.reads.length && rd > 0 && !inHost;
      wire.setAttribute('stroke-opacity', live || f < E ? 0.9 : 0.3);
      if (f < E || live) wire.setAttribute('stroke-dashoffset', (-t * 40).toFixed(1));
      wire2.setAttribute('stroke-opacity', st.copies.length && cp > 0 && cp < 1 ? 0.9 : 0.3);
      chips.forEach((ch, i) => {
        const e = st.picks[i], miss = reading.has(e);
        ch.t.textContent = `#${e + 1}`;
        ch.r.setAttribute('stroke', miss ? 'var(--gpt)' : 'var(--ours)'); ch.r.setAttribute('stroke-opacity', pick.toFixed(2));
        ch.r.setAttribute('fill', miss ? 'var(--gpt)' : 'var(--ours)'); ch.r.setAttribute('fill-opacity', (0.14 * pick).toFixed(2));
        ch.t.setAttribute('class', 'mono t-ink'); ch.t.setAttribute('opacity', pick.toFixed(2));
      });
      const m = st.reads.length;
      status.textContent = m ? `${TOPK - m} IN HOST MEMORY · ${m} READ FROM STORAGE` : 'ALL 6 ALREADY IN HOST MEMORY';
      status.setAttribute('opacity', pick.toFixed(2));
      hostCap.textContent = have >= E ? 'HOST MEMORY · ALL 384 LOADED' : `HOST MEMORY · ${have} OF 384 LOADED`;
      bar.fill(k, u);
    }
    const f = { t: reduce ? 3.9 : 0, playing: !reduce, speed: 0.5, T, rate: 1.5, draw };
    const label = controls('tiers', f);
    scrubber(svg, f, { x: bx0 - 6, y: SY - 8, width: bw + 12, height: 40 }, T, x => clamp((x - bx0) / bw) * (T - 0.001), (t, dir, big) => t + dir * (big ? 4 * TOK : TOK / 4), draw, label);
    return f;
  }

  /* ---------------- Figure 4: a full load and a lazy start in the same container ---------------- */
  function startFigure(svg) {
    // Pair f2, 2026-12-14, us-east: one container, the lazy start first, then a full load. Seconds after the engine
    // process launches, from the engine's own log lines and the test client.
    const ROWS = [
      { name: 'FULL LOAD', first: 436.5, stages: [
        ['init', 43.6, 'Starting the engine', ''],
        ['read', 364.9, 'Reading every weight into host memory', '476 GiB, and nothing can be answered until it is done'],
        ['init', 8.3, 'Setting up the server', ''],
        ['compile', 19.1, 'Capturing the decode graph', '']] },
      { name: 'DEMAND-FIRST EXPERT LOADING', first: 135.5, stages: [
        ['init', 43.3, 'Starting the engine', ''],
        ['read', 50.7, 'Building the model', 'the 18 GiB dense part'],
        ['init', 18.8, 'Setting up the server', ''],
        ['compile', 17.1, 'Capturing the decode graph', ''],
        ['init', 5.6, 'The first request waits for its Engram rows', '']] },
    ];
    // [seconds, experts in host memory %, Engram tables in host memory %], from the fill's own counters
    const FILL = [[43.3,0,0],[45.5,0.8,0],[48,2.9,0],[50.5,3.9,0],[53,4.3,0],[57.9,4.3,0],[59.9,6,0],[62,9.9,0],[64,12.8,0],[66,17.2,0],[68,21.6,0],[70,26,0],[72,30.3,0],[74,33.3,0],[76.1,37.6,0],[78.1,42.3,0],[80.1,47.9,0],[82.1,53.8,0],[84.1,59.6,0],[86.1,65.6,0],[88.1,71.5,0],[90.1,77.4,0],[92.1,83.4,0],[94.1,89.3,0],[97.1,90.1,0],[99.3,92.8,0],[101.3,98.8,0],[103.3,100,3.7],[105.3,100,8.1],[107.3,100,11.9],[109.3,100,15.6],[111.3,100,19.5],[113.5,100,22.5],[115.5,100,26.7],[117.6,100,30.2],[119.6,100,34.2],[121.6,100,38.5],[123.6,100,42.2],[126.1,100,45.6],[128.1,100,49.2],[130.2,100,53],[132.2,100,56.5],[134.2,100,60.6],[136.2,100,64.4],[138.2,100,68.1],[140.2,100,71.9],[142.2,100,75.9],[144.2,100,79.7],[146.2,100,83.6],[148.2,100,87.4],[150.2,100,91.2],[152.2,100,94.9],[154.2,100,98.9],[156.2,100,100],[450,100,100]];
    // tokens a second of each request by the second it started (the first answer, then 200-token requests back to back)
    const SPEED = [[135.5, 22], [139.2, 25], [147.8, 30], [155.1, 60]];
    ROWS.forEach(r => { let a = 0; r.stages = r.stages.map(([id, d, label, note]) => { const s = { id, d, label, note, a, b: a + d }; a += d; return s; }); });
    const AX = 20, AW = 720, AMAX = 450, SIM = 450, T = 13, xAt = s => AX + Math.min(s, AMAX) / AMAX * AW;
    const mmss = s => `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const STYLE = { init: { class: 'layer', 'fill-opacity': 0.32 }, read: { class: 'fillc' }, compile: { class: 'bill' }, ans: { class: 'layer' } };
    const fillAt = (s, col) => {
      if (s <= FILL[0][0]) return 0;
      for (let i = 1; i < FILL.length; i++) if (s <= FILL[i][0]) { const a = FILL[i - 1], b = FILL[i]; return a[col] + (b[col] - a[col]) * (s - a[0]) / (b[0] - a[0]); }
      return 100;
    };
    ROWS.forEach((r, i) => {
      r.y = i ? 134 : 30;
      el('text', { x: AX, y: r.y - 8, class: 'cap' }, svg, r.name);
      el('rect', { x: AX, y: r.y, width: AW, height: 28, rx: 4, class: 'track' }, svg);
      r.stages.forEach(s => { s.r = el('rect', { x: xAt(s.a) + 0.75, y: r.y, width: 0, height: 28, rx: 3, ...STYLE[s.id] }, svg); s.w = Math.max(0, xAt(s.b) - xAt(s.a) - 1.5); });
      r.lab = el('text', { x: AX, y: r.y + (i ? 85 : 48), 'font-size': 14.5, 'font-weight': 600, class: 't-ink' }, svg, '');
      r.note = el('text', { x: AX, y: r.y + (i ? 102 : 65), 'font-size': 12.5, class: 't-mut' }, svg, '');
      // a short mark where the engine gives its first token
      const fx = xAt(r.first), right = fx > 600;
      r.tick = el('line', { x1: fx, y1: r.y - 5, x2: fx, y2: r.y + 33, stroke: 'var(--ink)', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0 }, svg);
      r.tickT = el('text', { x: right ? fx - 6 : fx + 6, y: r.y - 8, class: 'cap', 'text-anchor': right ? 'end' : 'start', opacity: 0 }, svg, 'READY TO ANSWER');
    });
    // what is in host memory during the lazy start, on the same time axis
    const clip = el('clipPath', { id: 'lz-clip' }, svg), clipR = el('rect', { x: AX, y: 0, width: 0, height: 400 }, clip);
    const strips = [['EXPERTS', 1, 166], ['ENGRAM', 2, 183]].map(([name, col, y]) => {
      el('rect', { x: AX, y, width: AW, height: 14, rx: 3, class: 'track' }, svg);
      const d = `M${xAt(FILL[0][0]).toFixed(1)} ${y + 14}` + FILL.map(p => `L${xAt(p[0]).toFixed(1)} ${(y + 14 - p[col] / 100 * 14).toFixed(1)}`).join('') + `L${xAt(AMAX)} ${y + 14}Z`;
      el('path', { d, class: 'fillc', 'fill-opacity': 0.55, 'clip-path': 'url(#lz-clip)' }, svg);
      return { name, col, pct: el('text', { x: AX + 6, y: y + 10.5, class: 'cap', 'font-size': 9 }, svg, name) };
    });
    const AY = 254;
    el('line', { x1: AX, y1: AY, x2: AX + AW, y2: AY, stroke: 'var(--hair)', 'stroke-width': 1 }, svg);
    for (let m = 0; m <= 7; m++) {
      el('line', { x1: xAt(m * 60), y1: AY, x2: xAt(m * 60), y2: AY + 5, stroke: 'var(--hair)', 'stroke-width': 1 }, svg);
      el('text', { x: xAt(m * 60), y: AY + 19, class: 'mono t-mut', 'font-size': 10.5, 'text-anchor': m === 0 ? 'start' : 'middle' }, svg, m === 0 ? '0 min' : String(m));
    }
    const head = el('line', { x1: AX, y1: 24, x2: AX, y2: AY, class: 'head' }, svg), knob = el('circle', { cx: AX, cy: AY, r: 4.5, class: 'knob' }, svg);
    const LY = AY + 46;
    const leg = (x, st, txt) => { el('rect', { x, y: LY - 9, width: 10, height: 10, rx: 2, ...st }, svg); el('text', { x: x + 16, y: LY, 'font-size': 12.5, class: 't-mut' }, svg, txt); };
    const clock = el('text', { x: 740, y: LY, class: 'mono t-ink', 'font-size': 11.5, 'text-anchor': 'end' }, svg, '');
    leg(20, STYLE.init, 'starting up'); leg(118, STYLE.read, 'reading weights'); leg(240, STYLE.compile, 'capturing the decode graph');
    function draw(t) {
      const s = Math.min(SIM, t / (T - 1.5) * SIM);
      ROWS.forEach((r, i) => {
        r.stages.forEach(st => st.r.setAttribute('width', (st.w * clamp((s - st.a) / st.d)).toFixed(1)));
        const cur = r.stages.find(st => s < st.b) || r.stages[r.stages.length - 1], done = s >= r.first;
        r.tick.setAttribute('opacity', done ? 1 : 0); r.tickT.setAttribute('opacity', done ? 1 : 0);
        r.lab.textContent = done ? `First token after ${mmss(r.first)}` : cur.label;
        if (!i) { r.note.textContent = done ? 'Writing 60 tokens a second' : cur.note; return; }
        const ex = fillAt(s, 1), en = fillAt(s, 2);
        let sp = 0; SPEED.forEach(([at, v]) => { if (s >= at) sp = v; });
        r.note.textContent = done ? `Writing ${sp} tokens a second${en < 100 ? ', at about half speed until the Engram tables are in' : ''}` : (cur.note || (s >= FILL[0][0] ? 'The background fill keeps reading' : ''));
        strips[0].pct.textContent = `EXPERTS ${Math.round(ex)}%`;
        strips[1].pct.textContent = `ENGRAM ${Math.round(en)}%`;
      });
      const x = xAt(s);
      clipR.setAttribute('width', (x - AX).toFixed(1));
      head.setAttribute('x1', x); head.setAttribute('x2', x); knob.setAttribute('cx', x);
      clock.textContent = `${fmt(s)} AFTER LAUNCH`;
    }
    const f = { t: reduce ? (T - 1.5) * 0.31 : 0, playing: !reduce, speed: 0.5, T, rate: 1.4, draw };
    const label = controls('start', f);
    scrubber(svg, f, { x: AX - 6, y: 20, width: AW + 12, height: AY - 20 + 24 }, T, x => clamp((x - AX) / AW) * AMAX / SIM * (T - 1.5), (t, dir, bigStep) => t + dir * (bigStep ? 1 : 0.15), draw, label);
    return f;
  }

  const IDS = ['load', 'touch', 'tiers', 'start'];
  const figs = [loadFigure, touchFigure, tiersFigure, startFigure].map((make, i) => make(document.getElementById(`fig-${IDS[i]}`)));
  figs.forEach(f => f.draw(f.t));
  // Only animate figures that are on screen.
  const vis = new Map(figs.map(f => [f, true]));
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(es => es.forEach(e => { const f = figs.find(g => g.svg === e.target); if (f) vis.set(f, e.isIntersecting); }));
    IDS.forEach((id, i) => { figs[i].svg = document.getElementById(`fig-${id}`); io.observe(figs[i].svg); });
  }
  let last = null;
  const tick = now => {
    const dt = last == null ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    for (const f of figs) if (f.playing && vis.get(f)) { f.t = mod(f.t + dt * f.speed * f.rate, f.T); f.draw(f.t); }
    raf = requestAnimationFrame(tick);
  };
  let raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    if (io) io.disconnect();
    closeOpen(); backdrop.remove();
    window.removeEventListener('keydown', onKey); window.removeEventListener('resize', fit);
    document.querySelectorAll('.csf-fig svg[id^="fig-"], .csf-fig [data-fig], .csf-fig [data-seg]').forEach((n) => { n.innerHTML = ''; });
  };
}
