/* Interactive figures for "The Case for the Own-Your-Own-Intelligence Era". Plain DOM code with no dependencies:
   put <figure class="ef-fig" data-ef="share"></figure> (or coinbase, lag, ptb, loop, cost) on the page, load
   essay-figures.css, and call mountEssayFigures() once the markup is there. It draws every figure at the width it
   has, redraws on resize, and returns a function that stops everything and clears what it drew. */
export function mountEssayFigures(root = document) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const h = (tag, attrs, parent, text) => { const n = document.createElement(tag); for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = p => p * p * (3 - 2 * p), lerp = (a, b, p) => a + (b - a) * p;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const day = s => Date.parse(s + 'T00:00:00Z') / 864e5;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtDate = s => { const [y, m, d] = s.split('-').map(Number); return `${MONTHS[m - 1]}\u00a0${d}, ${y}`; };
  const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
  const cleanups = [];

  /* ---------- the parts every figure shares ---------- */
  // The card: plate, title, optional tabs, the plot, a footer with a hint and controls, and the caption.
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
    const bar = h('div', { class: 'ef-bar' }, stage), hint = h('span', { class: 'ef-hint' }, bar, o.hint || ''), ctl = h('span', { class: 'ef-ctl' }, bar);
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
    return { stage, plot, hint, ctl, title, setLegend, show, hide, setTitle: t => { title.textContent = t; } };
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

  /* ---------- Figure 1: who is taking the spending, and who is doing the work ---------- */
  function shareFigure(fig) {
    const C = { frontier: 'var(--ef-b)', open: 'var(--ef-a)', small: 'var(--ef-n)' };
    const VIEWS = [
      { title: 'Anthropic and OpenAI went from 67% to 86% of what enterprises spend on model APIs.',
        legend: [{ k: 'top2', name: 'Anthropic and OpenAI', color: C.frontier }, { k: 'rest', name: 'Everyone else', color: C.small }],
        panels: [
          { cap: 'SHARE OF ENTERPRISE LLM API SPENDING', what: 'share of LLM API spending', series: [{ k: 'anthropic', g: 'top2', name: 'Anthropic', a: 40, b: 55, c: C.frontier }, { k: 'openai', g: 'top2', name: 'OpenAI', a: 27, b: 31, c: C.frontier }, { k: 'google', g: 'rest', name: 'Google', a: 21, b: 9, c: C.small }, { k: 'others', g: 'rest', name: 'All others', a: 12, b: 5, c: C.small }] },
        ] },
      { title: 'Frontier models now take 63% of enterprise AI spending. Open models handle more of the tokens than a year ago, for a smaller share of the money.',
        legend: [{ k: 'frontier', name: 'Frontier models', color: C.frontier }, { k: 'small', name: 'Smaller closed models', color: C.small }, { k: 'open', name: 'Open models', color: C.open }],
        panels: [
          { cap: 'SHARE OF ENTERPRISE AI SPENDING', what: 'share of spending', note: 'the rest is not broken out', series: [{ k: 'frontier', name: 'Frontier', a: 35, b: 63 }, { k: 'open', name: 'Open', a: 6, b: 4 }] },
          { cap: 'SHARE OF TOKENS', what: 'share of tokens', series: [{ k: 'frontier', name: 'Frontier', a: 18, b: 42 }, { k: 'small', name: 'Smaller closed', a: 29, b: 13 }, { k: 'open', name: 'Open', a: 11, b: 19 }] },
        ] },
    ];
    let view = 0, redraw = () => {};
    const F = frame(fig, {
      plate: 'Menlo Ventures · State of Enterprise AI · 2025 to 2026', title: VIEWS[0].title, legend: VIEWS[0].legend,
      tabs: ['By lab', 'By model tier'], tabsLabel: 'How the market is split', onTab: i => { view = i; F.setTitle(VIEWS[i].title); F.setLegend(VIEWS[i].legend); redraw(); },
      onHot: k => { const s = F.plot.querySelector('svg'); if (s) hot(s, k); },
      hint: 'Hover or tap a line for the change',
      caption: ['Tier shares compare the third quarter of 2025 with the third quarter of 2026; lab shares compare 2025 with September 2026. Frontier means each lab\'s top models, for example Fable, Opus and GPT-6 Astra. Menlo gives no spending figure for smaller closed models, calls the open category open-source, and "all others" is what remains after the three named labs. Source: ', { t: 'Menlo Ventures', href: 'https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/' }, '.'],
    });
    redraw = responsive(F.plot, W => {
      F.plot.textContent = '';
      const V = VIEWS[view], narrow = W < 560, n = V.panels.length, stack = narrow && n > 1;
      const PH = 250, top = V.panels.some(p => p.note) ? 46 : 30, bot = 28, gap = stack ? 26 : 36, pw = stack || n === 1 ? W : (W - gap) / 2, H = stack ? n * PH + (n - 1) * gap : PH;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': V.panels.map(p => `${p.cap.toLowerCase()}: ` + p.series.map(s => `${s.name} ${s.a}% to ${s.b}%`).join(', ')).join('. ') }, F.plot);
      V.panels.forEach((p, pi) => {
        const x0 = stack ? 0 : pi * (pw + gap), y0 = stack ? pi * (PH + gap) : 0;
        const one = n === 1 && !narrow, xL = x0 + (one ? pw * 0.22 : 46), xR = x0 + (one ? pw * 0.62 : pw - (narrow ? 122 : 132));
        const y = v => y0 + top + (PH - top - bot) * (1 - v / 70);
        el('text', { x: x0, y: y0 + 11, class: 'cap' }, svg, p.cap); if (p.note) el('text', { x: x0, y: y0 + 27, class: 'tick' }, svg, p.note);
        [0, 20, 40, 60].forEach(t => { el('line', { x1: xL, x2: xR, y1: y(t), y2: y(t), class: t ? 'grid' : 'axis' }, svg); });
        el('line', { x1: xL, x2: xL, y1: y(70), y2: y(0), class: 'axis' }, svg); el('line', { x1: xR, x2: xR, y1: y(70), y2: y(0), class: 'axis' }, svg);
        el('text', { x: xL, y: y(0) + 19, class: 'tick', 'text-anchor': 'middle' }, svg, '2025'); el('text', { x: xR, y: y(0) + 19, class: 'tick', 'text-anchor': 'middle' }, svg, '2026');
        const ya = spread(p.series.map(s => y(s.a)), 15), yb = spread(p.series.map(s => y(s.b)), 16);
        p.series.forEach((s, i) => {
          const c = s.c || C[s.k], g = el('g', { 'data-k': s.k, 'data-g': s.g || s.k, tabindex: 0, role: 'img', 'aria-label': `${s.name}: ${s.a}% to ${s.b}% ${p.what}` }, svg);
          el('line', { x1: xL, y1: y(s.a), x2: xR, y2: y(s.b), stroke: c, 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
          [[xL, s.a], [xR, s.b]].forEach(([x, v]) => el('circle', { cx: x, cy: y(v), r: 5, fill: c, stroke: 'var(--ef-paper)', 'stroke-width': 2 }, g));
          el('text', { x: xL - 11, y: ya[i] + 4.5, 'text-anchor': 'end', 'font-size': 13.5, class: 'mono' }, g, `${s.a}%`);
          const t = el('text', { x: xR + 11, y: yb[i] + 4.5, 'font-size': 13.5 }, g);
          el('tspan', { class: 'mono ink', 'font-weight': 500 }, t, `${s.b}%`); el('tspan', { dx: 7 }, t, s.name);
          el('line', { x1: xL, y1: y(s.a), x2: xR, y2: y(s.b), stroke: 'transparent', 'stroke-width': 22 }, g);
          interactive(g, F, svg, s.k, () => [{ b: `${s.a}% → ${s.b}%` }, { k: s.name === 'Frontier' ? 'Frontier models' : s.name === 'Open' ? 'Open models' : s.name === 'Smaller closed' ? 'Smaller closed models' : s.name }, { t: `${p.what[0].toUpperCase() + p.what.slice(1)}, ${s.b > s.a ? 'up' : 'down'} ${Math.abs(s.b - s.a)} points` }]);
        });
      });
      rove(svg);
    });
  }

  /* ---------- Figure 2: what a model upgrade did on Coinbase's fraud benchmark ---------- */
  function coinbaseFigure(fig) {
    const NF = 813; // confirmed fraudulent payments in the benchmark
    const UP = [{ k: 'sonnet', a: 'Sonnet 4.6', b: 'Sonnet 5' }, { k: 'gpt', a: 'GPT-5.4', b: 'GPT-5.6 Sol' }, { k: 'opus', a: 'Opus 4.5', b: 'Opus 5' }];
    // change in percentage points, one value per upgrade; null where the direction was reported without a figure
    const M = [
      { name: 'Recall', def: 'The share of the fraudulent payments that the model flagged.', v: [-22.2, -20.7, -0.8] },
      { name: 'Recall by dollars', def: 'The share of the fraud dollars that the model flagged (dollar-weighted recall).', v: [-22.9, -21.8, -1.9] },
      { name: 'Precision', def: 'The share of the model\'s flags that turned out to be fraud.', v: [null, 11.5, -8.7] },
      { name: 'F1', def: 'Recall and precision combined into one score.', v: [null, -6.1, -5.5] },
    ];
    const lost = i => Math.round(-M[0].v[i] * NF / 100);
    const F = frame(fig, {
      plate: 'Coinbase fraud benchmark · what changed after a model upgrade',
      title: 'On the same 813 fraudulent payments, two of the three newer models caught about 170 to 180 fewer than the models they replaced.',
      legend: [{ name: 'No longer caught after the upgrade (estimate)', color: 'var(--ef-b)', mark: 'dot' }, { name: 'The rest of the 813 fraudulent payments', color: 'var(--ef-n)', mark: 'dot' }],
      hint: 'Hover or tap a measure for what it means',
      caption: ['The benchmark replays 16,140 transactions from 7,293 users, of which 813 were confirmed fraudulent payments. Only the model version changed; the instructions and the risk policy stayed the same. Coinbase reports each change in percentage points and not the scores themselves, so the dot counts are worked out from the change in recall and are net: recall fell 22.2 points for Sonnet 5, which is about 180 of 813. Where a bar is missing, the direction was reported without a figure. Source: ', { t: 'Coinbase', href: 'https://www.coinbase.com/blog/part-two-owning-intelligence-series' }, '.'],
    });
    let prog = reduce ? 1 : 0, paint = () => {}, started = reduce, raf = 0;
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, n = narrow ? 1 : 3, gut = narrow ? 0 : 108, gap = narrow ? 0 : 26, cw = (W - gut - gap * (n - 1)) / n, lw = narrow ? 118 : 0;
      const cols = Math.floor(cw / (narrow ? 6 : 6.4)), pitch = cw / cols, gh = Math.ceil(NF / cols) * pitch, rad = pitch * 0.36, R = +rad.toFixed(2);
      const headH = 50, rowH = 24, mTop = headH + gh + 18, blockH = mTop + M.length * rowH, vgap = 34, H = narrow ? UP.length * blockH + (UP.length - 1) * vgap : blockH;
      const sc = Math.min(3.4, (cw - lw - 50) / 35.5); // pixels per percentage point
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': UP.map((u, i) => `${u.a} to ${u.b}: about ${lost(i)} fewer of the ${NF} fraudulent payments caught; ` + M.map(m => `${m.name.toLowerCase()} ${m.v[i] == null ? 'fell, no figure given' : signed(m.v[i]) + ' points'}`).join(', ')).join('. ') }, F.plot);
      if (!narrow) {
        ['EACH DOT IS', `ONE OF ${NF}`, 'FRAUDULENT', 'PAYMENTS'].forEach((t, j) => el('text', { x: 0, y: headH + 10 + j * 14, class: 'cap' }, svg, t));
        M.forEach((m, j) => el('text', { x: 0, y: mTop + j * rowH + rowH / 2 + 4, 'font-size': 12.5, class: 'mut' }, svg, m.name));
      }
      const dots = (x0, y0, from, to) => { let d = ''; for (let j = from; j < to; j++) { const cx = x0 + (j % cols) * pitch + pitch / 2, cy = y0 + Math.floor(j / cols) * pitch + pitch / 2; d += `M${(cx - rad).toFixed(1)},${cy.toFixed(1)}a${R},${R} 0 1,0 ${2 * R},0a${R},${R} 0 1,0 ${-2 * R},0Z`; } return d; };
      const cells = UP.map((u, i) => {
        const x0 = narrow ? 0 : gut + i * (cw + gap), y0 = narrow ? i * (blockH + vgap) : 0, N = lost(i);
        const g = el('g', { 'data-k': u.k, tabindex: 0, role: 'img', 'aria-label': `${u.a} to ${u.b}: about ${N} fewer of the ${NF} fraudulent payments caught` }, svg);
        const t = el('text', { x: x0, y: y0 + 13, 'font-size': 14 }, g); el('tspan', { class: 'mut' }, t, `${u.a} → `); el('tspan', { class: 'ink', 'font-weight': 600 }, t, u.b);
        const s = el('text', { x: x0, y: y0 + 37, 'font-size': 13 }, g), num = el('tspan', { class: 'ink', 'font-size': 19, 'font-weight': 600 }, s, `≈${N}`); el('tspan', { dx: 6, class: 'mut' }, s, 'fewer caught');
        const rest = el('path', { fill: 'var(--ef-n)', opacity: 0.5 }, g), gone = el('path', { fill: 'var(--ef-b)' }, g);
        el('rect', { x: x0, y: y0, width: cw, height: headH + gh, class: 'hit' }, g);
        interactive(g, F, svg, u.k, () => [{ b: `≈ ${N} of ${NF}` }, { k: `${u.a} → ${u.b}` }, { t: 'fewer fraudulent payments caught by the newer model, net.' }, { m: 'Worked out from the change in recall. Coinbase reports the change, not the count.' }]);
        // the four measures under the grid, on one scale with a shared zero
        const zx = x0 + lw + 23.5 * sc;
        el('line', { x1: zx, x2: zx, y1: y0 + mTop - 2, y2: y0 + mTop + M.length * rowH + 2, class: 'zero', 'data-k': u.k }, svg);
        M.forEach((m, j) => {
          const cy = y0 + mTop + j * rowH + rowH / 2, v = m.v[i], r = el('g', { 'data-k': u.k, tabindex: 0, role: 'img', 'aria-label': `${m.name}, ${u.a} to ${u.b}: ${v == null ? 'fell, no figure given' : signed(v) + ' points'}` }, svg);
          if (narrow) el('text', { x: x0, y: cy + 4, 'font-size': 12.5, class: 'mut' }, r, m.name);
          if (v == null) el('text', { x: x0 + cw, y: cy + 4, 'text-anchor': 'end', 'font-size': 12, class: 'mut' }, r, 'fell (no figure)');
          else {
            const neg = v < 0, w = Math.max(2, Math.abs(v) * sc), q = Math.min(3.5, w / 2), e = zx + (neg ? -w : w), sg = neg ? 1 : -1;
            // rounded at the data end, square at the zero line
            el('path', { d: `M${zx},${cy - 6}H${e + sg * q}a${q},${q} 0 0 ${neg ? 0 : 1} ${-sg * q},${q}v${12 - 2 * q}a${q},${q} 0 0 ${neg ? 0 : 1} ${sg * q},${q}H${zx}Z`, fill: neg ? 'var(--ef-b)' : 'var(--ef-ink2)' }, r);
            el('text', { x: x0 + cw, y: cy + 4.5, 'text-anchor': 'end', class: 'mono ink', 'font-size': 12.5, 'font-weight': 500 }, r, signed(v));
          }
          el('rect', { x: x0, y: cy - rowH / 2, width: cw, height: rowH, class: 'hit' }, r);
          interactive(r, F, svg, u.k, () => [{ b: v == null ? 'Fell, no figure given' : `${signed(v)} points` }, { k: `${m.name} · ${u.a} → ${u.b}` }, { t: m.def }]);
        });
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

  /* ---------- Figure 3: how long open-weights models take to reach each level ---------- */
  function lagFigure(fig) {
    // [open model, weights released, Intelligence Index, days behind, closed model that got there first, its release]
    const FR = [
      ['Llama 65B', '2023-02-24', 2.1, 86, 'GPT-3.5 Turbo', '2022-11-30'], ['Llama 2 7B', '2023-07-18', 4.3, 126, 'GPT-4', '2023-03-14'],
      ['Llama 3.1 405B', '2024-07-23', 8.5, 141, 'Claude 3 Opus', '2024-03-04'], ['Qwen2.5 72B', '2024-09-19', 9.6, 199, 'Claude 3 Opus', '2024-03-04'],
      ['DeepSeek V3', '2024-12-26', 10.4, 297, 'Claude 3 Opus', '2024-03-04'], ['DeepSeek R1', '2025-01-20', 12.6, 130, 'o1-preview', '2024-09-12'],
      ['QwQ 32B', '2025-03-05', 13.4, 174, 'o1-preview', '2024-09-12'], ['DeepSeek V3 0324', '2025-03-25', 15.7, 194, 'o1-preview', '2024-09-12'],
      ['DeepSeek R1 0528', '2025-05-28', 20.1, 174, 'o1', '2024-12-05'], ['Qwen3 235B', '2025-07-25', 22.3, 232, 'o1', '2024-12-05'],
      ['gpt-oss-120b', '2025-08-05', 23.8, 162, 'Claude 3.7 Sonnet', '2025-02-24'], ['DeepSeek V3.1 Terminus', '2025-09-22', 26.3, 210, 'Claude 3.7 Sonnet', '2025-02-24'],
      ['MiniMax-M2', '2025-10-26', 28.3, 193, 'o3', '2025-04-16'], ['Kimi K2 Thinking', '2025-11-06', 32.7, 119, 'Grok 4', '2025-07-10'],
      ['DeepSeek V3.2', '2025-12-01', 33.4, 118, 'Claude 4.1 Opus', '2025-08-05'], ['GLM-4.7', '2025-12-22', 33.8, 137, 'GPT-5', '2025-08-07'],
      ['Kimi K2.5', '2026-01-27', 38.1, 75, 'GPT-5.1', '2025-11-13'], ['GLM-5', '2026-02-11', 39.5, 85, 'Gemini 3 Pro', '2025-11-18'],
      ['GLM-5.1', '2026-04-07', 40.2, 134, 'Claude Opus 4.5', '2025-11-24'], ['Kimi K2.6', '2026-04-20', 42.8, 74, 'GPT-5.3 Codex', '2026-02-05'],
      ['DeepSeek V4 Pro', '2026-04-24', 44.3, 66, 'Claude Sonnet 4.6', '2026-02-17'], ['MiniMax-M3', '2026-06-01', 44.4, 104, 'Claude Sonnet 4.6', '2026-02-17'],
      ['GLM-5.2', '2026-06-16', 50.7, 103, 'GPT-5.4', '2026-03-05'], ['Kimi K3', '2026-07-27', 57, 95, null, '2026-04-23', true],
    ].map(r => ({ name: r[0], od: r[1], ii: r[2], lag: r[3], prop: r[4], pd: r[5], other: !!r[6], k: r[0] }));
    let view = 0, state = null;
    const F = frame(fig, {
      plate: 'Artificial Analysis Intelligence Index · record-setting open models',
      title: 'Open models now reach each level of capability two to four months after a closed model does.',
      legend: [{ name: 'A closed model first reaches the score', color: 'var(--ef-b)', mark: 'dot' }, { name: 'An open-weights model matches it', color: 'var(--ef-a)', mark: 'dot' }, { name: 'Kimi K3*, measured on a different index', color: 'var(--ef-a)', mark: 'ring' }],
      tabs: ['By days behind', 'On the calendar'], tabsLabel: 'How the gaps are laid out', onTab: i => { view = i; if (state) state.go(i ? 0 : 1); },
      hint: 'Hover or tap a row for the pair of models',
      caption: ['Each row is an open-weights model that beat every open model before it on the Intelligence Index (v4.1, scored on one scale). The bar runs from the release of the first closed model to reach that score to the release of the open weights. Data through June 2026 from ', { t: 'Yaroslav Bulatov\'s analysis', href: 'https://yaroslavvb.github.io/artificial-analysis-oss-lag/' }, ' of Artificial Analysis data. Kimi K3, whose weights shipped July 27, is added from ', { t: 'Sebastian Raschka\'s analysis', href: 'https://sebastianraschka.com/blog/2026/how-far-behind-are-open-weight-models.html' }, ', which measures the gap on a different Artificial Analysis index.'],
    });
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, rh = narrow ? 15 : 16, top = 26, gut = narrow ? 30 : 40, padR = narrow ? 130 : 168, H = top + FR.length * rh + 30;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Days between a closed model first reaching a score and an open-weights model matching it: ' + FR.map(r => `${r.name} ${r.lag} days`).join(', ') }, F.plot);
      const x0 = gut, x1 = W - padR, d0 = day('2022-10-15'), d1 = day('2026-08-15');
      const XT = d => x0 + (x1 - x0) * (d - d0) / (d1 - d0), XL = n => x0 + (x1 - x0) * n / 320, yb = top + FR.length * rh;
      el('text', { x: 0, y: 11, class: 'cap' }, svg, 'INDEX');
      const axT = el('g', {}, svg), axL = el('g', {}, svg);
      el('rect', { x: XL(60), y: top - 6, width: XL(120) - XL(60), height: yb + 10 - top, fill: 'var(--ef-a)', opacity: 0.09 }, axL); el('text', { x: XL(90), y: 11, class: 'tick', 'text-anchor': 'middle' }, axL, narrow ? '2–4 months' : '2 to 4 months');
      [2023, 2024, 2025, 2026].forEach(yr => { const x = XT(day(`${yr}-01-01`)); el('line', { x1: x, x2: x, y1: top - 6, y2: yb + 4, class: 'grid' }, axT); el('text', { x, y: yb + 20, class: 'tick', 'text-anchor': 'middle' }, axT, yr); });
      [0, 100, 200, 300].forEach(n => { const x = XL(n); el('line', { x1: x, x2: x, y1: top - 6, y2: yb + 4, class: n ? 'grid' : 'axis' }, axL); el('text', { x, y: yb + 20, class: 'tick', 'text-anchor': 'middle' }, axL, n ? (narrow && n < 300 ? n : `${n} days`) : '0'); });
      const rows = FR.map((r, i) => {
        const cy = top + i * rh + rh / 2, g = el('g', { 'data-k': r.k, tabindex: 0, role: 'img', 'aria-label': `${r.name}, index ${r.ii}, ${r.lag} days after ${r.prop || 'the first closed model at that score'}` }, svg);
        el('text', { x: gut - 12, y: cy + 4, class: 'tick', 'text-anchor': 'end' }, g, r.other ? r.ii + '*' : r.ii.toFixed(1));
        const bar = el('line', { y1: cy, y2: cy, stroke: 'var(--ef-n)', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.75 }, g);
        const a = el('circle', { cy, r: 4, fill: 'var(--ef-b)', stroke: 'var(--ef-paper)', 'stroke-width': 1.5 }, g);
        const b = el('circle', { cy, r: 4, fill: r.other ? 'var(--ef-paper)' : 'var(--ef-a)', stroke: r.other ? 'var(--ef-a)' : 'var(--ef-paper)', 'stroke-width': r.other ? 2 : 1.5 }, g);
        const t = el('text', { y: cy + 4, 'font-size': narrow ? 11.5 : 12.5 }, g); el('tspan', {}, t, r.name);
        const dz = el('tspan', { class: 'mono mut', dx: 7, 'font-size': 11 }, t, `${r.lag}d`);
        el('rect', { x: 0, y: cy - rh / 2, width: W, height: rh, class: 'hit' }, g);
        interactive(g, F, svg, r.k, () => [{ b: `${r.lag} days behind` }, { k: r.name }, { t: r.other ? `Weights released ${fmtDate(r.od)}, at ${r.ii} on the Progress Index.` : `Weights released ${fmtDate(r.od)}, at index ${r.ii}.` }, { t: r.prop ? `${r.prop} reached that score on ${fmtDate(r.pd)}.` : `A closed model had reached its score by ${fmtDate(r.pd)}.` }].concat(r.other ? [{ m: 'From a different analysis, so its index is not on the same scale as the rows above.' }] : []));
        
        return { r, bar, a, b, t, dz };
      });
      const pos = p => { // p: 0 on the calendar, 1 lined up by days behind
        rows.forEach(({ r, bar, a, b, t, dz }) => {
          const xa = lerp(XT(day(r.pd)), XL(0), p), xb = lerp(XT(day(r.od)), XL(r.lag), p);
          bar.setAttribute('x1', xa); bar.setAttribute('x2', xb); a.setAttribute('cx', xa); b.setAttribute('cx', xb); t.setAttribute('x', xb + 9);
          dz.setAttribute('opacity', p);
        });
        axT.setAttribute('opacity', clamp(1 - 2 * p)); axL.setAttribute('opacity', clamp(2 * p - 1));
      };
      let cur = view ? 0 : 1, raf = 0; pos(cur); rove(svg);
      state = { go: to => { cancelAnimationFrame(raf); if (reduce) { cur = to; pos(cur); return; } const from = cur, t0 = performance.now(); const step = now => { const u = clamp((now - t0) / 520); cur = lerp(from, to, ease(u)); pos(cur); if (u < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); } };
      cleanups.push(() => cancelAnimationFrame(raf));
    });
  }

  /* ---------- Figure 4: AI agents doing the post-training themselves ---------- */
  function ptbFigure(fig) {
    const BASE = 8.0, INST = 48.4;
    // [agent's model, date added to the leaderboard, score on v1.2, true when the date is "listed by" rather than "added on"]
    const A = [
      ['Gemini 3.1 Pro', '2026-02-20', 18.1], ['GPT-5.4', '2026-03-08', 17.8], ['Opus 4.7', '2026-04-24', 24.3], ['GPT-5.5', '2026-04-29', 23.9],
      ['Opus 4.8', '2026-06-09', 31.0], ['GLM-5.2', '2026-06-14', 30.4], ['GPT-5.6 Sol', '2026-07-28', 31.0, true], ['Grok 4.5', '2026-07-28', 22.6, true],
      ['Opus 5', '2026-07-28', 35.7], ['Opus 5.5', '2026-09-30', 43.8], ['GPT-6 Astra', '2026-09-30', 41.9], ['GLM-5.3', '2026-09-30', 34.5],
      ['GLM-5.3 Flash', '2026-09-30', 36.8], ['GPT-6.1 Sol', '2026-10-06', 38.8], ['Gemini 4 Argon', '2026-11-09', 40.4], ['Muse Wonder', '2026-11-09', 24.2],
      ['Fable 5.2', '2026-11-12', 44.6], ['Gemini 4 Carbon', '2026-11-12', 41.0], ['Qwen4 Max', '2026-11-19', 36.7], ['GPT-6.2 Astra', '2026-11-20', 43.5],
      ['Gemini 4 Neon', '2026-11-22', 40.6],
    ].map(r => ({ name: r[0], d: r[1], v: r[2], by: !!r[3], k: r[0] })).sort((a, b) => day(a.d) - day(b.d) || b.v - a.v);
    let best = 0; A.forEach(a => { a.rec = a.v > best; if (a.rec) best = a.v; });
    const closed = v => Math.round(100 * (v - BASE) / (INST - BASE));
    const F = frame(fig, {
      plate: 'PostTrainBench v1.2 · AI agents post-training small open models',
      title: 'Since February, the best agent has gone from closing a quarter of the gap to the labs\' own tuned models to closing nine-tenths of it.',
      legend: [{ name: 'Best agent so far', color: 'var(--ef-a)' }, { name: 'Every other agent', color: 'var(--ef-n)', mark: 'dot' }],
      hint: 'Hover or tap for each agent',
      caption: ['Each agent gets 10 hours on one H100 to post-train four small base models (Qwen3 1.7B and 4B, SmolLM3 3B, Gemma 3 4B) for six benchmarks. The score is a weighted average. Untuned, the base models score 8.0; the instruction-tuned versions their own developers released score 48.4. Agents are placed on the date they joined the leaderboard and scored on the current v1.2 rules. Kimi K3 (31.5) has no dated entry and is not drawn. Sources: ', { t: 'PostTrainBench', href: 'https://posttrainbench.com' }, ', ', { t: 'BenchLM', href: 'https://benchlm.ai/benchmarks/posttrainbench' }, '.'],
    });
    responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, H = narrow ? 312 : 352, mL = 34, mR = 44, mT = 28, mB = 30;
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `PostTrainBench scores by date added. Base models ${BASE}, instruction-tuned models ${INST}. ` + A.map(a => `${a.name} ${a.v}`).join(', ') }, F.plot);
      const d0 = day('2026-02-01'), d1 = day('2026-12-10'), X = d => mL + (W - mL - mR) * (d - d0) / (d1 - d0), Y = v => mT + (H - mT - mB) * (1 - (v - 3) / 50);
      // two readings of one scale: the score on the left, and on the right how much of the gap from base to instruct it closes
      el('text', { x: 0, y: 11, class: 'cap' }, svg, 'SCORE'); el('text', { x: W, y: 11, class: 'cap', 'text-anchor': 'end' }, svg, narrow ? 'GAP CLOSED' : 'SHARE OF THE GAP CLOSED');
      [10, 20, 30, 40, 50].forEach(t => { el('line', { x1: mL - 5, x2: mL, y1: Y(t), y2: Y(t), class: 'axis' }, svg); el('text', { x: mL - 9, y: Y(t) + 4, class: 'tick', 'text-anchor': 'end' }, svg, t); });
      el('line', { x1: mL, x2: mL, y1: Y(53), y2: Y(3), class: 'axis' }, svg);
      [0, 25, 50, 75, 100].forEach(q => { const y = Y(BASE + (INST - BASE) * q / 100); if (q % 100) el('line', { x1: mL, x2: W - mR, y1: y, y2: y, class: 'grid' }, svg); el('text', { x: W - mR + 8, y: y + 4, class: 'tick' }, svg, `${q}%`); });
      ['2026-02-01', '2026-04-01', '2026-06-01', '2026-08-01', '2026-10-01', '2026-12-01'].forEach(s => el('text', { x: X(day(s)), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, svg, MONTHS[+s.slice(5, 7) - 1] + (s === '2026-02-01' ? ' 2026' : '')));
      // the gap the benchmark measures: from the untuned base models up to the labs' own instruct models
      const recs = A.filter(a => a.rec), xe = X(day('2026-12-06'));
      let dA = `M${X(day(recs[0].d))},${Y(BASE)}`, dL = '';
      recs.forEach((a, i) => { const x = X(day(a.d)); dA += `V${Y(a.v)}`; dL += `${i ? 'H' + x : 'M' + x + ',' + Y(a.v)}V${Y(a.v)}`; dA += `H${i < recs.length - 1 ? X(day(recs[i + 1].d)) : xe}`; });
      el('path', { d: dA + `V${Y(BASE)}Z`, fill: 'var(--ef-a)', opacity: 0.1 }, svg);
      [[INST, 'Instruction-tuned by their own labs · 48.4'], [BASE, 'Untuned base models · 8.0']].forEach(([v, t]) => { el('line', { x1: mL, x2: W - mR, y1: Y(v), y2: Y(v), stroke: 'var(--ef-ink2)', 'stroke-width': 1.2 }, svg); el('text', { x: mL + 6, y: v === BASE ? Y(v) + 16 : Y(v) - 7, 'font-size': narrow ? 11.5 : 12.5, class: 'ink', 'font-weight': 500 }, svg, t); });
      el('path', { d: dL + `H${xe}`, fill: 'none', stroke: 'var(--ef-a)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
      const dots = A.map(a => {
        const cx = X(day(a.d)), cy = Y(a.v), g = el('g', { 'data-k': a.k, tabindex: 0, role: 'img', 'aria-label': `${a.name}, ${a.v}, added ${fmtDate(a.d)}` }, svg);
        el('circle', { cx, cy, r: a.rec ? 5 : 4, fill: a.rec ? 'var(--ef-a)' : 'var(--ef-n)', stroke: 'var(--ef-paper)', 'stroke-width': 2 }, g);
        g.addEventListener('focus', () => { hot(svg, a.k); F.show(tipFor(a), ...(r => [r.left + r.width / 2, r.top])(g.getBoundingClientRect())); }); g.addEventListener('blur', () => { hot(svg, null); F.hide(); });
        return { a, cx, cy, g };
      });
      const want = narrow ? new Set(['Gemini 3.1 Pro', 'Fable 5.2']) : null;
      recs.forEach(a => { if (want && !want.has(a.name)) return; const last = a.name === 'Fable 5.2' && !narrow, first = a === recs[0], x = X(day(a.d)), t = el('text', { x: last ? x + 2 : first ? x - 4 : x - 9, y: first && narrow ? Y(a.v) + 21 : last || first ? Y(a.v) - 11 : Y(a.v) - 7, 'text-anchor': last ? 'middle' : first ? 'start' : 'end', 'font-size': 12.5, 'data-k': a.k }, svg); el('tspan', {}, t, a.name + ' '); el('tspan', { class: 'mono ink', 'font-weight': 500 }, t, a.v.toFixed(1)); });
      const tipFor = a => [{ b: a.v.toFixed(1) }, { k: a.name }, { t: `${a.by ? 'Listed by' : 'Added'} ${fmtDate(a.d)}` }, { m: `closes ${closed(a.v)}% of the gap` }];
      // the pointer only has to be nearest to a dot, not on it
      const over = el('rect', { x: 0, y: 0, width: W, height: H, class: 'hit' }, svg);
      const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const near = e => { const [x, y] = pt(e); let m = null, md = 1e9; dots.forEach(d => { const q = Math.hypot(d.cx - x, d.cy - y); if (q < md) { md = q; m = d; } }); if (m && md < 60) { hot(svg, m.a.k); const r = svg.getBoundingClientRect(); F.show(tipFor(m.a), r.left + m.cx * r.width / W, r.top + m.cy * r.height / H); } else { hot(svg, null); F.hide(); } };
      over.addEventListener('pointermove', near); over.addEventListener('pointerdown', near);
      over.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hot(svg, null); F.hide(); } });
      rove(svg);
    });
  }

  /* ---------- Figure 5: where the reward signal comes from (a schematic, not data) ---------- */
  const ICON_PAUSE = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="2.6" height="9" rx="0.8" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx="0.8" fill="currentColor"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L3.9 1.1a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>';
  const ICON_REPLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.3 6a3.7 3.7 0 1 0 1.1-2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M2.6 1.4v2.4H5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function loopFigure(fig) {
    const T = 26, SHIFT = 6.5, N = 48, EVERY = 0.44, RETRAINS = [4, 8, 12, 16, 20], PULSE = 1, IN = 1, BOX = 0.25, OUT = 1.35, WAIT = 0.5, FILE = 0.8, REVEAL = IN + BOX + OUT, DONE = REVEAL + WAIT + FILE;
    const VIEWS = [
      { title: 'A company that makes the decision finds out how each one turned out, so it can retrain its model as fraud changes.', model: 'ITS OWN MODEL', modelShort: 'OWN MODEL', back: 'RETRAINED ON THE OUTCOMES', short: 'RETRAINED' },
      { title: 'A lab\'s model sees the same payments but never learns how they turned out, so it keeps missing the new kind of fraud.', model: 'A LAB\'S MODEL', modelShort: 'LAB\'S MODEL', back: 'THE OUTCOMES NEVER REACH THE LAB', short: 'NO OUTCOMES' },
    ];
    const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let view = 0, f = { t: reduce ? 15.2 : 0, playing: !reduce, draw: () => {} }, setup = () => {};
    const F = frame(fig, {
      plate: 'Schematic · where the reward signal comes from', title: VIEWS[0].title,
      tabs: ['The company\'s own model', 'A lab\'s model'], tabsLabel: 'Whose model decides', onTab: i => { view = i; F.setTitle(VIEWS[i].title); setup(); },
      legend: [{ name: 'Payment, outcome not yet known', color: 'var(--ef-n)', mark: 'ring' }, { name: 'Flagged by the model', color: 'var(--ef-a)', mark: 'ring' }, { name: 'Turned out fine', color: 'var(--ef-n)', mark: 'dot' }, { name: 'Fraud', color: 'var(--ef-b)', mark: 'dot' }, { name: 'A new kind of fraud', color: 'var(--ef-b)', mark: 'dia' }],
      hint: 'Drag the timeline to scrub',
      caption: ['An illustration of the argument, not a measurement: the payments, timings and retraining schedule are invented to show the mechanism. A lab can also buy or simulate this kind of data; the second view shows a lab that has done neither.'],
    });
    F.ctl.innerHTML = `<button type="button" class="ef-pp rp" aria-label="Replay from the start">${ICON_REPLAY}</button><button type="button" class="ef-pp pl"></button>`;
    const btn = F.ctl.querySelector('.pl'), label = () => { btn.innerHTML = f.playing ? ICON_PAUSE : ICON_PLAY; btn.setAttribute('aria-label', f.playing ? 'Pause' : 'Play'); };
    btn.addEventListener('click', () => { f.playing = !f.playing; if (f.playing && f.t >= T - 0.02) f.t = 0; label(); });
    F.ctl.querySelector('.rp').addEventListener('click', () => { f.t = 0; f.draw(0); f.playing = true; label(); });
    label();
    const circ = r => `M${-r},0a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`, diam = r => `M0,${-r * 1.3}L${r * 1.3},0L0,${r * 1.3}L${-r * 1.3},0Z`;
    const redraw = responsive(F.plot, W => {
      F.plot.textContent = '';
      const narrow = W < 560, V = VIEWS[view], pitch = narrow ? 11 : 14, rowsN = narrow ? 6 : 4, cols = N / rowsN, yl = 78, H = 252;
      const xm = W * (narrow ? 0.3 : 0.27), bw = narrow ? 64 : 100, bh = 52, xo = W * (narrow ? 0.6 : 0.56), gx = W - (cols - 1) * pitch - 8, gy = yl - (rowsN * pitch) / 2 + pitch / 2;
      const cap = N;
      // the payments, the same in both views; only what the model has learned differs
      const r = rng(55), pays = [];
      for (let i = 0; i < N; i++) { const a = 0.2 + i * EVERY, fraud = r() < 0.34, fresh = fraud && a >= SHIFT && r() < 0.8; pays.push({ a, fraud, fresh, i }); }
      // a retrain teaches the model the new kind of fraud once two labelled examples of it exist
      let learnedAt = Infinity;
      if (view === 0) for (const s of RETRAINS) if (pays.filter(p => p.fresh && p.a + DONE <= s).length >= 2) { learnedAt = s + PULSE; break; }
      pays.forEach(p => { p.flag = p.fraud && (!p.fresh || p.a + IN >= learnedAt); });
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': view === 0 ? 'Payments pass through the company\'s own model. Each one\'s outcome becomes a label, and the model is retrained on those labels. When a new kind of fraud appears, the model misses it at first, and catches it after the next retraining.' : 'Payments pass through a lab\'s model. Their outcomes become labels at the company but never reach the lab. When a new kind of fraud appears, the model keeps missing it.' }, F.plot);
      if (!narrow) el('text', { x: 0, y: 12, class: 'cap' }, svg, 'PAYMENTS'); el('text', { x: xm, y: 12, class: 'cap', 'text-anchor': 'middle' }, svg, narrow ? V.modelShort : V.model);
      el('text', { x: xo, y: 12, class: 'cap', 'text-anchor': 'middle' }, svg, narrow ? 'OUTCOME' : 'OUTCOME KNOWN'); el('text', { x: gx - pitch / 2 + 2, y: 12, class: 'cap' }, svg, narrow ? 'LABELS' : 'LABELED OUTCOMES');
      el('line', { x1: 0, x2: gx - pitch, y1: yl, y2: yl, class: 'grid' }, svg);
      el('line', { x1: xo, x2: xo, y1: yl - 34, y2: yl + 34, stroke: 'var(--ef-n)', 'stroke-width': 1, 'stroke-dasharray': '2 4' }, svg);
      if (!narrow) el('text', { x: (xm + bw / 2 + xo) / 2, y: yl + 30, class: 'tick', 'text-anchor': 'middle' }, svg, 'days to weeks');
      for (let i = 0; i < cap; i++) el('circle', { cx: gx + (i % cols) * pitch, cy: gy + Math.floor(i / cols) * pitch, r: 1.2, fill: 'var(--ef-n)', opacity: 0.45 }, svg);
      // the way back: from the labels, under the lane, into the model
      const gmx = gx + ((cols - 1) * pitch) / 2, by = yl + 62, gb = gy + (rowsN - 1) * pitch + pitch / 2 + 4;
      el('path', { d: `M${gmx},${gb}V${by - 8}a8,8 0 0 1 -8,8H${xm + 8}a8,8 0 0 1 -8,-8V${yl + bh / 2 + 3}`, fill: 'none', stroke: view ? 'var(--ef-n)' : 'var(--ef-ink2)', 'stroke-width': 1.4, 'stroke-dasharray': view ? '2 5' : null, 'stroke-linecap': 'round' }, svg);
      if (!view) el('path', { d: `M${xm - 4.5},${yl + bh / 2 + 9}L${xm},${yl + bh / 2 + 3}L${xm + 4.5},${yl + bh / 2 + 9}`, fill: 'none', stroke: 'var(--ef-ink2)', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      else { const cx = (gmx + xm) / 2; el('rect', { x: cx - 9, y: by - 9, width: 18, height: 18, fill: 'var(--ef-paper)' }, svg); el('path', { d: `M${cx - 5},${by - 5}l10,10M${cx + 5},${by - 5}l-10,10`, stroke: 'var(--ef-b)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, svg); }
      el('text', { x: (gmx + xm) / 2, y: by + 17, class: 'cap', 'text-anchor': 'middle' }, svg, narrow ? V.short : V.back);
      const pulse = el('circle', { r: 4.5, fill: 'var(--ef-a)', stroke: 'var(--ef-paper)', 'stroke-width': 2, opacity: 0 }, svg);
      const segLen = [by - gb, gmx - xm, by - (yl + bh / 2 + 3)], total = segLen[0] + segLen[1] + segLen[2];
      const along = u => { let d = u * total; if (d < segLen[0]) return [gmx, gb + d]; d -= segLen[0]; if (d < segLen[1]) return [gmx - d, by]; d -= segLen[1]; return [xm, by - d]; };
      // payments (drawn under the model box, so they pass through it)
      const gl = pays.map(p => ({ p, ring: el('circle', { r: 8, fill: 'none', stroke: 'var(--ef-a)', 'stroke-width': 1.8, opacity: 0 }, svg), dot: el('path', { d: circ(4.5), opacity: 0 }, svg) }));
      const box = el('rect', { x: xm - bw / 2, y: yl - bh / 2, width: bw, height: bh, rx: 10, fill: 'var(--ef-paper)', stroke: 'var(--ef-ink)', 'stroke-width': 1.3 }, svg);
      const ver = el('text', { x: xm, y: yl - 5, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, class: 'ink' }, svg, 'v1');
      if (!narrow) el('text', { x: xm - 38, y: yl + 15, class: 'tick', 'font-size': 10.5 }, svg, 'catches');
      const kx = narrow ? xm - 8 : xm + 17, ky = yl + 11.5;
      el('path', { d: circ(4), fill: 'var(--ef-b)', transform: `translate(${kx},${ky})` }, svg);
      const knows = el('path', { d: diam(3.8), transform: `translate(${kx + 15},${ky})`, 'stroke-width': 1.3 }, svg);
      // the timeline: one tick per fraudulent payment when its outcome is known, in a row for caught and a row for missed
      const ty = H - 44, lab = narrow ? 68 : 78, count = {}, tx = t => lab + 2 + (W - lab - 4) * t / T;
      [['caught', -8], ['missed', 8]].forEach(([name, dy]) => { el('rect', { x: lab, y: ty + dy - 6, width: W - lab, height: 12, rx: 3, fill: 'var(--ef-soft)' }, svg); count[name] = el('tspan', { class: 'ink', 'font-weight': 500 }, el('text', { x: 0, y: ty + dy + 4, class: 'tick' }, svg, name + ' '), '0'); });
      const ticks = pays.filter(p => p.fraud).map(p => ({ p, n: el('rect', { x: tx(p.a + REVEAL) - 1.5, y: ty + (p.flag ? -8 : 8) - 5, width: 3, height: 10, rx: 1.5, fill: p.flag ? 'var(--ef-a)' : 'var(--ef-b)' }, svg) }));
      el('line', { x1: tx(SHIFT), x2: tx(SHIFT), y1: ty - 18, y2: ty + 18, stroke: 'var(--ef-ink2)', 'stroke-width': 1.2 }, svg);
      el('text', { x: tx(SHIFT) + 6, y: ty + 32, class: 'tick' }, svg, narrow ? 'fraud changes' : 'fraudsters change tactics');
      el('line', { x1: tx(SHIFT) + 0.6, x2: tx(SHIFT) + 0.6, y1: ty + 18, y2: ty + 30, stroke: 'var(--ef-ink2)', 'stroke-width': 1.2 }, svg);
      if (!view) RETRAINS.forEach((s, i) => { el('path', { d: `M${tx(s + PULSE) - 4},${ty - 24}h8l-4,6Z`, fill: 'var(--ef-ink2)' }, svg); if (i === RETRAINS.length - 1) el('text', { x: tx(s + PULSE) + 9, y: ty - 18, class: 'tick' }, svg, narrow ? 'retrain' : 'model retrained'); });
      const head = el('line', { y1: ty - 17, y2: ty + 17, stroke: 'var(--ef-ink)', 'stroke-width': 1.2 }, svg), knob = el('circle', { cy: ty, r: 5, fill: 'var(--ef-ink)', stroke: 'var(--ef-paper)', 'stroke-width': 2 }, svg);
      const hit = el('rect', { x: lab, y: ty - 22, width: W - lab, height: 44, rx: 6, class: 'scrub', tabindex: 0, role: 'slider', 'aria-label': 'Timeline: drag to scrub through the animation', 'aria-valuemin': 0, 'aria-valuemax': T }, svg);
      function draw(t) {
        const v = view ? 1 : 1 + RETRAINS.filter(s => t >= s + PULSE).length, kn = t >= learnedAt;
        ver.textContent = `v${v}`;
        if (knows) { knows.setAttribute('fill', kn ? 'var(--ef-b)' : 'none'); knows.setAttribute('stroke', kn ? 'var(--ef-b)' : 'var(--ef-n)'); knows.setAttribute('stroke-dasharray', kn ? '' : '2 2'); }
        const fl = view ? 0 : Math.max(0, ...RETRAINS.map(s => 1 - Math.abs(t - s - PULSE) / 0.5));
        box.setAttribute('stroke', fl > 0 ? 'var(--ef-a)' : 'var(--ef-ink)'); box.setAttribute('stroke-width', 1.3 + fl);
        const pr = view ? null : RETRAINS.find(s => t >= s && t < s + PULSE);
        if (pr != null) { const [x, y] = along(ease((t - pr) / PULSE)); pulse.setAttribute('cx', x); pulse.setAttribute('cy', y); pulse.setAttribute('opacity', 1); } else pulse.setAttribute('opacity', 0);
        gl.forEach(({ p, ring, dot }) => {
          const u = t - p.a;
          if (u < 0) { dot.setAttribute('opacity', 0); ring.setAttribute('opacity', 0); return; }
          const cx = gx + (p.i % cols) * pitch, cy = gy + Math.floor(p.i / cols) * pitch;
          let x, y = yl, sc = 1, known = u >= REVEAL, flagged = p.flag && u >= IN + BOX;
          if (u < IN) x = lerp(-6, xm - bw / 2, u / IN);
          else if (u < IN + BOX) x = lerp(xm - bw / 2, xm + bw / 2, (u - IN) / BOX);
          else if (u < REVEAL) x = lerp(xm + bw / 2, xo, (u - IN - BOX) / OUT);
          else if (u < REVEAL + WAIT) x = lerp(xo, xo + 14, (u - REVEAL) / WAIT);
          else if (u < DONE) { const q = ease((u - REVEAL - WAIT) / FILE); x = lerp(xo + 14, cx, q); y = lerp(yl, cy, q); sc = lerp(1, pitch / 14 * 0.72, q); }
          else { x = cx; y = cy; sc = pitch / 14 * 0.72; }
          dot.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${sc.toFixed(2)})`); dot.setAttribute('opacity', 1);
          dot.setAttribute('d', known && p.fresh ? diam(4.2) : circ(4.5));
          dot.setAttribute('fill', !known ? 'var(--ef-paper)' : p.fraud ? 'var(--ef-b)' : 'var(--ef-n)');
          dot.setAttribute('stroke', !known ? 'var(--ef-n)' : 'none'); dot.setAttribute('stroke-width', 1.6); dot.setAttribute('fill-opacity', known && !p.fraud ? 0.55 : 1);
          ring.setAttribute('cx', x.toFixed(1)); ring.setAttribute('cy', y.toFixed(1)); ring.setAttribute('r', 8 * sc); ring.setAttribute('opacity', flagged ? 1 : 0);
        });
        let nc = 0, nm = 0; ticks.forEach(({ p, n }) => { const on = t >= p.a + REVEAL; n.setAttribute('opacity', on ? 1 : 0); if (on) { if (p.flag) nc++; else nm++; } });
        count.caught.textContent = nc; count.missed.textContent = nm;
        const hx = tx(t); head.setAttribute('x1', hx); head.setAttribute('x2', hx); knob.setAttribute('cx', hx); hit.setAttribute('aria-valuenow', t.toFixed(1));
      }
      f.draw = draw; draw(f.t);
      const toT = e => { const r = svg.getBoundingClientRect(); return clamp(((e.clientX - r.left) * W / r.width - lab - 2) / (W - lab - 4)) * (T - 0.01); };
      let held = false, was = false;
      hit.addEventListener('pointerdown', e => { held = true; was = f.playing; f.playing = false; label(); hit.setPointerCapture(e.pointerId); f.t = toT(e); draw(f.t); e.preventDefault(); });
      hit.addEventListener('pointermove', e => { if (held) { f.t = toT(e); draw(f.t); } });
      const up = () => { if (held) { held = false; f.playing = was; label(); } };
      hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up);
      hit.addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; f.playing = false; label(); f.t = clamp(f.t + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 3 : 0.5), 0, T - 0.01); draw(f.t); e.preventDefault(); });
    });
    setup = redraw;
    // only animate while the figure is on screen
    let vis = true, last = null, raf = 0;
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; })) : null;
    if (io) io.observe(fig);
    // plays once and stops on the end state
    const tick = now => { const dt = last == null ? 0 : Math.min(0.05, (now - last) / 1000); last = now; if (f.playing && vis) { f.t += dt * 1.15; if (f.t >= T - 0.01) { f.t = T - 0.01; f.playing = false; label(); } f.draw(f.t); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    cleanups.push(() => { cancelAnimationFrame(raf); if (io) io.disconnect(); });
    fig.__ef = f;
  }

  /* ---------- Figure 6: what it costs to serve a post-trained model ---------- */
  function costFigure(fig) {
    const T = [
      { who: 'Harvey', pct: 10, frac: '1/10', unit: 'cost per cell', said: 'about one-tenth the cost per cell in Review Table', vs: 'the strongest baseline models', base: 'a post-trained GLM-5.2', also: 'Answer quality rose 3.6 points and citation quality 12.1 points.', src: 'Harvey', href: 'https://www.harvey.ai/blog/post-training-update-harvey-tenet' },
      { who: 'Decagon', pct: 17, frac: '1/6', unit: 'cost per turn', said: 'nearly six times lower cost per turn', vs: 'closed models such as GPT-5 mini', base: 'a suite of fine-tuned open models', also: 'Model latency per turn fell from seconds to under 400 ms at the 95th percentile.', src: 'Together AI', href: 'https://www.together.ai/customers/decagon' },
      { who: 'Intercom', pct: 20, frac: '1/5', unit: 'cost per resolution', said: 'roughly one-fifth the cost for Fin Apex', vs: 'using frontier models directly', base: 'an open-weights model post-trained with RL on real resolution outcomes', also: 'It resolved 73.1% of issues; GPT-5.4 and Opus 4.5 each resolved 71.1%.', src: 'VentureBeat', href: 'https://venturebeat.com/technology/intercoms-new-post-trained-fin-apex-1-0-beats-gpt-5-4-and-claude-sonnet-4-6' },
      { who: 'EliseAI', pct: 40, frac: '2/5', unit: 'inference cost', said: 'about 60% lower inference cost', vs: 'the closed APIs it used before', base: 'a fine-tuned 4B-parameter Qwen', also: '90th-percentile latency fell from 2.2 seconds to 250 ms.', src: 'Baseten', href: 'https://www.baseten.co/resources/customers/how-eliseai-trains-specialized-models' },
    ];
    const F = frame(fig, {
      plate: 'Reported cost to serve · post-trained model against the model it replaced',
      title: 'Four companies report serving a post-trained model for a tenth to two-fifths of what the model it replaced cost.',
      legend: [{ name: 'The post-trained model', color: 'var(--ef-a)', mark: 'sq' }, { name: 'The model it replaced (the full bar)', color: 'var(--ef-n)', mark: 'box' }],
      hint: 'Pick a company for what it measured',
      caption: ['Each outlined bar is the cost of the model that company replaced, and the filled part is the cost of its post-trained model. The companies compare against different models and count cost in different units, so these are four separate reports and not one ranking. Intercom\'s figure is VentureBeat\'s; Intercom itself says only "far cheaper".'],
    });
    const rows = h('div', { class: 'ef-rows', role: 'tablist', 'aria-label': 'Company' }, F.plot), read = h('div', { class: 'ef-read', role: 'tabpanel' }, F.plot);
    const btns = T.map((t, i) => {
      const b = h('button', { type: 'button', class: 'ef-row', role: 'tab', 'aria-selected': i === 0, tabindex: i ? -1 : 0, 'aria-label': `${t.who}: about ${t.frac} of the ${t.unit}` }, rows);
      const who = h('span', { class: 'who' }, b, t.who); h('small', {}, who, t.unit);
      const track = h('span', { class: 'ef-track' }, b); track.style.setProperty('--w', t.pct + '%'); h('i', {}, track);
      const em = h('em', {}, track, `≈${t.frac}`); h('span', {}, em, ' of the cost');
      const pick = () => select(i); b.addEventListener('click', pick); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(); }); b.addEventListener('focus', pick);
      b.addEventListener('keydown', e => { const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (d) { btns[(i + d + T.length) % T.length].focus(); e.preventDefault(); } });
      return b;
    });
    function select(i) {
      const t = T[i]; btns.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.setAttribute('tabindex', j === i ? 0 : -1); }); read.textContent = '';
      h('b', {}, read, `${t.who}: ${t.said}`); read.appendChild(document.createTextNode(`, compared with ${t.vs}, using ${t.base}. ${t.also}`));
      const m = h('span', { class: 'm' }, read, 'Source: '); h('a', { href: t.href, target: '_blank', rel: 'noopener' }, m, t.src);
    }
    select(0);
    // the bars grow in the first time the figure is on screen
    if (reduce || !('IntersectionObserver' in window)) rows.classList.add('in');
    else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { rows.classList.add('in'); io.disconnect(); } }), { threshold: 0.4 }); io.observe(fig); cleanups.push(() => io.disconnect()); }
  }

  const BUILD = { share: shareFigure, coinbase: coinbaseFigure, lag: lagFigure, ptb: ptbFigure, loop: loopFigure, cost: costFigure };
  root.querySelectorAll('figure.ef-fig[data-ef]').forEach(fig => { const b = BUILD[fig.dataset.ef]; if (b) b(fig); });
  return () => { cleanups.forEach(c => c()); root.querySelectorAll('figure.ef-fig[data-ef]').forEach(fig => { fig.textContent = ''; }); };
}
