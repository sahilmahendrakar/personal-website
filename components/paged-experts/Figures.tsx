'use client';

import { useEffect } from 'react';
import { mountPagedFigures } from './figures';

type FigId = 'fit' | 'route' | 'paging' | 'users' | 'start';

const FIGS: Record<FigId, { h: number; label: string; hint: string }> = {
  fit: {
    h: 362,
    label: 'To scale: the 475 GiB checkpoint is 269 GiB of routed experts, 189 GiB of Engram tables and 18 GiB of everything else. Put on one H200 with 140 GiB of memory, 335 GiB does not fit. The standard recipe splits it across four H200s, each holding a quarter of every part, about 119 of its 140 GiB. With Paged Experts, the dense weights and 157 of 384 experts per layer sit on the GPU, and all the experts and the Engram tables sit in 560 GiB of host memory',
    hint: 'Drag the bar to scrub',
  },
  route: {
    h: 374,
    label: 'One layer of 384 experts drawn as a grid. Each new token lights up the 6 experts the router sends it to, and many of those were already used by earlier tokens. The routing is an illustration, not a trace of the model',
    hint: 'Illustrative routing · drag the bar to scrub',
  },
  paging: {
    h: 442,
    label: 'One layer under Paged Experts. Host memory holds all 384 experts and the GPU holds 157 of them in slots. For each token the router picks 6 experts: the ones already in a slot are read in place, and a missing one is copied from host memory over PCIe into the slot of the least recently used expert. The routing is an illustration, not a trace of the model',
    hint: 'Illustrative routing · drag the bar to scrub',
  },
  users: {
    h: 326,
    label: 'Left, one layer in one decode step: each running user\'s token picks its own 6 of 384 experts, so 1 user needs 6 experts and 8 users need about 40, many of them copied in first. Right, total tokens a second on one H200 with 1, 2, 4, 8 and 12 users: 54, 58, 73, 62 and 65. Each user gets 60, 33, 21, 8 and 8 tokens a second. With 12 users, 8 run and 4 wait',
    hint: 'Totals measured on one H200, including the wait for the first token · the routing is an illustration',
  },
  start: {
    h: 306,
    label: 'Two starts to scale. The first start takes 33 minutes: 8 reading the Engram tables, 5 compiling hyper-connection kernels, 9 repacking experts and 9 capturing the decode graph. A cold start now takes 12 minutes, nearly all of it reading weights from storage',
    hint: 'Drag the timeline to scrub',
  },
};

// The paged-experts post's animated figures. Place each <Fig id="…" /> in the post, then one <FiguresRuntime /> after
// the last of them: the runtime draws all five at once, so every id must appear exactly once.

/** The markup one animated figure draws into. The drawing happens in <FiguresRuntime />. */
export function Fig({ id }: { id: FigId }) {
  const f = FIGS[id];
  return (
    <figure className="csf-fig">
      <div className="stage">
        <svg id={`fig-${id}`} viewBox={`0 0 760 ${f.h}`} role="img" aria-label={f.label} />
        <div className="bar">
          <span className="hint">{f.hint}</span>
          <span className="ctl" data-fig={id} />
        </div>
      </div>
    </figure>
  );
}

/** Starts every figure on the page once they are all mounted, and stops them on the way out. */
export function FiguresRuntime() {
  useEffect(() => mountPagedFigures(), []);
  return null;
}
