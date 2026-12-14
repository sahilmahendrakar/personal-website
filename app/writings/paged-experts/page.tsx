import { Metadata } from 'next';
import Link from 'next/link';
import { Urbanist } from 'next/font/google';
import { format, parseISO } from 'date-fns';
import { PAGED_EXPERTS_POST as post } from '@/lib/native-posts';
import { ReadingProgress } from '@/components/ReadingProgress';
import { Fig, FiguresRuntime } from '@/components/paged-experts/Figures';
import { Toc } from '@/components/earlybird/Toc';
import { PostCover } from '@/components/PostCover';
import '../paradee/paradee.css';
import '../earlybird/earlybird.css';
import '../cold-starts/cold-starts.css';
import './paged-experts.css';

// The figures were drawn in Urbanist; keep it so their labels fit.
const urbanist = Urbanist({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-urbanist' });

// This page is the original. The Cerebellum blog's copy points its canonical link here.
const URL = `https://www.sahilmahendrakar.com/writings/${post.id}`;
const CEREBELLUM_URL = 'https://www.cerebellumlabs.ai/blog/deepseek-paged-experts/';
// The cover is animated; link previews get the titled card. www directly so crawlers skip the redirect.
const SHARE_IMAGE = 'https://www.sahilmahendrakar.com/writings/paged-experts/img/card.png';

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
  { id: 'fit-in-memory', label: 'Why a model has to fit in GPU memory' },
  { id: 'few-experts', label: 'Each token uses only a few experts' },
  { id: 'paged-experts', label: 'Paged Experts' },
  { id: 'one-h200', label: 'What fits on one H200' },
  { id: 'costs', label: 'What it costs, and what you give up' },
  { id: 'cold-starts', label: 'How we improved cold starts' },
  { id: 'next-steps', label: 'Next steps' },
];

const LOG_LINE = `Paged experts: K=157 of 384 experts per MoE layer resident (109.96 GiB);
KV cache 524288 tokens, 8 request(s) of 65536 at once`;

const LAUNCH_COMMAND = `python -m sglang.launch_server \\
  --model-path deepseek-ai/DeepSeek-V4.1-Flash-1017 \\
  --tp 1 \\
  --enable-paged-experts \\
  --paged-experts-enable-disk \\
  --paged-experts-host-memory-gb 300 \\
  --moe-runner-backend marlin \\
  --disable-shared-experts-fusion \\
  --engram-config '{"placement": "cpu"}' \\
  --context-length 65536 \\
  --max-running-requests 8`;

export default function PagedExpertsPost() {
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
            DeepSeek V4.1 Flash is one of the strongest open-weight models you can download, which makes it a natural base for
            a custom model. Its weights are also 475 GiB, and an H200 has about 140 GiB of memory. The{' '}
            <a href="https://recipes.vllm.ai/deepseek-ai/DeepSeek-V4.1-Flash">standard recipe</a> spreads the model across{' '}
            <strong>four H200s</strong> or <strong>two B200s</strong>.
          </p>
          <p>
            For a provider serving one copy of the model to thousands of customers, that works out since GPUs can stay highly
            utilized. A custom model is different. As we covered in <Link href="/writings/cold-starts">our post on fast cold
            starts</Link>, a fine-tuned model usually runs on its own hardware and receives much less traffic, so most of what
            you pay for is idle GPU time. Four idle GPUs cost four times as much as one.
          </p>
          <p>
            We got the full DeepSeek V4.1 Flash, in its release precision, serving from a single H200. There is no extra
            quantization and no pruning. We used a technique called Paged Experts from{' '}
            <a href="https://www.lmsys.org/blog/2026-12-02-paged-experts">SGLang</a>. In this post we go over how it works,
            what it costs in speed, and what we changed to make it start faster.
          </p>

          <h2 id="fit-in-memory">Why a model has to fit in GPU memory</h2>
          <p>
            To write one token, a model does a forward pass in which each layer’s weights are read from GPU memory and
            multiplied with the activations. GPU memory is HBM, high-bandwidth memory stacked right next to the chip. An H200
            reads HBM at up to 4.8 TB/s. Host memory is ordinary DRAM, and it reaches the GPU over PCIe, which it reads at about
            52.8 GB/s. On an H200 that is about 90 times slower.
          </p>
          <p>
            A weight that every token reads has to live on the GPU. If it lived in host memory, it would cross that slow link
            on every token. So the usual rule is that the whole model has to fit in GPU memory, with room left over for the KV
            cache.
          </p>
          <p>DeepSeek V4.1 Flash is far over the memory limit of a single H200. Its checkpoint has three parts:</p>
          <div className="pd-table-wrap">
            <table className="pd-table pd-table-text">
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Size</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Routed experts</th>
                  <td>269 GiB</td>
                </tr>
                <tr>
                  <th scope="row">Engram tables</th>
                  <td>189 GiB</td>
                </tr>
                <tr>
                  <th scope="row">Everything else: attention, dense layers, embeddings, vision encoder</th>
                  <td>about 18 GiB</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Neither of the first two fits on an H200 on its own. But we can take advantage of the fact that in a MoE model like
            DeepSeek V4.1 Flash, not all the model weights are read for every token.
          </p>
          <Fig id="fit" />

          <h2 id="few-experts">Each token uses only a few experts</h2>
          <p>
            DeepSeek V4.1 Flash is a mixture-of-experts model. Each of its 40 layers has 384 routed experts, which are small
            feed-forward networks, and a router sends each token to just 6 routed experts, plus one shared expert that every
            token uses. The transformer layers have 552 billion parameters, but a token only passes through 8 to 16 billion of
            them.
          </p>
          <p>
            Put another way, a token reads only 1.6% of the expert weights in each layer. The other 98.4% sit in memory
            untouched for that step.
          </p>
          <Fig id="route" />
          <p>
            Consecutive tokens often keep returning to the same experts. The SGLang team measured this on several
            mixture-of-experts models: with only a portion of the experts on the GPU, a routed expert was missing 6.5 to 36
            times less often than it would be if routing were uniform.
          </p>
          <p>
            The Engram tables are sparse in the same way. <a href="https://arxiv.org/abs/2601.07372">Engram</a> is DeepSeek’s
            n-gram memory: two lookup tables of about 384 million rows each, at layers 1 and 14. A token reads a few rows,
            picked by hashing the tokens just before it. The Engram paper points out that these lookups can be served from host
            memory with negligible overhead, and both vLLM and SGLang can keep the tables there.
          </p>
          <p>
            So 458 of the 475 GiB are weights that any single token barely touches. That is what makes this model a candidate
            for one GPU with a smart paging strategy.
          </p>

          <h2 id="paged-experts">Paged Experts</h2>
          <p>
            Paged Experts is a feature of SGLang, written by Jan Schalkamp and Xiaoyu Zhang with the SGLang team and announced
            on December 2. It treats GPU memory as a cache of experts, the same way an operating system treats RAM as a cache
            of pages on disk.
          </p>
          <ul>
            <li>Each layer gets K slots on the GPU, fewer than its 384 experts. All 384 stay in pinned host memory.</li>
            <li>The router doesn’t know about any of this. It still picks 6 of 384.</li>
            <li>
              Before the layer runs, the GPU checks which of the 6 experts are already in a slot. An expert that is there is
              used where it sits. A missing one is copied from host memory over PCIe into the slot of the least recently used
              expert.
            </li>
            <li>The layer then runs on the GPU as usual.</li>
          </ul>
          <Fig id="paging" />
          <p>
            All of the math still happens on the GPU, with the same kernels and the same weights. Paging changes where an
            expert resides in memory, not what the model computes.
          </p>
          <p>
            The cost is copying an expert from host memory to HBM. One expert of DeepSeek V4.1 Flash is 17.9 MiB, so a miss
            takes well under a millisecond at PCIe speed. As long as most of a token’s 240 expert reads (6 in each of 40
            layers) find their expert in a slot, decoding stays fast.
          </p>
          <p>
            The SGLang post shows this on desktop GPUs, including an earlier DeepSeek model at 13 tokens a second on a 16 GB
            card. We wanted to know whether it holds up for a model three times that size on a datacenter GPU, at a speed a
            customer would accept.
          </p>

          <h2 id="one-h200">What fits on one H200</h2>
          <p>
            When SGLang starts, it reserves the KV cache first and gives the rest of GPU memory to expert slots. We asked for
            8 concurrent requests of up to 65,536 tokens each. That left room for 157 of the 384 experts in each layer:
          </p>
          <pre>
            <code>{LOG_LINE}</code>
          </pre>
          <div className="pd-table-wrap">
            <table className="pd-table pd-table-text">
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Size</th>
                  <th scope="col">Where it lives</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Routed experts, 384 in each of 40 layers</th>
                  <td>269 GiB</td>
                  <td>Pinned host memory. 157 per layer (110 GiB) are also in GPU slots</td>
                </tr>
                <tr>
                  <th scope="row">Engram tables</th>
                  <td>189 GiB</td>
                  <td>Host memory</td>
                </tr>
                <tr>
                  <th scope="row">Everything else</th>
                  <td>about 18 GiB</td>
                  <td>GPU</td>
                </tr>
                <tr>
                  <th scope="row">KV cache for 8 requests of 65,536 tokens</th>
                  <td>the rest</td>
                  <td>GPU</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            The machine is one H200 with 560 GiB of host memory. At that size the memory costs nearly as much as the GPU: on
            Modal, $4.48 an hour for the memory and $4.99 for the H200.
          </p>
          <p>This is the whole launch command:</p>
          <pre>
            <code>{LAUNCH_COMMAND}</code>
          </pre>
          <p>
            The split between slots and KV cache is a dial. Less context or fewer concurrent requests leaves room for more
            experts on the GPU, and more experts means fewer copies.
          </p>
          <p>
            Two notes on hardware. The same setup runs on an H100, where 70 experts per layer fit and one user got 37 to 44
            tokens a second. It does not run on a B200 or B300 yet: the 4-bit kernel that these experts need under paging
            supports Hopper GPUs and the RTX-class Blackwell cards, and nothing else so far.
          </p>

          <h2 id="costs">What it costs, and what you give up</h2>
          <p>
            We measured the 1017 release on Modal, and repeated the main numbers on the{' '}
            <a href="https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214">1214 release</a> the day it came out. For
            comparison, we also measured the same models unpaged on two B200s with vLLM.
          </p>
          <div className="pd-table-wrap">
            <table className="pd-table pd-table-text">
              <thead>
                <tr>
                  <th scope="col" aria-label="Measure" />
                  <th scope="col">One H200, paged</th>
                  <th scope="col">Two B200s, unpaged</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Cost per hour awake</th>
                  <td>
                    <strong>$10.22</strong>
                  </td>
                  <td>$18.29</td>
                </tr>
                <tr>
                  <th scope="row">One user</th>
                  <td>57 to 70 tokens/s</td>
                  <td>199 tokens/s</td>
                </tr>
                <tr>
                  <th scope="row">All users together</th>
                  <td>55 to 75 tokens/s</td>
                  <td>over 2,000 tokens/s</td>
                </tr>
                <tr>
                  <th scope="row">First token, short prompt</th>
                  <td>0.2 to 0.4 s</td>
                  <td>0.3 s</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="csf-note">
            Costs are Modal’s list prices in December 2026 for the GPUs, the host memory (560 GiB paged, 320 GiB unpaged) and
            16 cores. The unpaged total was measured at 128 concurrent requests.
          </p>
          <p>
            <strong>One user gets a usable speed.</strong> The median was 62 tokens a second, about a third of the unpaged
            speed. Part of the gap is the copying of experts into GPU memory. Another issue is that paging can’t yet use the
            model’s draft head for speculative decoding. Tool calls, JSON mode, image input and thinking all worked, and so did
            three tool calls in one answer on the 1214 release.
          </p>
          <p>
            <strong>Users share one budget.</strong> Batching normally lets a GPU serve many users for close to the price of
            one, because the weights are read once for the whole batch. But tokens from different users often don’t share
            experts: each token picks its own 6 of 384 in every layer, so a step for eight users reads, and often copies, up to
            eight times as many. Total throughput stayed between about 55 and 75 tokens a second whether 1 user or 12 were
            connected.
          </p>
          <Fig id="users" />
          <p>
            <strong>Long prompts pay a toll.</strong> An answer is written one token at a time, but a prompt is read many
            tokens at once, in chunks of thousands, and the tokens in one chunk together use nearly all 384 experts in each
            layer. Only 157 fit in the slots, so for every chunk the GPU copies in the rest, a slot’s worth at a time. The
            longer the prompt, the more chunks, and the more copying. The first token came after about 2 seconds for a
            1,700-token prompt and about 10 seconds for a 25,000-token one. A follow-up on the same prefix hits the prefix
            cache and answered in 1.0 to 1.5 seconds. And while a 25,000-token prompt is being read, the GPU has no time for
            anyone else: other users’ answers pause for 7 to 8 seconds.
          </p>
          <p>
            For a busy shared endpoint, this is a bad trade. The hourly cost falls by 44% and the peak throughput falls by far
            more. For a custom model it is a good one. A fine-tune with a handful of users was never going to use 2,000 tokens
            a second. What it costs to serve is the hours it spends awake, and each of those hours is now a little over half
            the price. One GPU is also easier to find than two or four.
          </p>

          <h2 id="cold-starts">How we improved cold starts</h2>
          <p>
            In <Link href="/writings/cold-starts">our post on cold starts</Link> we got a 9B model’s cold start down to about
            20 seconds. DeepSeek V4.1 Flash with Paged Experts took significantly longer. The first time we started it, it took
            33 minutes, and almost none of that was loading weights in the usual sense:
          </p>
          <ul>
            <li>
              <strong>8 minutes</strong> reading the Engram tables from network storage.
            </li>
            <li>
              <strong>5 minutes</strong> compiling kernels for the model’s hyper-connection blocks.
            </li>
            <li>
              <strong>9 minutes</strong> repacking all 15,360 experts into the layout the 4-bit kernel reads.
            </li>
            <li>
              <strong>9 minutes</strong> compiling more kernels while capturing the decode CUDA graph.
            </li>
          </ul>
          <p>
            Repacking and compiling give the same bytes on every start, the same observation behind GPU memory snapshots. So
            we save their output after the first start and load it on every later one, and we made the reading that is left
            faster:
          </p>
          <ul>
            <li>
              <strong>Save the repacked experts.</strong> Repacking turns the 269 GiB of experts into the layout the 4-bit
              kernel reads. SGLang can save the result to disk, so we keep it on the model’s volume, and later starts read it
              instead of redoing the work.
            </li>
            <li>
              <strong>Save the compiled kernels.</strong> They come to about 50 MB. With them saved, compiling the
              hyper-connection kernels went from 315 seconds to 4, and capturing the decode graph from 564 seconds to 13. One
              catch cost us five to six minutes a start until we found it: SGLang keeps part of its kernel cache in a second
              directory, and we weren’t saving that one.
            </li>
            <li>
              <strong>Read the Engram tables in parallel.</strong> SGLang reads them through a memory-mapped file on one
              thread. On network storage each small read waits for a round trip, so the read ran at 0.45 GiB/s. Reading large
              blocks on 16 threads ran at 2 GiB/s per table, and took this step from 420 seconds to 96.
            </li>
            <li>
              <strong>Overlap reading and copying.</strong> While one expert file is being copied into host memory, the next
              few are already being read from storage, and the copying runs on 16 threads.
            </li>
          </ul>
          <Fig id="start" />
          <p>
            A cold start now takes 12 minutes on our best run and 18 on a slower host. What is left is almost entirely reading
            476 GiB from network storage, at 1 to 4 GiB/s depending on the host the container lands on.
          </p>
          <p>
            We also tried a GPU memory snapshot, the technique from that post. Here the snapshot holds 485 GiB of host memory
            and 129 GiB of GPU memory. It worked once: 3.7 minutes from a cold request to the first token. But out of three
            tries, one restored, one fell back to a full start, and one was still restoring after 11 minutes. At this size it
            isn’t dependable yet.
          </p>

          <h2 id="next-steps">Next steps</h2>
          <p>
            Twelve minutes is still too long for the kind of scale to zero we do with small models, where a model can sleep
            soon after its last request. Until the start is faster, a model this size has to stay awake longer between
            requests, and that idle time is exactly the cost we are trying to remove.
          </p>
          <p>
            The fix we want is to apply a similar idea to the cold start. If a token reads 1.6% of the experts, the model
            doesn’t need all 384 in memory before it answers its first request. It can load the 18 GiB dense part, start
            answering, and page experts in from storage as tokens ask for them, while a background fill brings in the rest. We
            are working on that now, and will write more about it soon.
          </p>
          <p>
            The largest open models have been out of reach for a custom deployment unless it had the traffic to keep several
            GPUs busy. Paged Experts allow us to serve large models on cheaper hardware, making them more accessible for
            fine-tuned deployments.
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
