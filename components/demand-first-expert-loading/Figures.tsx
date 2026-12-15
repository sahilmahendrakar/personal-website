'use client';

import { useEffect } from 'react';
import { mountDemandFirstFigures } from './figures';

type FigId = 'load' | 'touch' | 'tiers' | 'start';

const FIGS: Record<FigId, { h: number; label: string; hint: string }> = {
  load: {
    h: 446,
    label: 'The three tiers of memory a model can live in, to scale, and a full load climbing them. Network storage holds the whole 476 GiB model and reads at 1 to 4 GiB/s. Host memory is 560 GiB of DRAM, which the GPU reads over PCIe at about 53 GB/s. GPU memory is 141 GB of HBM, which the chip reads at 4.8 TB/s. In a full load the engine reads the dense weights to the GPU, then the Engram tables and the experts into host memory, with a cache of experts on the GPU, while a request waits. Its first token comes after 12 minutes 13 seconds, when all 476 GiB are in memory, and that first token read 52 GiB of it: 13% of the experts, the dense part and a few Engram rows',
    hint: 'Sizes to scale · measured cold start · drag to scrub',
  },
  touch: {
    h: 468,
    label: 'Measured with the background fill off: how many of the model\'s 15,360 experts have been read as answers are written. The first token of the first answer has read 13% of them, 100 tokens 36% and the whole 1,500-token answer 72%. A second answer of 1,095 tokens takes it to 83% and a third of 964 tokens to 87%. The experts are drawn as a grid with one row per layer; which squares light up is an illustration',
    hint: 'Counts measured, positions illustrative · drag to scrub',
  },
  tiers: {
    h: 452,
    label: 'One layer during a start with Demand-First Expert Loading. The storage volume holds all 384 experts, host memory starts nearly empty and the GPU has 157 slots. A background fill reads experts from storage into host memory in order. For each token the router picks 6 experts: one that is already in host memory is copied to a GPU slot as usual, and one that is not is read from storage first while the token waits. After about 24 tokens the fill has loaded all 384 and no token waits. The routing and the fill speed are an illustration, not a trace of the model',
    hint: 'Illustration, not a trace · drag to scrub',
  },
  start: {
    h: 318,
    label: 'Two starts in the same container, to scale. The full load spends 44 seconds starting, 6 minutes reading every weight into host memory and 27 seconds finishing, and gives its first token after 7 minutes 17 seconds. The start with Demand-First Expert Loading is ready after 2 minutes 10 seconds and gives its first token after 2 minutes 16 seconds, with all the experts and 53% of the Engram tables in host memory. It writes 22 to 30 tokens a second until the Engram tables are complete at 2 minutes 35 seconds, then 60',
    hint: 'Measured in one container · drag to scrub',
  },
};

// The Demand-First Expert Loading post's animated figures. Place each <Fig id="…" /> in the post, then one <FiguresRuntime /> after
// the last of them: the runtime draws all four at once, so every id must appear exactly once.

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
  useEffect(() => mountDemandFirstFigures(), []);
  return null;
}
