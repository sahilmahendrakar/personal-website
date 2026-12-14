// @ts-nocheck
/* Animated SVG figures for the paged-experts post. Plain DOM code: call it once the figure markup is on the page.
   It returns a function that stops the animation and clears what it drew. The helpers up to `scrubber` are the same
   as in ../cold-starts/draw.ts. */
export function mountPagedFigures() {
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
  const SENTENCE = [' The', ' router', ' sends', ' each', ' token', ' to', ' a', ' few', ' experts', ',', ' so', ' most', ' of', ' a', ' layer', ' is', ' not', ' read', ' at', ' all', '.'];
  const typed = (line, n, t) => {
    while (line.firstChild) line.removeChild(line.firstChild);
    SENTENCE.slice(0, n).forEach((w, i) => el('tspan', { class: i === n - 1 ? 'fillc' : 't-2', 'font-weight': i === n - 1 ? 600 : 400 }, line, i === 0 ? w.trim() : w));
    el('tspan', { class: 't-mut', opacity: Math.floor(t * 2) % 2 ? 0.25 : 0.8 }, line, ' ▍');
  };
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

  /* ---------------- Figure 1: the checkpoint and the GPU, to scale ---------------- */
  function fitFigure(svg) {
    const S = 1.27, X0 = 20, PARTS = [
      { id: 'experts', gib: 269, name: 'Routed experts', cls: 'fillc', op: 1 },
      { id: 'engram', gib: 189, name: 'Engram tables', cls: 'layer', op: 0.55 },
      { id: 'dense', gib: 18, name: 'The rest', cls: 'layer', op: 1 },
    ];
    const GPU = 140, HOST = 560, RES = 110, T = 17;
    const BY = 58, BH = 30, GY = 150, GH = 44, HY = 252, HH = 44;
    el('text', { x: X0, y: 22, class: 'cap' }, svg, 'THE CHECKPOINT · 475 GiB');
    // labels above the checkpoint bar
    let ax = X0;
    PARTS.forEach(p => { p.x = ax; p.w = p.gib * S; ax += p.w; });
    PARTS.forEach(p => {
      const side = p.id === 'dense';
      p.lab = el('text', { x: side ? p.x + p.w + 10 : p.x, y: side ? BY + 19 : 46, 'font-size': 13, class: 't-2' }, svg, `${p.name} · ${p.gib} GiB`);
    });
    // ghost outline of the checkpoint so its size stays visible after the parts move
    PARTS.forEach(p => el('rect', { x: p.x + 1, y: BY, width: p.w - 2, height: BH, rx: 4, class: 'box-off', 'stroke-opacity': 0.6 }, svg));
    // the GPU and the host
    const gpuCap = el('text', { x: X0, y: GY - 12, class: 'cap' }, svg, 'ONE H200 · 140 GiB OF GPU MEMORY');
    el('rect', { x: X0, y: GY, width: GPU * S, height: GH, rx: 8, class: 'box' }, svg);
    const hostCap = el('text', { x: X0, y: HY - 12, class: 'cap' }, svg, 'HOST MEMORY · 560 GiB');
    const hostBox = el('rect', { x: X0, y: HY, width: HOST * S, height: HH, rx: 8, class: 'box' }, svg);
    const note = el('text', { x: 740, y: 22, class: 'mono t-ink', 'font-size': 11.5, 'text-anchor': 'end' }, svg, '');
    // moving parts
    PARTS.forEach(p => { p.r = el('rect', { x: p.x + 1, y: BY, width: p.w - 2, height: BH, rx: 4, class: p.cls, 'fill-opacity': p.op }, svg); });
    // The experts are many separate blocks, not one mass: the bar is a tray of segments in a few close shades of the
    // same color (48 drawn, each standing for 8 of a layer's 384). Neighbors never share a shade.
    const NSEG = 48, NSLOT = 20, TRAY = 'color-mix(in srgb, var(--ours) 38%, var(--paper))';
    const SHADES = ['var(--ours)', 'color-mix(in srgb, var(--ours) 78%, var(--paper))', 'color-mix(in srgb, var(--ours) 84%, var(--ink))', 'color-mix(in srgb, var(--ours) 62%, var(--paper))'];
    // labels that sit on the segments get a halo in the base shade, so the gaps don't cut through the letters
    const HALO = 'paint-order:stroke;stroke:var(--ours);stroke-width:5px;stroke-linejoin:round';
    const rs = rng(29), shade = [];
    for (let i = 0; i < NSEG; i++) { let k; do { k = Math.floor(rs() * SHADES.length); } while (i && k === shade[i - 1]); shade.push(k); }
    PARTS[0].r.setAttribute('style', `fill:${TRAY}`);
    const exSegs = shade.map(k => el('rect', { rx: 1.5, style: `fill:${SHADES[k]}` }, svg));
    const segs = (list, x, y, h, w) => { const pitch = (w - 3) / list.length; list.forEach((r, i) => { r.setAttribute('x', (x + 1.5 + i * pitch + 0.55).toFixed(2)); r.setAttribute('y', (y + 1.5).toFixed(1)); r.setAttribute('width', (pitch - 1.1).toFixed(2)); r.setAttribute('height', Math.max(0, h - 3).toFixed(1)); }); };
    const over = el('rect', { x: X0 + GPU * S + 2, y: GY + 2, width: (475 - GPU) * S - 1, height: GH - 4, rx: 5, fill: 'var(--gpt)', 'fill-opacity': 0.5, stroke: 'var(--gpt)', 'stroke-width': 1.2, opacity: 0 }, svg);
    const overTxt = el('text', { x: X0 + GPU * S + 12, y: GY + GH + 19, 'font-size': 13.5, 'font-weight': 600, fill: 'var(--gpt)', opacity: 0 }, svg, '335 GiB does not fit');
    const slots = el('g', { opacity: 0 }, svg);
    el('rect', { x: X0 + 18 * S + 5, y: GY + 5, width: RES * S - 2, height: GH - 10, rx: 4, style: `fill:${TRAY}` }, slots);
    // the 157 of 384 that have a slot: 20 of the tray's 48 segments, spread along it
    const picked = shade.filter((_, i) => (i * 5) % 12 < 5).slice(0, NSLOT);
    picked.forEach((k, i) => { if (i && k === picked[i - 1]) picked[i] = (k + 1) % SHADES.length; });
    segs(picked.map(k => el('rect', { rx: 1.5, style: `fill:${SHADES[k]}` }, slots)), X0 + 18 * S + 5, GY + 5, GH - 10, RES * S - 2);
    const kv = el('rect', { x: X0 + (18 + RES) * S + 5, y: GY + 5, width: (GPU - 18 - RES) * S - 10, height: GH - 10, rx: 3, class: 'slot', stroke: 'var(--muted)', 'stroke-width': 1, opacity: 0 }, svg);
    const tGpu = el('text', { x: X0 + 18 * S + 14, y: GY + GH / 2 + 5, 'font-size': 12.5, 'font-weight': 600, fill: 'var(--paper)', style: HALO, opacity: 0 }, svg, '157 of 384 experts');
    const tKv = el('text', { x: X0 + GPU * S + 10, y: GY + GH / 2 + 5, 'font-size': 12.5, class: 't-mut', opacity: 0 }, svg, 'dense weights, expert slots and the KV cache');
    const tHostA = el('text', { x: 0, y: HY + HH / 2 + 5, 'font-size': 12.5, 'font-weight': 600, fill: 'var(--paper)', style: HALO, opacity: 0 }, svg, 'all 384 experts, pinned');
    const tHostB = el('text', { x: 0, y: HY + HH / 2 + 5, 'font-size': 12.5, 'font-weight': 600, fill: 'var(--paper)', opacity: 0 }, svg, 'Engram tables');
    // The standard recipe: four H200s side by side, each holding a quarter of every part (about 119 of its 140 GiB).
    const GP = GPU * S + 2, quadBoxes = el('g', { opacity: 0 }, svg), quad = el('g', { opacity: 0 }, svg);
    for (let g = 1; g < 4; g++) el('rect', { x: X0 + g * GP, y: GY, width: GPU * S, height: GH, rx: 8, class: 'box' }, quadBoxes);
    for (let g = 0; g < 4; g++) {
      let qx = X0 + g * GP + 5;
      el('rect', { x: qx, y: GY + 5, width: 269 / 4 * S - 1, height: GH - 10, rx: 3, style: `fill:${TRAY}` }, quad);
      segs(shade.slice(g * 12, g * 12 + 12).map(k => el('rect', { rx: 1.5, style: `fill:${SHADES[k]}` }, quad)), qx, GY + 5, GH - 10, 269 / 4 * S - 1);
      qx += 269 / 4 * S;
      el('rect', { x: qx, y: GY + 5, width: 189 / 4 * S - 1, height: GH - 10, rx: 3, class: 'layer', 'fill-opacity': 0.55 }, quad);
      qx += 189 / 4 * S;
      el('rect', { x: qx, y: GY + 5, width: 18 / 4 * S - 1, height: GH - 10, rx: 2, class: 'layer' }, quad);
    }
    const tQuad = el('text', { x: X0, y: GY + GH + 19, 'font-size': 13, class: 't-2' }, quad, 'Each H200 holds a quarter of every part: about 119 of its 140 GiB');
    // timeline: two stages
    const SY = 322, sx0 = 20, sw = 720, STAGES = [['Everything on one GPU', 5], ['Standard: four H200s', 5], ['Paged', 7]];
    const stg = []; let acc = 0;
    STAGES.forEach(([name, d]) => {
      const x = sx0 + acc / T * sw, w = d / T * sw;
      el('rect', { x: x + 1, y: SY, width: w - 2, height: 12, rx: 2, class: 'track' }, svg);
      stg.push({ a: acc, d, r: el('rect', { x: x + 1, y: SY, width: 0, height: 12, rx: 2, class: 'layer', 'fill-opacity': 0.55 }, svg), w: w - 2 });
      el('text', { x: x + w / 2, y: SY + 28, class: 'mono t-mut', 'font-size': 10, 'text-anchor': 'middle' }, svg, name);
      acc += d;
    });
    const place = (p, x, y, h, w) => { p.r.setAttribute('x', x.toFixed(1)); p.r.setAttribute('y', y.toFixed(1)); p.r.setAttribute('height', h.toFixed(1)); p.r.setAttribute('width', w.toFixed(1)); };
    const lerp = (a, b, p) => a + (b - a) * p;
    function draw(tt) {
      const [ex, en, de] = PARTS;
      // stage 2 (5..10, the standard recipe) is drawn by the quad groups; the single-GPU story pauses at the end of
      // stage 1 and resumes after it, so t below is that story's own clock
      const t = tt < 5 ? tt : tt < 10 ? 4.999 : tt - 5;
      const vis = tt < 5 ? 1 : tt < 10 ? 1 - clamp((tt - 5) / 0.6) : clamp((tt - 10) / 0.8);
      const q = tt < 5 || tt >= 10 ? 0 : ease(clamp((tt - 5.3) / 0.8)) * (1 - clamp((tt - 9.3) / 0.6));
      const qb = tt < 5 || tt >= 10 ? 0 : clamp((tt - 5) / 0.6) * (1 - clamp((tt - 9.4) / 0.6));
      quad.setAttribute('opacity', q.toFixed(2)); quadBoxes.setAttribute('opacity', qb.toFixed(2));
      quad.setAttribute('transform', `translate(0 ${((1 - ease(clamp((tt - 5.3) / 0.8))) * -14).toFixed(1)})`);
      [ex.r, en.r, de.r, ...exSegs].forEach(r => r.setAttribute('opacity', vis.toFixed(2)));
      gpuCap.textContent = tt >= 5.2 && tt < 9.7 ? 'FOUR H200s · 4 × 140 GiB OF GPU MEMORY' : 'ONE H200 · 140 GiB OF GPU MEMORY';
      // stage 1 (0..5): the parts drop toward the GPU in checkpoint order and overflow it
      // stage 2 (5..12): dense weights go to the GPU, Engram and the experts go to host memory, 157 experts per layer get slots
      // after the standard recipe the parts reappear in the checkpoint row (they fade in there, no slide back up)
      const s1 = ease(clamp((t - 0.6) / 1.6)), out = tt >= 10 ? 1 : t >= 5 ? ease(clamp((t - 5) / 1.0)) : 0;
      const back = out, s2 = ease(clamp((t - 6.0) / 1.8)), s3 = ease(clamp((t - 8.4) / 1.4));
      const y1 = lerp(BY, GY + 5, s1 * (1 - back));
      const inGpu = t < 5 ? s1 : 1 - back;
      // stage-2 targets
      const deX = X0 + 5, deW = 18 * S - 2;
      const exHX = X0 + 6, enHX = X0 + 269 * S + 8;
      place(de, lerp(de.x + 1, deX, s2), lerp(y1, GY + 5, s2), lerp(BH, GH - 10, Math.max(s2, t < 5 ? s1 : 0)), lerp(de.w - 2, deW, s2));
      place(ex, lerp(ex.x + 1, exHX, s2), lerp(y1, HY + 5, s2), lerp(BH, HH - 10, Math.max(s2, t < 5 ? s1 : 0)), ex.w - 2);
      segs(exSegs, lerp(ex.x + 1, exHX, s2), lerp(y1, HY + 5, s2), lerp(BH, HH - 10, Math.max(s2, t < 5 ? s1 : 0)), ex.w - 2);
      place(en, lerp(en.x + 1, enHX, s2), lerp(y1, HY + 5, s2), lerp(BH, HH - 10, Math.max(s2, t < 5 ? s1 : 0)), en.w - 2);
      const ov = t < 5 ? clamp((t - 2.4) / 0.6) : 1 - clamp((t - 5) / 0.5);
      const ovv = tt < 10 ? ov * inGpu * vis : 0;
      over.setAttribute('opacity', ovv.toFixed(2)); overTxt.setAttribute('opacity', ovv.toFixed(2));
      // in stage 1 the parts past the GPU's edge are dimmed
      const dim = 1;
      en.r.setAttribute('fill-opacity', (en.op * (t < 5 ? dim : lerp(0.25, 1, clamp(back + s2)))).toFixed(2));
      de.r.setAttribute('fill-opacity', (de.op * (t < 5 ? dim : lerp(0.25, 1, clamp(back + s2)))).toFixed(2));
      hostBox.setAttribute('stroke-opacity', t < 5 ? 0.25 : lerp(0.25, 1, clamp((t - 5) / 0.8)));
      hostCap.setAttribute('opacity', t < 5 ? 0.35 : lerp(0.35, 1, clamp((t - 5) / 0.8)));
      slots.setAttribute('opacity', s3.toFixed(2)); kv.setAttribute('opacity', s3.toFixed(2));
      tGpu.setAttribute('opacity', s3.toFixed(2)); tKv.setAttribute('opacity', (s3 * 0.9).toFixed(2));
      tHostA.setAttribute('x', exHX + 12); tHostB.setAttribute('x', enHX + 12);
      tHostA.setAttribute('opacity', clamp((s2 - 0.8) * 5).toFixed(2)); tHostB.setAttribute('opacity', clamp((s2 - 0.8) * 5).toFixed(2));
      note.textContent = tt < 5 ? 'THE USUAL RULE' : tt < 10 ? 'THE STANDARD RECIPE' : 'WITH PAGED EXPERTS';
      stg.forEach(s => s.r.setAttribute('width', Math.max(0, s.w * clamp((tt - s.a) / s.d))));
    }
    const f = { t: reduce ? 16.5 : 0, playing: !reduce, speed: 0.5, T, rate: 1.6, draw };
    const label = controls('fit', f);
    scrubber(svg, f, { x: sx0 - 6, y: SY - 8, width: sw + 12, height: 42 }, T, x => clamp((x - sx0) / sw) * (T - 0.001), (t, dir, big) => t + dir * (big ? 2 : 0.4), draw, label);
    return f;
  }

  /* ---------------- Figure 2: one token reads 6 of 384 experts ---------------- */
  function routeFigure(svg) {
    const N = SENTENCE.length, TOK = 1.0, T = N * TOK, R = routing(11, N);
    const COLS = 32, cell = 15, gap = 3, step = cell + gap, gx = 20, gy = 96, gw = COLS * step - gap, gh = (E / COLS) * step - gap;
    el('text', { x: 20, y: 22, class: 'cap' }, svg, 'TEXT SO FAR');
    const line = el('text', { x: 20, y: 50, 'font-size': 18 }, svg);
    el('text', { x: gx, y: gy - 12, class: 'cap' }, svg, 'ONE LAYER · 384 EXPERTS');
    const cells = [];
    for (let e = 0; e < E; e++) cells.push(el('rect', { x: gx + (e % COLS) * step, y: gy + Math.floor(e / COLS) * step, width: cell, height: cell, rx: 3, class: 'slot' }, svg));
    const px = gx + gw + 28;
    el('text', { x: px, y: gy + 4, class: 'cap' }, svg, 'THIS TOKEN');
    el('text', { x: px, y: gy + 36, 'font-size': 26, 'font-weight': 600, class: 't-ink' }, svg, '6');
    el('text', { x: px + 20, y: gy + 36, 'font-size': 14, class: 't-mut' }, svg, 'of 384 read');
    el('text', { x: px, y: gy + 58, 'font-size': 13, class: 't-mut' }, svg, '1.6% of the layer');
    el('text', { x: px, y: gy + 112, class: 'cap' }, svg, 'READ SO FAR');
    const seenTxt = el('text', { x: px, y: gy + 144, 'font-size': 26, 'font-weight': 600, class: 't-ink' }, svg, '0');
    const seenOf = el('text', { x: px + 36, y: gy + 144, 'font-size': 14, class: 't-mut' }, svg, 'of 384');
    const seenNote = el('text', { x: px, y: gy + 166, 'font-size': 13, class: 't-mut' }, svg, '');
    const SY = gy + gh + 26, sx0 = 74, sw = 666, bar = tokenBar(svg, SY, N, sx0, sw);
    // cumulative sets, so any time can be drawn directly
    const seenAt = []; { const s = new Set(); R.picks.forEach(p => { p.forEach(e => s.add(e)); seenAt.push(new Set(s)); }); }
    function draw(t) {
      const k = Math.min(N - 1, Math.floor(t / TOK)), u = t / TOK - k;
      typed(line, k + 1, t);
      const before = k > 0 ? seenAt[k - 1] : new Set(), now = R.picks[k], a = ease(clamp(u / 0.25));
      cells.forEach((c, e) => {
        const on = now.includes(e);
        if (on) { c.setAttribute('class', 'fillc'); c.setAttribute('fill-opacity', (before.has(e) ? 0.3 + 0.7 * a : a).toFixed(2)); }
        else if (before.has(e)) { c.setAttribute('class', 'fillc'); c.setAttribute('fill-opacity', 0.3); }
        else { c.setAttribute('class', 'slot'); c.removeAttribute('fill-opacity'); }
      });
      const seen = seenAt[k].size;
      seenTxt.textContent = String(seen);
      seenOf.setAttribute('x', px + (seen > 99 ? 50 : seen > 9 ? 36 : 20));
      seenNote.textContent = `after ${k + 1} token${k ? 's' : ''}`;
      bar.fill(k, u);
    }
    const f = { t: reduce ? 12.6 : 0, playing: !reduce, speed: 0.5, T, rate: 2.2, draw };
    const label = controls('route', f);
    scrubber(svg, f, { x: sx0 - 6, y: SY - 8, width: sw + 12, height: 28 }, T, x => clamp((x - sx0) / sw) * (T - 0.001), (t, dir, big) => t + dir * (big ? 4 * TOK : TOK / 2), draw, label);
    return f;
  }

  /* ---------------- Figure 3: paging one layer's experts between host memory and GPU slots ---------------- */
  function pagingFigure(svg) {
    const N = 24, TOK = 1.0, T = N * TOK, R = routing(29, N + 40);
    // Warm the cache on 40 tokens that are not shown, then record 24.
    const slotOf = new Map(), slotExp = new Array(KRES), used = new Array(KRES).fill(-1e9);
    R.order.slice(0, KRES).forEach((e, s) => { slotExp[s] = e; slotOf.set(e, s); used[s] = -1e6 - s; });
    const steps = [];
    R.picks.forEach((picks, i) => {
      const snap = slotExp.slice(), ev = [];
      picks.forEach(e => { if (slotOf.has(e)) used[slotOf.get(e)] = i; });
      picks.forEach(e => {
        if (slotOf.has(e)) return;
        let s = 0; for (let q = 1; q < KRES; q++) if (used[q] < used[s]) s = q;
        ev.push({ e, s, old: slotExp[s] });
        slotOf.delete(slotExp[s]); slotExp[s] = e; slotOf.set(e, s); used[s] = i;
      });
      if (i >= 40) steps.push({ picks, snap, ev, after: slotExp.slice() });
    });
    // layout
    const HX = 20, BY = 96, BW = 300, BH = 250, GX = 440;
    const hc = 9.6, hp = 11.8, hCols = 24, hx0 = HX + (BW - (hCols * hp - 2.2)) / 2, hy0 = BY + (BH - (16 * hp - 2.2)) / 2;
    const sc = 15, sp = 18.5, sCols = 14, sx0g = GX + (BW - (sCols * sp - 3.5)) / 2, sy0 = BY + (BH - (12 * sp - 3.5)) / 2;
    const hPos = e => [hx0 + (e % hCols) * hp, hy0 + Math.floor(e / hCols) * hp];
    const sPos = s => [sx0g + (s % sCols) * sp, sy0 + Math.floor(s / sCols) * sp];
    el('text', { x: 20, y: 22, class: 'cap' }, svg, 'THE ROUTER PICKS 6 EXPERTS FOR THIS TOKEN');
    const chips = [];
    for (let i = 0; i < TOPK; i++) {
      const x = 20 + i * 76;
      chips.push({ r: el('rect', { x, y: 34, width: 68, height: 26, rx: 7, fill: 'none', 'stroke-width': 1.3 }, svg), t: el('text', { x: x + 34, y: 51.5, class: 'mono', 'font-size': 11.5, 'text-anchor': 'middle' }, svg, '') });
    }
    const status = el('text', { x: 740, y: 51.5, class: 'mono t-ink', 'font-size': 11.5, 'text-anchor': 'end' }, svg, '');
    el('text', { x: HX, y: BY - 10, class: 'cap' }, svg, 'HOST MEMORY · ALL 384 EXPERTS');
    el('rect', { x: HX, y: BY, width: BW, height: BH, rx: 12, class: 'box' }, svg);
    el('text', { x: GX, y: BY - 10, class: 'cap' }, svg, 'GPU · 157 SLOTS');
    el('rect', { x: GX, y: BY, width: BW, height: BH, rx: 12, class: 'box' }, svg);
    const wy = BY + BH / 2;
    el('text', { x: (HX + BW + GX) / 2, y: wy - 12, class: 'cap', 'text-anchor': 'middle' }, svg, 'PCIe');
    const wire = el('line', { x1: HX + BW + 8, y1: wy, x2: GX - 8, y2: wy, class: 'rd' }, svg);
    const hCells = [], sCells = [];
    for (let e = 0; e < E; e++) { const [x, y] = hPos(e); hCells.push(el('rect', { x, y, width: hc, height: hc, rx: 2 }, svg)); }
    for (let s = 0; s < KRES; s++) { const [x, y] = sPos(s); sCells.push(el('rect', { x, y, width: sc, height: sc, rx: 3 }, svg)); }
    const movers = [0, 1, 2, 3, 4, 5].map(() => el('rect', { width: 11, height: 11, rx: 2.5, class: 'miss', opacity: 0 }, svg));
    // legend
    const LY = BY + BH + 24;
    const leg = (x, cls, op, txt) => { el('rect', { x, y: LY - 9, width: 10, height: 10, rx: 2, class: cls, 'fill-opacity': op }, svg); el('text', { x: x + 16, y: LY, 'font-size': 12.5, class: 't-mut' }, svg, txt); };
    leg(20, 'fillc', 0.32, 'on the GPU'); leg(124, 'fillc', 1, 'read in its slot'); leg(254, 'miss', 1, 'copied from host memory to GPU memory');
    const SY = LY + 26, bx0 = 74, bw = 666, bar = tokenBar(svg, SY, N, bx0, bw);
    steps.forEach((st, i) => { if (st.ev.length) el('circle', { cx: bx0 + (i + 0.5) * bar.segW, cy: SY + 22, r: 2.6, class: 'miss' }, svg); });
    el('text', { x: 20, y: SY + 26, class: 'mono t-mut', 'font-size': 10 }, svg, 'copies');
    function draw(t) {
      const k = Math.min(N - 1, Math.floor(t / TOK)), u = t / TOK - k, st = steps[k];
      const pick = ease(clamp(u / 0.15)), go = clamp((u - 0.2) / 0.45), land = u >= 0.65;
      const missE = new Map(st.ev.map(v => [v.e, v])), evictS = new Map(st.ev.map(v => [v.s, v]));
      // host memory: resident experts are tinted, picked ones stand out
      const resident = new Set(land ? st.after : st.snap);
      hCells.forEach((c, e) => {
        const on = st.picks.includes(e), miss = missE.has(e);
        c.setAttribute('class', on && miss ? 'miss' : resident.has(e) || on ? 'fillc' : 'layer');
        c.setAttribute('fill-opacity', on ? (0.32 + 0.68 * pick).toFixed(2) : resident.has(e) ? 0.32 : 0.14);
      });
      // GPU slots
      sCells.forEach((c, s) => {
        const ev = evictS.get(s), exp = st.snap[s], hit = !ev && st.picks.includes(exp);
        if (ev) {
          c.setAttribute('class', land ? 'miss' : 'fillc');
          c.setAttribute('fill-opacity', land ? 1 : (0.32 * (1 - clamp((u - 0.2) / 0.3))).toFixed(2));
        } else {
          c.setAttribute('class', 'fillc');
          c.setAttribute('fill-opacity', hit ? (0.32 + 0.68 * pick).toFixed(2) : 0.32);
        }
      });
      // copies in flight: host cell, along the link, into the slot
      movers.forEach((m, i) => {
        const ev = st.ev[i];
        if (!ev || go <= 0 || land) { m.setAttribute('opacity', 0); return; }
        const [ax, ay] = hPos(ev.e), [bx, by] = sPos(ev.s), p1 = [HX + BW + 8, wy - 5.5], p2 = [GX - 19, wy - 5.5];
        const seg = go < 0.3 ? [ax, ay, p1[0], p1[1], go / 0.3] : go < 0.7 ? [p1[0], p1[1], p2[0], p2[1], (go - 0.3) / 0.4] : [p2[0], p2[1], bx + 2, by + 2, (go - 0.7) / 0.3];
        const q = ease(seg[4]);
        m.setAttribute('x', (seg[0] + (seg[2] - seg[0]) * q).toFixed(1)); m.setAttribute('y', (seg[1] + (seg[3] - seg[1]) * q).toFixed(1)); m.setAttribute('opacity', 1);
      });
      wire.setAttribute('stroke-opacity', st.ev.length && go > 0 && !land ? 0.9 : 0.3);
      if (st.ev.length && go > 0 && !land) wire.setAttribute('stroke-dashoffset', (-t * 40).toFixed(1));
      chips.forEach((ch, i) => {
        const e = st.picks[i], miss = missE.has(e);
        ch.t.textContent = `#${e + 1}`;
        ch.r.setAttribute('stroke', miss ? 'var(--gpt)' : 'var(--ours)'); ch.r.setAttribute('stroke-opacity', pick.toFixed(2));
        ch.r.setAttribute('fill', miss ? 'var(--gpt)' : 'var(--ours)'); ch.r.setAttribute('fill-opacity', (0.14 * pick).toFixed(2));
        ch.t.setAttribute('class', 'mono t-ink'); ch.t.setAttribute('opacity', pick.toFixed(2));
      });
      const m = st.ev.length;
      status.textContent = m ? `${TOPK - m} IN SLOTS · ${m} COPIED IN` : 'ALL 6 ALREADY IN SLOTS';
      status.setAttribute('opacity', pick.toFixed(2));
      bar.fill(k, u);
    }
    const f = { t: reduce ? 0.9 : 0, playing: !reduce, speed: 0.5, T, rate: 1.5, draw };
    // a still that shows a copy, for readers who turned motion off
    if (reduce) { const i = steps.findIndex(s => s.ev.length); if (i >= 0) f.t = i * TOK + 0.9; }
    const label = controls('paging', f);
    scrubber(svg, f, { x: bx0 - 6, y: SY - 8, width: bw + 12, height: 40 }, T, x => clamp((x - bx0) / bw) * (T - 0.001), (t, dir, big) => t + dir * (big ? 4 * TOK : TOK / 4), draw, label);
    return f;
  }

  /* ---------------- Figure 4: more users, the same total ---------------- */
  function usersFigure(svg) {
    // Measured on one H200, 2026-12-13: total tokens a second and the median per user.
    const D = [{ n: 1, total: 54, each: 60 }, { n: 2, total: 58, each: 33 }, { n: 4, total: 73, each: 21 }, { n: 8, total: 62, each: 8 }, { n: 12, total: 65, each: 8, wait: 4 }];
    // Left: one layer in one decode step. Each running user's token picks its own 6 of 384 experts, so the experts a
    // step has to read (and often copy) grow with the users. The routing is an illustration, not a trace.
    const GX = 20, GY = 46, COLS = 24, ROWS = 16, P = 12.6, C = 10.2, SEG = 2.0;
    const UC = ['var(--ours)', 'color-mix(in srgb, var(--ours) 62%, var(--paper))', 'color-mix(in srgb, var(--ours) 80%, var(--ink))', 'color-mix(in srgb, var(--ours) 45%, var(--paper))'];
    el('text', { x: GX, y: 22, class: 'cap' }, svg, 'ONE LAYER, ONE STEP · 384 EXPERTS');
    const r = rng(41), resident = new Set();
    const pop = Array.from({ length: E }, (_, e) => ({ e, w: 1 / Math.pow(1 + ((e * 97) % E), 0.35) }));
    pop.slice().sort((a, b) => b.w - a.w).slice(0, KRES).forEach(p => resident.add(p.e));
    const cells = [];
    for (let e = 0; e < E; e++) {
      const x = GX + (e % COLS) * P, y = GY + Math.floor(e / COLS) * P;
      cells.push({ x, y, r: el('rect', { x, y, width: C, height: C, rx: 2, class: 'track' }, svg), o: el('rect', { x: x - 0.9, y: y - 0.9, width: C + 1.8, height: C + 1.8, rx: 2.6, fill: 'none', stroke: 'var(--gpt)', 'stroke-width': 1.6, opacity: 0 }, svg) });
    }
    // 8 users can run at once; user u's token picks 6 experts, weighted toward the popular ones
    const picks = [];
    for (let u = 0; u < 8; u++) {
      const s = new Set();
      while (s.size < TOPK) { let x = r() * pop.reduce((a, p) => a + p.w, 0); for (const p of pop) { x -= p.w; if (x <= 0) { s.add(p.e); break; } } }
      picks.push([...s]);
    }
    const GB = GY + ROWS * P + 6;
    const cnt = el('text', { x: GX, y: GB + 20, 'font-size': 14, 'font-weight': 600, class: 't-ink' }, svg, '');
    const cnt2 = el('text', { x: GX, y: GB + 38, 'font-size': 12.5, class: 't-mut' }, svg, '');
    // legend
    el('rect', { x: GX, y: GB + 50, width: 10, height: 10, rx: 2, class: 'fillc' }, svg);
    el('text', { x: GX + 16, y: GB + 59, 'font-size': 12, class: 't-mut' }, svg, 'read in its slot');
    el('rect', { x: GX + 120, y: GB + 50, width: 10, height: 10, rx: 2, fill: 'none', stroke: 'var(--gpt)', 'stroke-width': 1.6 }, svg);
    el('text', { x: GX + 136, y: GB + 59, 'font-size': 12, class: 't-mut' }, svg, 'copied in first');
    // Right: the measured totals, each bar sliced into the share one user gets
    const PX = 400, PW = 340, PY = 40, PH = 190, MAX = 80, T = 11, yAt = v => PY + PH - v / MAX * PH;
    el('text', { x: PX - 30, y: 22, class: 'cap' }, svg, 'TOKENS A SECOND, ALL USERS TOGETHER');
    [0, 20, 40, 60, 80].forEach(v => {
      el('line', { x1: PX, y1: yAt(v), x2: PX + PW, y2: yAt(v), stroke: 'var(--grid)', 'stroke-width': 1 }, svg);
      el('text', { x: PX - 8, y: yAt(v) + 4, class: 'mono t-mut', 'font-size': 10.5, 'text-anchor': 'end' }, svg, String(v));
    });
    const BW = 44, gapX = PW / D.length, STEP = 2.0;
    D.forEach((d, i) => {
      d.x = PX + gapX * (i + 0.5) - BW / 2; d.run = Math.min(d.n, 8); d.sl = [];
      for (let q = 0; q < d.run; q++) d.sl.push(el('rect', { x: d.x, width: BW, rx: 2.5, style: `fill:${UC[q % UC.length]}` }, svg));
      d.top = el('text', { x: d.x + BW / 2, 'font-size': 14, 'font-weight': 600, class: 't-ink', 'text-anchor': 'middle' }, svg, `${d.total}`);
      d.lab = el('text', { x: d.x + BW / 2, y: PY + PH + 20, 'font-size': 13, class: 't-ink', 'text-anchor': 'middle' }, svg, `${d.n} user${d.n > 1 ? 's' : ''}`);
      d.each = el('text', { x: d.x + BW / 2, y: PY + PH + 38, class: 'mono t-mut', 'font-size': 10.5, 'text-anchor': 'middle' }, svg, `${d.each} each`);
      if (d.wait) d.waitT = el('text', { x: d.x + BW / 2, y: PY + PH + 53, class: 'mono t-mut', 'font-size': 10.5, 'text-anchor': 'middle' }, svg, `${d.wait} wait`);
      const exp = new Set(picks.slice(0, d.run).flat());
      d.exp = exp.size; d.miss = [...exp].filter(e => !resident.has(e)).length;
    });
    const SY = PY + PH + 66, sx0 = PX, sw = PW;
    el('rect', { x: sx0, y: SY, width: sw, height: 6, rx: 3, class: 'track' }, svg);
    const prog = el('rect', { x: sx0, y: SY, width: 0, height: 6, rx: 3, class: 'layer', 'fill-opacity': 0.55 }, svg);
    function draw(t) {
      // one user count every STEP seconds; the last one holds
      const k = Math.min(D.length - 1, Math.floor(t / STEP)), u = clamp((t - k * STEP) / STEP), d = D[k];
      // left: the running users' experts appear user by user
      const shown = Math.min(d.run, Math.floor(ease(clamp(u / 0.55)) * d.run + (u >= 0.55 ? 1 : 0)) || (u > 0.02 ? 1 : 0));
      const owner = new Map();
      picks.slice(0, shown).forEach((list, q) => list.forEach(e => { if (!owner.has(e)) owner.set(e, q); }));
      cells.forEach((c, e) => {
        const q = owner.get(e);
        if (q == null) { c.r.setAttribute('class', 'track'); c.r.removeAttribute('style'); c.o.setAttribute('opacity', 0); return; }
        c.r.removeAttribute('class'); c.r.setAttribute('style', `fill:${UC[q % UC.length]}`);
        c.o.setAttribute('opacity', resident.has(e) ? 0 : 1);
      });
      const nE = owner.size, nM = [...owner.keys()].filter(e => !resident.has(e)).length;
      cnt.textContent = `${shown} user${shown === 1 ? '' : 's'} running: ${nE} experts to read`;
      cnt2.textContent = `${nM} of them copied in first, in every one of 40 layers`;
      // right: bars up to the current count, the current one highlighted
      D.forEach((d2, i) => {
        const g = i < k ? 1 : i === k ? ease(clamp(u / 0.6)) : 0, h = d2.total / MAX * PH * g, sh = h / d2.run, on = i === k ? 1 : 0.45;
        d2.sl.forEach((rr, q) => { rr.setAttribute('y', (PY + PH - (q + 1) * sh + (d2.run > 1 ? 0.8 : 0)).toFixed(1)); rr.setAttribute('height', Math.max(0, sh - (d2.run > 1 ? 1.6 : 0)).toFixed(1)); rr.setAttribute('opacity', on); });
        d2.top.setAttribute('y', (PY + PH - h - 8).toFixed(1)); d2.top.setAttribute('opacity', (clamp(g * 3 - 2) * (i === k ? 1 : 0.6)).toFixed(2));
        d2.each.setAttribute('opacity', (clamp(g * 3 - 2) * (i === k ? 1 : 0.6)).toFixed(2));
        if (d2.waitT) d2.waitT.setAttribute('opacity', (clamp(g * 3 - 2) * (i === k ? 1 : 0.6)).toFixed(2));
        d2.lab.setAttribute('font-weight', i === k ? 600 : 400);
      });
      prog.setAttribute('width', (sw * clamp(t / (T - 1))).toFixed(1));
    }
    const f = { t: reduce ? T - 0.01 : 0, playing: !reduce, speed: 0.5, T, rate: 1.6, draw };
    const label = controls('users', f);
    scrubber(svg, f, { x: sx0 - 6, y: SY - 10, width: sw + 12, height: 26 }, T, x => clamp((x - sx0) / sw) * (T - 1), (t, dir, big) => t + dir * (big ? STEP : 0.25), draw, label);
    return f;
  }

  /* ---------------- Figure 5: where a start goes, first start against a cold start now ---------------- */
  function startFigure(svg) {
    // Seconds per phase, from the engine's own log lines (first start: run r1; now: the product app's last start, 2026-12-13).
    const ROWS = [
      { name: 'FIRST START', stages: [
        ['init', 64, 'Starting the container and the engine', ''],
        ['read', 465, 'Reading the Engram tables', '189 GiB through a file mapping, on one thread'],
        ['compile', 315, 'Compiling the hyper-connection kernels', ''],
        ['repack', 534, 'Repacking 15,360 experts', '269 GiB into the layout the 4-bit kernel reads, then saved'],
        ['compile', 564, 'Capturing the decode graph', 'and compiling more kernels on the way'],
        ['init', 48, 'Health checks and a first answer', '']] },
      { name: 'COLD START NOW', stages: [
        ['init', 67, 'Starting the container and the engine', ''],
        ['read', 120, 'Reading the dense weights', 'about 18 GiB'],
        ['read', 152, 'Reading the Engram tables', '189 GiB, direct reads on 16 threads'],
        ['read', 351, 'Reading the saved experts', '269 GiB, already repacked'],
        ['compile', 13, 'Capturing the decode graph', 'the kernels come from the saved cache'],
        ['init', 30, 'Health checks and a first answer', '']] },
    ];
    ROWS.forEach(r => { let a = 0; r.stages = r.stages.map(([id, d, label, note]) => { const s = { id, d, label, note, a, b: a + d }; a += d; return s; }); r.total = a; });
    const AX = 20, AW = 720, AMAX = 35 * 60, SIM = 2080, T = 12, xAt = s => AX + Math.min(s, AMAX) / AMAX * AW;
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const dur = d => d < 90 ? `${Math.round(d)} seconds` : `${(d / 60).toFixed(d < 600 ? 1 : 0).replace('.0', '')} minutes`;
    const STYLE = { init: { class: 'layer', 'fill-opacity': 0.32 }, read: { class: 'fillc' }, repack: { class: 'fillc', 'fill-opacity': 0.5 }, compile: { class: 'bill' } };
    ROWS.forEach((r, i) => {
      r.y = 34 + i * 104;
      el('text', { x: AX, y: r.y - 10, class: 'cap' }, svg, r.name);
      el('rect', { x: AX, y: r.y, width: AW, height: 28, rx: 4, class: 'track' }, svg);
      r.stages.forEach(s => { s.r = el('rect', { x: xAt(s.a) + 0.75, y: r.y, width: 0, height: 28, rx: 3, ...STYLE[s.id] }, svg); s.w = xAt(s.b) - xAt(s.a) - 1.5; });
      r.lab = el('text', { x: AX, y: r.y + 48, 'font-size': 14.5, 'font-weight': 600, class: 't-ink' }, svg, '');
      r.note = el('text', { x: AX, y: r.y + 66, 'font-size': 12.5, class: 't-mut' }, svg, '');
    });
    const AY = 34 + 2 * 104 + 6;
    el('line', { x1: AX, y1: AY, x2: AX + AW, y2: AY, stroke: 'var(--hair)', 'stroke-width': 1 }, svg);
    for (let m = 0; m <= 35; m += 5) {
      el('line', { x1: xAt(m * 60), y1: AY, x2: xAt(m * 60), y2: AY + 5, stroke: 'var(--hair)', 'stroke-width': 1 }, svg);
      el('text', { x: xAt(m * 60), y: AY + 19, class: 'mono t-mut', 'font-size': 10.5, 'text-anchor': m === 0 ? 'start' : m === 35 ? 'end' : 'middle' }, svg, m === 0 ? '0 min' : String(m));
    }
    const head = el('line', { x1: AX, y1: 28, x2: AX, y2: AY, class: 'head' }, svg), knob = el('circle', { cx: AX, cy: AY, r: 4.5, class: 'knob' }, svg);
    const LY = AY + 44;
    const leg = (x, st, txt) => { el('rect', { x, y: LY - 9, width: 10, height: 10, rx: 2, ...st }, svg); el('text', { x: x + 16, y: LY, 'font-size': 12.5, class: 't-mut' }, svg, txt); };
    const clock = el('text', { x: 740, y: LY, class: 'mono t-ink', 'font-size': 11.5, 'text-anchor': 'end' }, svg, '');
    leg(20, STYLE.read, 'reading weights from storage'); leg(232, STYLE.repack, 'repacking experts'); leg(378, STYLE.compile, 'compiling kernels'); leg(520, STYLE.init, 'starting up');
    function draw(t) {
      const s = Math.min(SIM, t / (T - 1.5) * SIM);
      ROWS.forEach(r => {
        r.stages.forEach(st => st.r.setAttribute('width', Math.max(0, st.w * clamp((s - st.a) / st.d)).toFixed(1)));
        const cur = r.stages.find(st => s < st.b), done = !cur;
        r.lab.textContent = done ? `Ready after ${Math.round(r.total / 60)} minutes` : cur.label;
        r.note.textContent = done ? '' : `${dur(cur.d)}${cur.note ? ' · ' + cur.note : ''}`;
      });
      const x = xAt(s);
      head.setAttribute('x1', x); head.setAttribute('x2', x); knob.setAttribute('cx', x);
      clock.textContent = `${fmt(s)} ELAPSED`;
    }
    const f = { t: reduce ? (T - 1.5) * 0.3 : 0, playing: !reduce, speed: 0.5, T, rate: 1.6, draw };
    const label = controls('start', f);
    scrubber(svg, f, { x: AX - 6, y: 24, width: AW + 12, height: AY - 24 + 24 }, T, x => clamp((x - AX) / AW) * AMAX / SIM * (T - 1.5), (t, dir, big) => t + dir * (big ? 1 : 0.15), draw, label);
    return f;
  }

  const IDS = ['fit', 'route', 'paging', 'users', 'start'];
  const figs = [fitFigure, routeFigure, pagingFigure, usersFigure, startFigure].map((make, i) => make(document.getElementById(`fig-${IDS[i]}`)));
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
