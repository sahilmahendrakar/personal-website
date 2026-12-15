import { Metadata } from 'next';
import Link from 'next/link';
import { Urbanist } from 'next/font/google';
import { format, parseISO } from 'date-fns';
import { DEMAND_FIRST_POST as post } from '@/lib/native-posts';
import { ReadingProgress } from '@/components/ReadingProgress';
import { Fig, FiguresRuntime } from '@/components/demand-first-expert-loading/Figures';
import { Toc } from '@/components/earlybird/Toc';
import { PostCover } from '@/components/PostCover';
import '../paradee/paradee.css';
import '../earlybird/earlybird.css';
import '../cold-starts/cold-starts.css';
import '../paged-experts/paged-experts.css';

// The figures were drawn in Urbanist; keep it so their labels fit.
const urbanist = Urbanist({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-urbanist' });

// This page is the original. The Cerebellum blog's copy points its canonical link here.
const URL = `https://www.sahilmahendrakar.com/writings/${post.id}`;
const CEREBELLUM_URL = 'https://www.cerebellumlabs.ai/blog/demand-first-expert-loading/';
// The cover is animated; link previews get the titled card. www directly so crawlers skip the redirect.
const SHARE_IMAGE = 'https://www.sahilmahendrakar.com/writings/demand-first-expert-loading/img/card.png';

export const metadata: Metadata = {
  title: post.title,
  description: post.subtitle,
  alternates: { canonical: URL },
  openGraph: {
    type: 'article',
    title: post.title,
    description: post.subtitle,
    publishedTime: post.date,
    url: URL,
    images: [{ url: SHARE_IMAGE, width: 2400, height: 1260, alt: post.title }],
  },
  twitter: { card: 'summary_large_image', title: post.title, description: post.subtitle, images: [SHARE_IMAGE] },
};

const TOC = [
  { id: 'full-load', label: 'A fresh load reads all experts before the first token' },
  { id: 'first-token', label: 'The first token needs only a fraction of the experts' },
  { id: 'host-cache', label: 'Host memory becomes a cache of the storage volume' },
  { id: 'loader', label: 'Additional loading optimizations' },
  { id: 'results', label: 'The first token comes 3 to 5.5 times sooner' },
  { id: 'next-steps', label: 'Next steps' },
];

const PAIRS: [string, string, string, string][] = [
  ['us-south', '294 s', '103 s', '2.9x'],
  ['us-south', '580 s', '105 s', '5.5x'],
  ['us-east', '437 s', '136 s', '3.2x'],
  ['us-east', '403 s', '102 s', '4.0x'],
];

export default function DemandFirstExpertLoadingPost() {
  return (
    <main className={`pd eb csf pe min-h-screen ${urbanist.variable}`}>
      <ReadingProgress />
      <Toc items={TOC} />
      <article className="py-12 md:py-16">
        <div className="pd-col">
          <div className="mb-12 md:mb-16">
            <Link href="/writings" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Writings
            </Link>
          </div>
          <header className="mb-10 md:mb-12">
            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <time dateTime={post.date}>{format(parseISO(post.date), 'MMMM d, yyyy')}</time>
              <span aria-hidden="true">·</span>
              <span>{post.readingMinutes} min read</span>
            </div>
            <h1 className="font-serif text-4xl md:text-[2.75rem] font-semibold tracking-tight leading-[1.12] text-balance mt-4">
              {post.title}
            </h1>
            <p className="font-serif text-xl md:text-[1.4rem] leading-snug text-muted-foreground text-pretty mt-4">
              {post.subtitle}
            </p>
            {post.coverImage && (
              <PostCover
                src={post.coverImage}
                className="aspect-[5/2] w-full mt-8 md:mt-10"
                sizes="(max-width: 768px) 100vw, 46rem"
                priority
              />
            )}
          </header>
        </div>
        <div className="pd-col post-body">
          <p>
            In <Link href="/writings/paged-experts">our last post</Link> we fit the full DeepSeek V4.1 Flash on one H200
            using a technique called Paged Experts. While this allowed us to run DeepSeek on fewer GPUs, responding to an
            initial request still suffered from lengthy cold starts. It took 12 to 18 minutes, nearly all of it spent reading
            weights from network storage. A model that takes that long to wake can’t go to sleep between requests, and idle
            time is most of what a custom model costs to serve.
          </p>
          <p>
            A token only reads 1.6% of the experts, so the model shouldn’t need all of them in memory before it answers. That
            intuition led us to build Demand-First Expert Loading. The experts a request needs are read first while the rest
            of the experts load in the background, reducing the time to first token.
          </p>
          <p>
            The first token now usually comes two to three minutes after the engine launches instead of 12 minutes. In this
            post we go over how it works and our results.
          </p>

          <h2 id="full-load">A fresh load reads all experts before the first token</h2>
          <p>
            A GPU server has three tiers of memory where a model’s weights can live, and each tier down is bigger and slower
            than the one above it. GPU memory, or HBM, sits right next to the chip. An H200 has 141 GB of it and reads it at up
            to 4.8 TB/s. Host memory is the server’s ordinary DRAM. Ours has 560 GiB, and the GPU reads it over PCIe at about
            53 GB/s, about 90 times slower. At the bottom is network storage, the volume where the model’s files are kept
            while it sleeps. It can hold everything, but it reads at only 1 to 4 GiB/s.
          </p>
          <p>
            A token is always computed on the GPU, so the weights it uses have to live in GPU memory. During a cold start, a
            model’s weights live in storage.
          </p>
          <p>
            When the engine starts, it loads in all of the model weights from the model’s storage volume into host memory, and
            only then takes its first request. Our volume read at 1 to 4 GiB/s, which contributed to a large portion of the
            12 to 18 minute cold start.
          </p>
          <Fig id="load" />
          <p>
            In other words, the first request waits for every one of those bytes, even though its tokens will only read a
            small fraction of them.
          </p>

          <h2 id="first-token">The first token needs only a fraction of the experts</h2>
          <p>
            To see how few experts a prompt needed, we started the engine with empty host memory and turned off all background
            loading. That way, the only experts read from storage were the ones a token was actually routed to. Then we sent
            it a short prompt.
          </p>
          <p>
            By the time the first token of the answer came back, 1,973 of the model’s 15,360 experts had been read into
            memory. That is 13% of the experts, or 34 GiB of the 269 GiB.
          </p>
          <p>
            That is more than 1.6% because the model reads the whole prompt before it answers, and each of the prompt’s tokens
            picks its own experts. Many pick the same ones, so together they touched 13%.
          </p>
          <Fig id="touch" />
          <p>
            This number grows as the answer goes on, since different tokens get routed to different experts. After 100 tokens
            the answer had read 36% of the experts, and after 1,500 tokens it had read 72%.
          </p>
          <p>
            So the engine can start answering early, but it still needs to load the rest of the experts soon after. For that,
            we load the rest of the experts in the background.
          </p>

          <h2 id="host-cache">Host memory becomes a cache of the storage volume</h2>
          <p>
            Paged Experts treats GPU memory as a cache of host memory. Demand-First Expert Loading adds one more level below
            that, treating host memory as a cache of the storage volume.
          </p>
          <ul>
            <li>
              <strong>Host memory starts empty.</strong> Each layer still gets pinned memory for all 384 of its experts, but
              nothing is read into it up front.
            </li>
            <li>
              <strong>A missing expert is loaded when a token is routed to it.</strong> If a token needs an expert that isn’t in
              host memory yet, the engine reads that expert from storage on-demand. An expert is 17.9 MiB, and a typical read
              took 31 to 43 milliseconds.
            </li>
            <li>
              <strong>A background fill reads everything else.</strong> The rest of the experts are continuously loaded into
              host memory in the background. It starts while the model is still being built, and runs on up to 16 threads.
              When it finishes, the engine is in the same state as after a full load.
            </li>
          </ul>
          <Fig id="tiers" />
          <p>
            The Engram tables load the same way, in blocks of 256 rows. Until they are complete, the engine writes at about
            half its normal speed.
          </p>
          <p>
            None of this changes what the model computes. The experts and rows are the same bytes, and they reach the GPU the
            same way.
          </p>

          <h2 id="loader">Additional loading optimizations</h2>
          <p>
            Our first versions of this were ready after 5 to 10 minutes. That was better than 12 to 18 minutes, but we still
            wanted to shorten cold starts further. Looking at the loader, we found three issues that we further optimized.
          </p>
          <ul>
            <li>
              <strong>Listing the checkpoint read the whole checkpoint.</strong> To find out which tensors a checkpoint holds,
              the loader read through all 381 GiB of its files. That took 2.5 to 4 minutes. A safetensors file starts with a
              header that lists its tensors, so we now read only the headers.
            </li>
            <li>
              <strong>A thread pool made loading slower.</strong> The loader handed 92,000 small tensors to a pool of 32
              threads. Because of Python’s global interpreter lock, only one thread runs Python code at a time, so the threads
              mostly waited on each other. That cost about 110 seconds, and loading on the main thread removed it.
            </li>
            <li>
              <strong>Background reads stalled the engine.</strong> On Modal’s sandbox, a slow read blocked the engine’s own
              memory work, so we moved the reads onto a path that doesn’t.
            </li>
          </ul>
          <p>
            With these fixed, the background fill reads all 458 GiB of experts and Engram tables in 55 to 80 seconds on a host
            with fast storage, compared to about 2 to 8 minutes before.
          </p>

          <h2 id="results">The first token comes 3 to 5.5 times sooner</h2>
          <p>
            We compared a full load against Demand-First Expert Loading on the same hosts. Times run from when the engine
            launches to the first token of a short prompt.
          </p>
          <div className="pd-table-wrap">
            <table className="pd-table pd-table-text">
              <thead>
                <tr>
                  <th scope="col">Region</th>
                  <th scope="col">Full load</th>
                  <th scope="col">Demand-First Expert Loading</th>
                  <th scope="col">Faster by</th>
                </tr>
              </thead>
              <tbody>
                {PAIRS.map(([region, full, dfel, x], i) => (
                  <tr key={i}>
                    <th scope="row">{region}</th>
                    <td>{full}</td>
                    <td>
                      <strong>{dfel}</strong>
                    </td>
                    <td>{x}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Fig id="start" />

          <h2 id="next-steps">Next steps</h2>
          <p>
            In <Link href="/writings/cold-starts">our post on cold starts</Link>, a 9B model woke in about 20 seconds. With
            this work, we bring down the cold start time of a 475 GiB model from over 10 minutes to about two to three
            minutes. This makes it much more feasible to save costs on large models by scaling-to-zero when the GPU is idle.
            Demand-First Expert Loading is live on <a href="https://www.cerebellumlabs.ai/cloud/">Cerebellum Cloud</a>, where
            DeepSeek V4.1 Flash fine-tunes run on one H200.
          </p>
          <p className="pe-also">
            Also published on the <a href={CEREBELLUM_URL}>Cerebellum blog</a>.
          </p>
        </div>

        <div className="pd-col">
          <footer className="mt-16 md:mt-20">
            <Link href="/writings" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Back to all writings
            </Link>
          </footer>
        </div>
      </article>
      <FiguresRuntime />
    </main>
  );
}
