/* Interactive figures for "The Case for the Own-Your-Own-Intelligence Era". Plain DOM code with no dependencies:
   put <figure class="ef-fig" data-ef="share"></figure> (or coinbase, lag, ptb, loop, cost) on the page, load
   essay-figures.css, and call mountEssayFigures() once the markup is there. It draws every figure at the width it
   has, redraws on resize, and returns a function that stops everything and clears what it drew. */
export function mountEssayFigures(root = document) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const h = (tag, attrs, parent, text) => { const n = document.createElement(tag); for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = s => { const [y, m, d] = s.split('-').map(Number); return `${MONTHS[m - 1]}\u00a0${d}, ${y}`; };
  const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
  const cleanups = [];

  /* ---------- the parts every figure shares ---------- */
  // The card: plate, title, optional tabs and legend, the plot, and the caption.
  function frame(fig, o) {
    fig.textContent = '';
    const stage = h('div', { class: 'ef-stage' }, fig);
    const head = h('div', { class: 'ef-head' }, stage), hl = h('div', {}, head);
    h('p', { class: 'ef-plate' }, hl, o.plate);
    const title = h('p', { class: 'ef-title' }, hl, o.title);
    let seg = null;
    if (o.tabs) {
      seg = h('div', { class: 'ef-seg', role: 'tablist', 'aria-label': o.tabsLabel }, stage);
      const btns = o.tabs.map((t, i) => {
        const b = h('button', { type: 'button', role: 'tab', 'aria-selected': i === 0, tabindex: i ? -1 : 0 }, seg, t);
        b.addEventListener('click', () => { btns.forEach((x, j) => { x.setAttribute('aria-selected', j === i); x.setAttribute('tabindex', j === i ? 0 : -1); }); o.onTab(i); });
        b.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = btns[(i + d + btns.length) % btns.length]; n.focus(); n.click(); e.preventDefault(); } });
        return b;
      });
    }
    const legend = o.legend ? h('ul', { class: 'ef-legend' }, stage) : null;
    const plot = h('div', { class: 'ef-plot' }, stage);
    
    const tip = h('div', { class: 'ef-tip', role: 'status', 'aria-live': 'polite' }, stage);
    const cap = h('figcaption', {}, fig);
    (o.caption || []).forEach(c => { if (typeof c === 'string') cap.appendChild(document.createTextNode(c)); else h('a', { href: c.href, target: '_blank', rel: 'noopener' }, cap, c.t); });
    const setLegend = items => { if (!legend) return; legend.textContent = ''; items.forEach(it => { const li = h('li', it.k ? { 'data-k': it.k } : {}, legend); const i = h('i', { class: it.mark || '' }, li); i.style.color = it.color; li.appendChild(document.createTextNode(it.name)); if (it.k && o.onHot) { li.addEventListener('pointerenter', () => o.onHot(it.k)); li.addEventListener('pointerleave', () => o.onHot(null)); } }); };
    if (o.legend) setLegend(o.legend);
    // lines: [{ b }, { k }, { t }, { m }] become bold, strong, plain and small rows. Text only, never markup.
    // The tooltip sits above the pointer, or below it when that would cover the title; `under` is where "below" starts.
    const show = (lines, cx, cy, under) => {
      tip.textContent = '';
      lines.forEach(l => { if (l.b != null) h('b', {}, tip, l.b); else if (l.k != null) h('span', { class: 'k' }, tip, l.k); else if (l.m != null) h('span', { class: 'm' }, tip, l.m); else h('span', {}, tip, l.t); });
      const r = stage.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, roof = plot.offsetTop - 4;
      let x = cx - r.left + 14, y = cy - r.top - th - 12;
      if (x + tw > r.width - 6) x = cx - r.left - tw - 14;
      if (x < 6) x = 6;
      if (y < roof) y = (under == null ? cy + 18 : under + 10) - r.top;
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; tip.classList.add('on');
    };
    const hide = () => tip.classList.remove('on');
    return { stage, plot, title, setLegend, show, hide, setTitle: t => { title.textContent = t; } };
  }
  // Draw at the plot's real width, and again whenever that width changes.
  function responsive(plot, draw) {
    let last = -1;
    const run = () => { const w = Math.round(plot.clientWidth); if (w > 0 && w !== last) { last = w; draw(w); } };
    run();
    const ro = 'ResizeObserver' in window ? new ResizeObserver(run) : null;
    if (ro) ro.observe(plot); else window.addEventListener('resize', run);
    cleanups.push(() => { if (ro) ro.disconnect(); else window.removeEventListener('resize', run); });
    return () => { last = -1; run(); };
  }
  // Hover, focus and touch on a mark: light up everything with the same key, and show its tooltip.
  function hot(svg, key) { svg.classList.toggle('has-hot', key != null); svg.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('is-hot', key != null && (n.getAttribute('data-k') === key || n.getAttribute('data-g') === key))); }
  function interactive(node, F, svg, key, lines) {
    const at = e => { hot(svg, key); F.show(lines(), e.clientX, e.clientY); };
    node.addEventListener('pointerenter', at); node.addEventListener('pointermove', at);
    node.addEventListener('pointerleave', () => { hot(svg, null); F.hide(); });
    node.addEventListener('focus', () => { const r = node.getBoundingClientRect(); hot(svg, key); F.show(lines(), r.left + r.width / 2, r.top, r.bottom); });
    node.addEventListener('blur', () => { hot(svg, null); F.hide(); });
  }
  // One tab stop per plot: the arrow keys move between its marks.
  function rove(svg) {
    const ms = [...svg.querySelectorAll('g[tabindex]')];
    ms.forEach((m, i) => {
      m.setAttribute('tabindex', i ? -1 : 0);
      m.addEventListener('keydown', e => { const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const n = ms[(i + d + ms.length) % ms.length]; ms.forEach(x => x.setAttribute('tabindex', x === n ? 0 : -1)); n.focus(); e.preventDefault(); });
    });
  }
  // Keep labels at least `gap` apart, moving each as little as possible.
  function spread(ys, gap) {
    const o = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 8; pass++) for (let i = 1; i < o.length; i++) { const d = o[i].y - o[i - 1].y; if (d < gap) { const m = (gap - d) / 2; o[i - 1].y -= m; o[i].y += m; } }
    const out = []; o.forEach(p => { out[p.i] = p.y; }); return out;
  }

  /* ---------- Figure 1: the two largest labs' share of enterprise API spending ---------- */
  function shareFigure(fig) {
    const S = [
      { k: 'anthropic', name: 'Anthropic', a: 40, b: 55, c: 'var(--ef-b)' }, { k: 'openai', name: 'OpenAI', a: 27, b: 31, c: 'var(--ef-b)' },
      { k: 'google', name: 'Google', a: 21, b: 9, c: 'var(--ef-n)' }, { k: 'others', name: 'All others', a: 12, b: 5, c: 'var(--ef-n)' },
    ];
    const F = frame(fig, {
      plate: 'Share of enterprise LLM API spending',
      title: 'Two labs went from 67% to 86% of enterprise API spending.',
      caption: ['Source: ', { t: 'Menlo Ventures', href: 'https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/' }, '.'],
    });
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, H = 232, top = 10, bot = 30, xL = narrow ? 46 : W * 0.26, xR = narrow ? W - 112 : W * 0.66, y = v => top + (H - top - bot) * (1 - v / 60);
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': S.map(s => `${s.name} ${s.a}% in 2025, ${s.b}% in 2026`).join('; ') }, F.plot);
      [[xL, '2025'], [xR, '2026']].forEach(([x, t]) => { el('line', { x1: x, x2: x, y1: y(60), y2: y(0), class: 'axis' }, svg); el('text', { x, y: H - 8, class: 'tick', 'text-anchor': 'middle' }, svg, t); });
      const ya = spread(S.map(s => y(s.a)), 16), yb = spread(S.map(s => y(s.b)), 17);
      S.forEach((s, i) => {
        const g = el('g', { 'data-k': s.k, tabindex: 0, role: 'img', 'aria-label': `${s.name}: ${s.a}% to ${s.b}%` }, svg);
        el('line', { x1: xL, y1: y(s.a), x2: xR, y2: y(s.b), stroke: s.c, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
        [[xL, s.a], [xR, s.b]].forEach(([x, v]) => el('circle', { cx: x, cy: y(v), r: 5, fill: s.c, stroke: 'var(--ef-paper)', 'stroke-width': 2 }, g));
        el('text', { x: xL - 12, y: ya[i] + 4.5, 'text-anchor': 'end', 'font-size': 13.5, class: 'mono' }, g, `${s.a}%`);
        const t = el('text', { x: xR + 12, y: yb[i] + 4.5, 'font-size': 14 }, g);
        el('tspan', { class: 'mono ink', 'font-weight': 500, 'font-size': 13.5 }, t, `${s.b}%`); el('tspan', { dx: 8 }, t, s.name);
        el('line', { x1: xL, y1: y(s.a), x2: xR, y2: y(s.b), stroke: 'transparent', 'stroke-width': 22 }, g);
        const on = () => hot(svg, s.k), off = () => hot(svg, null);
        g.addEventListener('pointerenter', on); g.addEventListener('pointerleave', off); g.addEventListener('focus', on); g.addEventListener('blur', off);
      });
      rove(svg);
    });
  }

  /* ---------- Figure 2: what a model upgrade did on Coinbase's fraud benchmark ---------- */
  function coinbaseFigure(fig) {
    const NF = 813; // confirmed fraudulent payments in the benchmark
    // change in percentage points for recall, recall by dollars, precision and F1; null where only the direction was reported
    const UP = [
      { k: 'sonnet', a: 'Sonnet 4.6', b: 'Sonnet 5', v: [-22.2, -22.9, null, null] },
      { k: 'gpt', a: 'GPT-5.4', b: 'GPT-5.6 Sol', v: [-20.7, -21.8, 11.5, -6.1] },
      { k: 'opus', a: 'Opus 4.5', b: 'Opus 5', v: [-0.8, -1.9, -8.7, -5.5] },
    ], MEASURES = ['Recall', 'Recall by dollars', 'Precision', 'F1'];
    const F = frame(fig, {
      plate: 'Coinbase fraud benchmark · 813 fraudulent payments',
      title: 'Two of three newer models caught far less of the same fraud.',
      caption: ['Orange dots are payments the newer model no longer caught, estimated from the reported change in recall. Source: ', { t: 'Coinbase', href: 'https://www.coinbase.com/blog/part-two-owning-intelligence-series' }, '.'],
    });
    let prog = reduce ? 1 : 0, paint = () => {}, started = reduce, raf = 0;
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, n = narrow ? 1 : 3, gap = narrow ? 0 : 36, cw = (W - gap * (n - 1)) / n;
      const cols = Math.floor(cw / (narrow ? 6 : 6.6)), pitch = cw / cols, gh = Math.ceil(NF / cols) * pitch, rad = pitch * 0.34, R = +rad.toFixed(2);
      const headH = 48, blockH = headH + gh, vgap = 26, H = narrow ? UP.length * blockH + (UP.length - 1) * vgap : blockH;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': UP.map(u => `${u.a} to ${u.b}: about ${Math.round(-u.v[0] * NF / 100)} fewer of the ${NF} fraudulent payments caught`).join('. ') }, F.plot);
      const dots = (x0, y0, from, to) => { let d = ''; for (let j = from; j < to; j++) { const cx = x0 + (j % cols) * pitch + pitch / 2, cy = y0 + Math.floor(j / cols) * pitch + pitch / 2; d += `M${(cx - rad).toFixed(1)},${cy.toFixed(1)}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0Z`; } return d; };
      const cells = UP.map((u, i) => {
        const x0 = narrow ? 0 : i * (cw + gap), y0 = narrow ? i * (blockH + vgap) : 0, N = Math.round(-u.v[0] * NF / 100);
        const g = el('g', { 'data-k': u.k, tabindex: 0, role: 'img', 'aria-label': `${u.a} to ${u.b}: about ${N} fewer caught` }, svg);
        const t = el('text', { x: x0, y: y0 + 13, 'font-size': 14 }, g); el('tspan', { class: 'mut' }, t, `${u.a} → `); el('tspan', { class: 'ink', 'font-weight': 600 }, t, u.b);
        const s = el('text', { x: x0, y: y0 + 35, 'font-size': 13 }, g), num = el('tspan', { class: 'ink', 'font-size': 17, 'font-weight': 600 }, s, `≈${N}`); el('tspan', { dx: 6, class: 'mut' }, s, 'fewer caught');
        const rest = el('path', { fill: 'var(--ef-n)', opacity: 0.4 }, g), gone = el('path', { fill: 'var(--ef-b)' }, g);
        el('rect', { x: x0, y: y0, width: cw, height: blockH, class: 'hit' }, g);
        interactive(g, F, svg, u.k, () => [{ k: `${u.a} → ${u.b}` }].concat(MEASURES.map((m, j) => ({ t: `${m}: ${u.v[j] == null ? 'fell' : signed(u.v[j]) + ' points'}` }))));
        return { x0, y0: y0 + headH, N, rest, gone, num };
      });
      paint = p => cells.forEach(c => { const k = Math.round(c.N * p); c.gone.setAttribute('d', dots(c.x0, c.y0, 0, k)); c.rest.setAttribute('d', dots(c.x0, c.y0, k, NF)); c.num.textContent = `≈${k}`; });
      paint(prog); rove(svg);
    });
    // count the lost payments in the first time the figure is on screen
    if (!started && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting || started) return; started = true; io.disconnect(); const t0 = performance.now();
        const step = now => { prog = ease(clamp((now - t0) / 1100)); paint(prog); if (prog < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
      }), { threshold: 0.35 });
      io.observe(fig); cleanups.push(() => { io.disconnect(); cancelAnimationFrame(raf); });
    } else { prog = 1; paint(1); }
  }

  // A plot where the pointer only has to be near a mark: the nearest one lights up and shows its tooltip.
  function nearest(svg, F, W, H, marks, lines) {
    const over = el('rect', { x: 0, y: 0, width: W, height: H, class: 'hit' }, svg);
    const at = e => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      let m = null, md = 1e9; marks.forEach(d => { const q = Math.hypot(d.cx - x, d.cy - y); if (q < md) { md = q; m = d; } });
      if (m && md < 50) { hot(svg, m.k); F.show(lines(m), r.left + m.cx * r.width / W, r.top + m.cy * r.height / H); } else { hot(svg, null); F.hide(); }
    };
    over.addEventListener('pointermove', at); over.addEventListener('pointerdown', at);
    over.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hot(svg, null); F.hide(); } });
  }

  /* ---------- Figure 3: how far behind the closed frontier each record-setting open model was ---------- */
  function lagFigure(fig) {
    // [open model, weights released, days behind, closed model that got to its score first]; Kimi K3 comes from a different index
    const FR = [
      ['Llama 65B', '2023-02-24', 86, 'GPT-3.5 Turbo'], ['Llama 2 7B', '2023-07-18', 126, 'GPT-4'], ['Llama 3.1 405B', '2024-07-23', 141, 'Claude 3 Opus'],
      ['Qwen2.5 72B', '2024-09-19', 199, 'Claude 3 Opus'], ['DeepSeek V3', '2024-12-26', 297, 'Claude 3 Opus'], ['DeepSeek R1', '2025-01-20', 130, 'o1-preview'],
      ['QwQ 32B', '2025-03-05', 174, 'o1-preview'], ['DeepSeek V3 0324', '2025-03-25', 194, 'o1-preview'], ['DeepSeek R1 0528', '2025-05-28', 174, 'o1'],
      ['Qwen3 235B', '2025-07-25', 232, 'o1'], ['gpt-oss-120b', '2025-08-05', 162, 'Claude 3.7 Sonnet'], ['DeepSeek V3.1 Terminus', '2025-09-22', 210, 'Claude 3.7 Sonnet'],
      ['MiniMax-M2', '2025-10-26', 193, 'o3'], ['Kimi K2 Thinking', '2025-11-06', 119, 'Grok 4'], ['DeepSeek V3.2', '2025-12-01', 118, 'Claude 4.1 Opus'],
      ['GLM-4.7', '2025-12-22', 137, 'GPT-5'], ['Kimi K2.5', '2026-01-27', 75, 'GPT-5.1'], ['GLM-5', '2026-02-11', 85, 'Gemini 3 Pro'],
      ['GLM-5.1', '2026-04-07', 134, 'Claude Opus 4.5'], ['Kimi K2.6', '2026-04-20', 74, 'GPT-5.3 Codex'], ['DeepSeek V4 Pro', '2026-04-24', 66, 'Claude Sonnet 4.6'],
      ['MiniMax-M3', '2026-06-01', 104, 'Claude Sonnet 4.6'], ['GLM-5.2', '2026-06-16', 103, 'GPT-5.4'], ['Kimi K3', '2026-07-27', 95, null],
    ].map(r => ({ name: r[0], d: r[1], lag: r[2], prop: r[3], k: r[0] }));
    const LABEL = new Set(['DeepSeek V3', 'Kimi K3']), MO = 30.44;
    const F = frame(fig, {
      plate: 'Time behind the closed frontier',
      title: 'Open models are closing the gap: they now trail by two to four months.',
      caption: ['Each dot is an open-weights model that set a record on the Artificial Analysis index. Sources: ', { t: 'Yaroslav Bulatov', href: 'https://yaroslavvb.github.io/artificial-analysis-oss-lag/' }, ', ', { t: 'Sebastian Raschka', href: 'https://sebastianraschka.com/blog/2026/how-far-behind-are-open-weight-models.html' }, '.'],
    });
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, H = narrow ? 250 : 290, mL = 26, mR = 60, mT = 12, mB = 28, d0 = day('2022-11-15'), d1 = day('2026-08-15');
      const X = d => mL + (W - mL - mR) * (d - d0) / (d1 - d0), Y = v => mT + (H - mT - mB) * (1 - v / (10.4 * MO));
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Days between a closed model reaching a score and an open-weights model matching it: ' + FR.map(r => `${r.name} ${r.lag}`).join(', ') }, F.plot);
      el('rect', { x: mL, y: Y(4 * MO), width: W - mL - mR, height: Y(2 * MO) - Y(4 * MO), fill: 'var(--ef-a)', opacity: 0.1 }, svg);
      [0, 2, 4, 6, 8, 10].forEach(m => { el('line', { x1: mL, x2: W - mR, y1: Y(m * MO), y2: Y(m * MO), class: m ? 'grid' : 'axis' }, svg); el('text', { x: mL - 8, y: Y(m * MO) + 4, class: 'tick', 'text-anchor': 'end' }, svg, m); });
      el('text', { x: mL + 6, y: Y(10 * MO) - 5, class: 'tick' }, svg, 'months behind');
      [2023, 2024, 2025, 2026].forEach(yr => el('text', { x: X(day(`${yr}-01-01`)), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, svg, yr));
      const marks = FR.map(r => {
        const cx = X(day(r.d)), cy = Y(r.lag), g = el('g', { 'data-k': r.k }, svg);
        el('circle', { cx, cy, r: 4.5, fill: r.prop ? 'var(--ef-a)' : 'var(--ef-paper)', stroke: r.prop ? 'var(--ef-paper)' : 'var(--ef-a)', 'stroke-width': r.prop ? 1.5 : 2 }, g);
        if (LABEL.has(r.name)) el('text', { x: cx + 9, y: cy + 4.5, 'font-size': 13 }, g, r.name);
        return { cx, cy, k: r.k, r };
      });
      nearest(svg, F, W, H, marks, m => [{ b: `${m.r.lag} days` }, { k: m.r.name }, { t: m.r.prop ? `behind ${m.r.prop}, released ${fmtDate(m.r.d)}` : `released ${fmtDate(m.r.d)}; measured on a different index` }]);
    });
  }

  /* ---------- Figure 4: AI agents doing the post-training themselves ---------- */
  function ptbFigure(fig) {
    const BASE = 8.0, INST = 48.4;
    // each agent that took the top score: [model, date it joined the leaderboard, score on v1.2]
    const A = [['Gemini 3.1 Pro', '2026-02-20', 18.1], ['Opus 4.7', '2026-04-24', 24.3], ['Opus 4.8', '2026-06-09', 31.0], ['Opus 5', '2026-07-28', 35.7], ['Opus 5.5', '2026-09-30', 43.8], ['Fable 5.2', '2026-11-12', 44.6]]
      .map(r => ({ name: r[0], d: r[1], v: r[2], k: r[0] }));
    const LABEL = new Set(['Gemini 3.1 Pro', 'Opus 4.8', 'Fable 5.2']);
    const F = frame(fig, {
      plate: 'PostTrainBench · best AI agent so far',
      title: 'AI agents now close 90% of the gap to lab-tuned models.',
      caption: ['Each agent gets 10 hours on one GPU to post-train small open models. Source: ', { t: 'PostTrainBench', href: 'https://posttrainbench.com' }, '.'],
    });
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, H = narrow ? 260 : 300, mL = 0, mR = narrow ? 8 : 16, mT = 26, mB = 28, d0 = day('2026-02-01'), d1 = day('2026-12-10');
      const X = d => mL + (W - mL - mR) * (d - d0) / (d1 - d0), Y = v => mT + (H - mT - mB) * (1 - v / 50);
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `Best PostTrainBench score over 2026. Untuned base models ${BASE}, lab-tuned models ${INST}. ` + A.map(a => `${a.name} ${a.v}`).join(', ') }, F.plot);
      ['2026-02-01', '2026-04-01', '2026-06-01', '2026-08-01', '2026-10-01', '2026-12-01'].forEach((s, i) => el('text', { x: X(day(s)), y: H - 8, class: 'tick', 'text-anchor': i ? 'middle' : 'start' }, svg, MONTHS[+s.slice(5, 7) - 1]));
      const xe = X(day('2026-12-06'));
      let dA = `M${X(day(A[0].d))},${Y(BASE)}`, dL = '';
      A.forEach((a, i) => { const x = X(day(a.d)); dA += `V${Y(a.v)}H${i < A.length - 1 ? X(day(A[i + 1].d)) : xe}`; dL += `${i ? 'H' + x : 'M' + x + ',' + Y(a.v)}V${Y(a.v)}`; });
      el('path', { d: dA + `V${Y(BASE)}Z`, fill: 'var(--ef-a)', opacity: 0.1 }, svg);
      [[INST, `Lab-tuned models · ${INST}`, -7], [BASE, `Untuned · ${BASE.toFixed(1)}`, 16]].forEach(([v, t, dy]) => { el('line', { x1: mL, x2: W - mR, y1: Y(v), y2: Y(v), stroke: 'var(--ef-ink2)', 'stroke-width': 1.2 }, svg); el('text', { x: mL, y: Y(v) + dy, 'font-size': 12.5, class: 'ink', 'font-weight': 500 }, svg, t); });
      el('path', { d: dL + `H${xe}`, fill: 'none', stroke: 'var(--ef-a)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      const marks = A.map((a, i) => {
        const cx = X(day(a.d)), cy = Y(a.v), g = el('g', { 'data-k': a.k }, svg), last = i === A.length - 1;
        el('circle', { cx, cy, r: 5, fill: 'var(--ef-a)', stroke: 'var(--ef-paper)', 'stroke-width': 2 }, g);
        if (LABEL.has(a.name)) { const t = el('text', { x: last ? cx + 4 : cx - 9, y: i && !last ? cy - 9 : cy + 20, 'text-anchor': i ? 'end' : 'start', 'font-size': 12.5 }, g); if (!i) t.setAttribute('x', cx - 4); const two = last && narrow; if (two) t.setAttribute('x', xe); el('tspan', {}, t, a.name + (two ? '' : ' ')); el('tspan', two ? { class: 'mono ink', 'font-weight': 500, x: xe, dy: 16 } : { class: 'mono ink', 'font-weight': 500 }, t, a.v.toFixed(1)); }
        return { cx, cy, k: a.k, a };
      });
      nearest(svg, F, W, H, marks, m => [{ b: m.a.v.toFixed(1) }, { k: m.a.name }, { t: `${Math.round(100 * (m.a.v - BASE) / (INST - BASE))}% of the gap, ${fmtDate(m.a.d)}` }]);
    });
  }

  /* ---------- Figure 5: where the training signal comes from (a static flow diagram) ---------- */
  function flowFigure(fig) {
    const P = [
      { cap: 'A COMPANY\'S OWN MODEL', back: 'retrained on the outcomes', own: true },
      { cap: 'A LAB\'S MODEL', back: 'the outcomes never reach the lab', own: false },
    ];
    const F = frame(fig, { plate: 'Where the training signal comes from', title: 'Only the company that deploys a model sees how its decisions turn out.' });
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, gap = narrow ? 0 : 44, pw = narrow ? W : (W - gap) / 2, PH = 126, vgap = 26, H = narrow ? 2 * PH + vgap : PH;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Two flows. In a company\'s own model, a request goes to the model, the outcome becomes known, and the model is retrained on the outcomes. With a lab\'s model, the outcomes never reach the lab.' }, F.plot);
      P.forEach((p, pi) => {
        const x0 = narrow ? 0 : pi * (pw + gap), y0 = narrow ? pi * (PH + vgap) : 0, ag = 30, nw = (pw - 2 * ag) / 3, nh = 42, ny = y0 + 28, cy = ny + nh / 2, c = p.own ? 'var(--ef-a)' : 'var(--ef-n)';
        el('text', { x: x0, y: y0 + 11, class: 'cap' }, svg, p.cap);
        ['Request', 'Model', 'Outcome'].forEach((name, i) => {
          const x = x0 + i * (nw + ag);
          el('rect', { x, y: ny, width: nw, height: nh, rx: 9, fill: i === 1 ? 'var(--ef-soft)' : 'none', stroke: i === 1 ? 'var(--ef-ink)' : 'var(--ef-n)', 'stroke-width': 1.3 }, svg);
          el('text', { x: x + nw / 2, y: cy + 5, 'text-anchor': 'middle', 'font-size': 14.5, 'font-weight': i === 1 ? 600 : 500, class: 'ink' }, svg, name);
          if (i < 2) { const a = x + nw + 5, b = x + nw + ag - 5; el('path', { d: `M${a},${cy}H${b}M${b - 5},${cy - 4.5}L${b},${cy}L${b - 5},${cy + 4.5}`, fill: 'none', stroke: 'var(--ef-ink2)', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg); }
        });
        // the way back, from the outcome to the model: closed for the company, broken for the lab
        const xo = x0 + 2 * (nw + ag) + nw / 2, xm = x0 + nw + ag + nw / 2, yb = ny + nh + 30, top = ny + nh + 5;
        el('path', { d: `M${xo},${top}V${yb - 8}a8,8 0 0 1 -8,8H${xm + 8}a8,8 0 0 1 -8,-8V${top}`, fill: 'none', stroke: c, 'stroke-width': p.own ? 2 : 1.5, 'stroke-dasharray': p.own ? null : '3 5', 'stroke-linecap': 'round' }, svg);
        if (p.own) el('path', { d: `M${xm - 5},${top + 6}L${xm},${top}L${xm + 5},${top + 6}`, fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        else { const cx = (xo + xm) / 2; el('rect', { x: cx - 10, y: yb - 10, width: 20, height: 20, fill: 'var(--ef-paper)' }, svg); el('path', { d: `M${cx - 5},${yb - 5}l10,10M${cx + 5},${yb - 5}l-10,10`, stroke: 'var(--ef-b)', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg); }
        el('text', { x: (xo + xm) / 2, y: yb + 24, 'text-anchor': 'middle', 'font-size': 13.5, class: p.own ? 'ink' : 'mut' }, svg, p.back);
      });
    });
  }

  /* ---------- Figure 6: what it costs to serve a post-trained model ---------- */
  function costFigure(fig) {
    const T = [
      { who: 'Harvey', pct: 10, frac: '1/10', said: 'About one-tenth the cost per cell', vs: 'against the strongest baseline models', q: 'Answer quality up 3.6 points, citation quality up 12.1', src: 'Harvey', href: 'https://www.harvey.ai/blog/post-training-update-harvey-tenet' },
      { who: 'Decagon', pct: 17, frac: '1/6', said: 'Nearly six times lower cost per turn', vs: 'against closed models such as GPT-5 mini', q: 'Quality reported as preserved', src: 'Together AI', href: 'https://www.together.ai/customers/decagon' },
      { who: 'Intercom', pct: 20, frac: '1/5', said: 'Roughly one-fifth the cost', vs: 'against using frontier models directly', q: 'Resolution rate 73.1%, against 71.1% for GPT-5.4', src: 'VentureBeat', href: 'https://venturebeat.com/technology/intercoms-new-post-trained-fin-apex-1-0-beats-gpt-5-4-and-claude-sonnet-4-6' },
      { who: 'EliseAI', pct: 40, frac: '2/5', said: 'About 60% lower inference cost', vs: 'against the closed APIs it used before', q: 'Accuracy reported to match or exceed frontier models', src: 'Baseten', href: 'https://www.baseten.co/resources/customers/how-eliseai-trains-specialized-models' },
    ];
    const caption = ['Each full bar is the cost of the model that company replaced. Sources: '];
    T.forEach((t, i) => { caption.push({ t: t.src, href: t.href }); caption.push(i < T.length - 1 ? ', ' : '.'); });
    const F = frame(fig, { plate: 'Reported cost to serve a post-trained model', title: 'Post-\u2060trained models serve at a tenth to two-\u2060fifths of the old cost, at similar or better quality.', caption });
    const rows = h('div', { class: 'ef-rows', role: 'list' }, F.plot);
    T.forEach(t => {
      const b = h('div', { class: 'ef-row', role: 'listitem', tabindex: 0, 'aria-label': `${t.who}: about ${t.frac} of the cost. ${t.said}, ${t.vs}. ${t.q}.` }, rows);
      h('span', { class: 'who' }, b, t.who);
      const track = h('span', { class: 'ef-track' }, b); track.style.setProperty('--w', t.pct + '%'); h('i', {}, track); h('em', {}, track, `≈${t.frac}`);
      const lines = [{ b: t.said }, { t: t.vs }, { t: t.q }];
      const at = e => F.show(lines, e.clientX, e.clientY);
      b.addEventListener('pointerenter', at); b.addEventListener('pointermove', at); b.addEventListener('pointerleave', F.hide);
      b.addEventListener('focus', () => { const r = b.getBoundingClientRect(); F.show(lines, r.left + r.width / 2, r.top, r.bottom); }); b.addEventListener('blur', F.hide);
    });
    // the bars grow in the first time the figure is on screen
    if (reduce || !('IntersectionObserver' in window)) rows.classList.add('in');
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { rows.classList.add('in'); io.disconnect(); } }), { threshold: 0.4 }); io.observe(fig); cleanups.push(() => io.disconnect()); }
  }

  const BUILD = { share: shareFigure, coinbase: coinbaseFigure, lag: lagFigure, ptb: ptbFigure, loop: flowFigure, cost: costFigure };
  root.querySelectorAll('figure.ef-fig[data-ef]').forEach(fig => { const b = BUILD[fig.dataset.ef]; if (b) b(fig); });
  return () => { cleanups.forEach(c => c()); root.querySelectorAll('figure.ef-fig[data-ef]').forEach(fig => { fig.textContent = ''; }); };
}
