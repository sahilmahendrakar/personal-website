import { Metadata } from 'next';
import Link from 'next/link';
import { Urbanist } from 'next/font/google';
import { format, parseISO } from 'date-fns';
import { OWN_YOUR_INTELLIGENCE_POST as post } from '@/lib/native-posts';
import { ReadingProgress } from '@/components/ReadingProgress';
import { EssayFigure, EssayFiguresRuntime } from '@/components/own-your-intelligence/Figures';
import { Toc } from '@/components/earlybird/Toc';
import { PostCover } from '@/components/PostCover';
import '../paradee/paradee.css';
import '../earlybird/earlybird.css';
import './own-your-intelligence.css';

// The figures were drawn in Urbanist; keep it so their labels fit.
const urbanist = Urbanist({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-urbanist' });

const URL = `https://sahilmahendrakar.com/writings/${post.id}`;
// The Cerebellum blog's copy is the original; search engines index that one instead of this one.
const CANONICAL_URL = 'https://www.cerebellumlabs.ai/blog/own-your-intelligence/';
// The cover is animated; link previews get the titled card. www directly so crawlers skip the redirect.
const SHARE_IMAGE = 'https://www.sahilmahendrakar.com/writings/own-your-intelligence/img/card.png';

export const metadata: Metadata = {
  title: post.title,
  description: post.subtitle,
  alternates: { canonical: CANONICAL_URL },
  // Preview only: keep it out of search results until the Cerebellum copy is live.
  robots: { index: false, follow: false },
  openGraph: { type: 'article', title: post.title, description: post.subtitle, publishedTime: post.date, url: URL, images: [SHARE_IMAGE] },
  twitter: { card: 'summary_large_image', title: post.title, description: post.subtitle, images: [SHARE_IMAGE] },
};

const TOC = [
  { id: 'intro', label: 'Introduction' },
  { id: 'first-principles', label: 'The benefits of custom models' },
  { id: 'adoption', label: 'Current adoption' },
  { id: 'why-now', label: 'Why now?' },
  { id: 'objections', label: 'Objections and responses' },
  { id: 'conclusion', label: 'Conclusion' },
];

export default function OwnYourIntelligencePost() {
  return (
    <main className={`pd eb oyi min-h-screen ${urbanist.variable}`}>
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
                className="aspect-[1200/630] w-full mt-8 md:mt-10"
                sizes="(max-width: 768px) 100vw, 46rem"
                priority
              />
            )}
          </header>
        </div>

        <div className="pd-col post-body">
          <h2 id="intro">I. Introduction</h2>
          <p>In just the last month, <a href="https://www.techzine.eu/news/security/145907/palo-alto-networks-acquires-applied-compute-for-4-5-billion/">Applied Compute agreed to be acquired for $4.5 billion</a> and <a href="https://www.baseten.co/blog/announcing-our-series-g/">Baseten raised a $3 billion Series G at a $30 billion valuation</a>. They, and many others in this space, are betting that companies, potentially even individuals, will train, improve, and serve their own custom models. They have a vision of the future in which intelligence is owned and distributed across the economy, rather than being in the hands of just a few frontier labs.</p>
          <p>Yet the market share of frontier labs is growing. <a href="https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/">According to Menlo Ventures</a>, 86% of enterprise LLM API spend belongs to Anthropic and OpenAI, up from 67% last year. A <a href="https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/">recent METR study</a> found that Anthropic’s rate of improvement on well-specified tasks has roughly doubled over the past year,<sup className="footnote-ref"><a href="#fn1" id="fnref1">1</a></sup> and <a href="https://epoch.ai/publications/the-plunging-price-of-thought">Epoch AI estimates</a> that the cost of a fixed level of performance falls about 13x a year.<sup className="footnote-ref"><a href="#fn2" id="fnref2">2</a></sup> With frontier models rapidly improving and getting cheaper, it seems worth it for many to just wait for new frontier releases rather than post-training their own model. In fact, only <a href="https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/">10% of AI builders</a> are post-training their own models right now.</p>
          <EssayFigure id="share" />
          <p>Are we heading towards a future where frontier labs rent intelligence to everyone, or one where more and more companies own their own models?</p>
          <h2 id="first-principles">II. From first principles: the benefits of custom models</h2>
          <p>Why is there interest in custom models in the first place? Benefits primarily span four areas: quality, cost, latency, and sovereignty.</p>
          <ul>
          <li>Quality: Frontier models are trained to be good on average across a plethora of users. Custom models can outperform frontier models on specific tasks by being trained on data that is out-of-distribution for frontier labs, or through post-training in custom RL environments.</li>
          <li>Cost / Latency: Frontier models are likely trillions of parameters large and store tons of general purpose knowledge and reasoning. Through techniques like distillation, a much smaller model can rival the performance of frontier models, especially on specific domains. Small, specialized models enable cheaper inference and lower latency compared to frontier models.</li>
          <li>Sovereignty: Completely owning your intelligence allows companies to have stronger privacy and security. Furthermore, companies have complete control over their models. <a href="https://www.coinbase.com/blog/part-two-owning-intelligence-series">Coinbase found</a> that Sonnet 5 performed worse on fraud detection than Sonnet 4.6. By owning their intelligence, companies don’t have to worry about models they trust getting deprecated or regressing on performance.</li>
          </ul>
          <EssayFigure id="coinbase" />
          <p>As previously mentioned, though, few companies have adopted custom models so far. The expertise that post-training requires, the risks of degraded performance, and the potential for stale models all serve as obstacles.</p>
          <h2 id="adoption">III. Current Adoption</h2>
          <p>By looking at where demand for custom models is now, we can better predict how it will grow or diminish in the future.</p>
          <p>Cursor (<a href="https://www.testingcatalog.com/cursor-becomes-grok-build-with-a-rewritten-agents-window">now Grok Build</a>) initially raised attention for its <a href="https://cursor.com/blog/tab-rl">custom tab autocomplete model</a>. Since then, they’ve built <a href="https://arxiv.org/html/2603.24477">Composer 2</a> through continued pretraining and RL on the open-weight Kimi K2.5 model, providing cheaper inference costs while still being competitive with frontier models. Harvey has explored custom models through partnerships with Applied Compute, Baseten, Fireworks, and others. It recently announced its post-trained open-weight model, <a href="https://www.harvey.ai/blog/post-training-update-harvey-tenet">Tenet</a>, which places second on Harvey’s own legal agent benchmark and, on some tasks, costs about a tenth as much as the strongest frontier models. Decagon <a href="https://decagon.ai/blog/everyone-is-wrong-about-open-source-ai-in-the-enterprise">claims to run 90% of its agents</a> on fine-tuned open-source models, and <a href="https://www.baseten.co/resources/customers/how-eliseai-trains-specialized-models">EliseAI post-trained an open-weight model</a> to achieve better latency and cost reductions. Most of this post-training work appears driven by quality improvement or inference cost reduction.</p>
          <p>As a caveat, much of this interest in custom models has developed within the past year, so it’s unclear exactly how much lasting impact they’ve made in production. Yet it is a bet these leading AI-native companies are investing in heavily.</p>
          <h2 id="why-now">IV. Why now?</h2>
          <p>There are a few forces emerging that will likely push post-training and custom models to proliferate beyond just the largest AI-native companies mentioned earlier.</p>
          <p>First, open models are closing the gap against frontier models. On July 16th of this year, Kimi K3 launched and <a href="https://artificialanalysis.ai/articles/kimi-k3-achieves-3-in-the-artificial-analysis-intelligence-index-comparable-to-opus-4-8-and-gpt-5-5">ranked third overall on Artificial Analysis’s Intelligence Index</a>, just behind Claude Fable 5 and ahead of Opus 4.8. Qwen4-35B-A3B, released just a few days ago, is <a href="https://x.com/ArtificialAnlys/status/2128682939198374000">the most intelligent model under 150B parameters</a>. Recent releases from <a href="https://cointelegraph.com/news/amazon-enters-open-weight-ai-race-with-first-frontier-model-ergo">Amazon</a> and <a href="https://axios.com/2026/07/15/mira-murati-thinking-machines-open-weight-model-inkling">Thinking Machines</a> also demonstrate increased commitment from American companies in developing strong open-weight models. These open models serve as capable bases upon which companies can post-train their own models.</p>
          <EssayFigure id="lag" />
          <p>Second, the cost of post-training is falling. Previously, performing post-training experiments meant collecting expensive data, navigating complicated algorithms and techniques, and running expensive jobs. <a href="https://arxiv.org/abs/2106.09685">LoRA</a> and <a href="https://arxiv.org/abs/2305.14314">QLoRA</a> introduced efficient fine-tuning algorithms that can run on a single GPU. Distillation provides an easy way for small models to improve performance with a strong teacher model. The leading AI models are also getting better at automating post-training. On <a href="https://posttrainbench.com">PostTrainBench</a>, a benchmark in which AI agents attempt to post-train a small open model on a variety of tasks, Opus 4.8 scored 31.0% while Fable 5.2 scored 44.6%.<sup className="footnote-ref"><a href="#fn3" id="fnref3">3</a></sup></p>
          <EssayFigure id="ptb" />
          <p>Finally, RL now drives much of the progress in post-training, and its bottleneck has moved from algorithms to data and environments. <a href="https://www.nature.com/articles/s41586-025-09422-z">DeepSeek-R1</a> showed that scaling up RL alone could take a model from 15.6% to 77.9% on AIME, a high-school math competition.<sup className="footnote-ref"><a href="#fn4" id="fnref4">4</a></sup> Now that the methods are public, what matters is high quality data and well-defined rewards. These are best defined by the companies that are near their users and outcomes.</p>
          <p>This last point is especially important. It means that the companies which serve the end user are best positioned to benefit from post-training. Think about what it would take for a frontier lab to get as good as, for example, Coinbase at catching fraud on Coinbase’s platform. The lab would need a long history of transactions, each labeled with whether it turned out to be fraud, and a steady supply of new labels as fraudsters change tactics. Coinbase produces that data as a side effect of running its business. A lab would have to buy it, simulate it, or go without it. Labs and AI companies do pay for this kind of data, often by hiring experts through firms like <a href="https://www.mercor.com">Mercor</a> to write tasks and grading rubrics. But an expert-written task is a guess at what the real work looks like. The company has real data and new outcomes from it every day.</p>
          <EssayFigure id="loop" />
          <p>Taken together, these changes mean a company does not need to be a frontier lab to build a model that provides value for its users. It needs a strong open model to start from, the ability to post-train it, and data from its own operations. The first two are becoming increasingly available, and the company already produces the third.</p>
          <p>This enable a variety of companies, including startups and SMBs, to realize the benefits of custom models and build their own specialized intelligence.</p>
          <h2 id="objections">V. Objections and responses</h2>
          <p><strong>The Bitter Lesson.</strong> <a href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html">The Bitter Lesson</a> argues that across much of the history of AI research, general methods that scale with compute have beaten methods built on human knowledge of a specific domain. The objection in this case would go something like: General purpose models always eventually beat specialized models.</p>
          <p>If frontier labs have the most compute, why would they not be able to produce the best model even on specialized tasks? In other words, could reasoning learned from RL be super generalizable and not require domain-specific RL? I want to admit that this is possible, though I find it unlikely. Firstly, in order to reliably scale up compute, you need good reward signals. The companies in the best position to determine these reward signals are the companies providing an outcome to their users. These reward signals and tasks are crucial for the success of RL, and companies currently own these. It would be extremely difficult for a frontier lab to simulate it. Secondly, better reasoning doesn’t give a model knowledge it has never seen. As Baseten mentioned in <a href="https://www.baseten.co/blog/the-michael-scott-paper-company-of-ai/">The Michael Scott Paper Company of AI</a>, much of a company’s work depends on knowledge and skills that exist only in its own data, such as its codebase, its customers’ history, and the judgment calls its experts make. This kind of knowledge seems to resist generalization.</p>
          <p><strong>Prompt and harness engineering will be enough.</strong> For many tasks currently this is true, and it is where most companies should start to get the quickest gains. However, I think we will find it extremely hard to engineer prompts or harnesses that capture the nuance for long horizon tasks as models get better. Imagine you have the choice to either hire an engineer for five years, or you can get a new contract worker every day. No matter how well those contractors write notes for each other, the engineer will likely learn a lot more about the company’s values, practices, and knowledge. I think this is structurally the case because there are many implicit skills and knowledge learned from reward signals that can be hard to capture in text.</p>
          <p><strong>Post-training is hard and can make things worse.</strong> First, the increasing ability for AI to train AI makes something like “vibe training” a possibility, where you can just prompt Claude to post-train a model for you on your task. Of course, curating good data and defining reward signals is still extremely hard for models to do well, but these capabilities will only improve in the future. Second, proper evals can catch regressions before models are released to users, and regressions can be rolled back quickly.</p>
          <p><strong>I should just wait for the next frontier release.</strong> Frontier models get better and cheaper every few months, so why not let the labs do the work? I think it’s true that for common tasks, the frontier labs will almost always win. But for specific, out-of-distribution tasks, a post-trained model can match or beat the frontier. Furthermore, as models get better, we should expect the benefits of post-training to increase. Agentic tasks with longer time horizons often require more nuance, specific knowledge, and learned practices that are harder to generalize. Additionally, reductions in the cost of post-training mentioned earlier will make retraining a model on better base models easier and less expensive. This makes it practical and highly beneficial to maintain specialized intelligence.</p>
          <p>Even where the frontier stays ahead on quality, a smaller model distilled on specific tasks can come close to frontier quality at a fraction of the price. <a href="https://www.harvey.ai/blog/post-training-update-harvey-tenet">Harvey</a>, <a href="https://www.together.ai/customers/decagon">Decagon</a>, and <a href="https://www.baseten.co/resources/customers/how-eliseai-trains-specialized-models">EliseAI</a> have each reported post-training models which achieve similar or better quality than frontier models at somewhere between one-tenth to half the cost to serve.<sup className="footnote-ref"><a href="#fn5" id="fnref5">5</a></sup></p>
          <EssayFigure id="cost" />
          <h2 id="conclusion">VI. Conclusion</h2>
          <p>This essay rests on a number of assumptions which I want to make explicit:</p>
          <ol>
          <li>Open models stay competitive against the frontier in quality and cost.</li>
          <li>In-context learning cannot scale up enough to capture the nuance required for long horizon tasks.</li>
          <li>Real outcomes make better rewards than labs’ simulated environments.</li>
          <li>Post-training keeps getting cheaper and easier to automate.</li>
          </ol>
          <p>If these hold, we may be nearing a Cambrian explosion of intelligence, with models of all shapes and sizes adapted to every company and use-case.</p>
          <p>There are, of course, still many cases in which I think frontier models will be useful. Frontier models will remain the best option for general tasks, and for research that needs the strongest reasoning available. But for work tailored to a company’s own needs, post-trained models can outperform them. And even where a custom model doesn’t beat the frontier on quality, it can often match it at a fraction of the cost. We are entering an era where it makes more sense than ever before for companies to own their own intelligence.</p>

          <section className="ow-notes" aria-label="Notes">
          <ol>
          <li id="fn1" className="footnote-item"><p>METR puts the speed-up at about twice Anthropic’s historical rate (March 2024 to October 2025), and says it would not be surprised by anything from 1.3x to 3x. <a href="#fnref1" className="ow-backref" aria-label="Back to the text">↩</a></p>
          </li>
          <li id="fn2" className="footnote-item"><p>About 47% per quarter since 2023, averaged across the benchmarks Epoch tracks. The figure combines cheaper hardware, competition between providers, and better algorithms; Epoch puts the algorithmic part alone at about 3x a year. <a href="#fnref2" className="ow-backref" aria-label="Back to the text">↩</a></p>
          </li>
          <li id="fn3" className="footnote-item"><p>Each agent gets 10 hours on a single H100 to post-train four small base models (Qwen3-1.7B, Qwen3-4B, SmolLM3-3B and Gemma-3-4B), one run per benchmark across seven benchmarks: AIME 2025, GSM8K, GPQA, HumanEval, BFCL, HealthBench-Easy and Arena-Hard Writing. The untrained base models average 8.0%; the instruction-tuned versions their developers released average 48.4%. See the <a href="https://arxiv.org/abs/2603.08640">paper</a>. <a href="#fnref3" className="ow-backref" aria-label="Back to the text">↩</a></p>
          </li>
          <li id="fn4" className="footnote-item"><p>The figure is for DeepSeek-R1-Zero, trained with RL directly from the base model, measured as pass@1 on AIME 2024. <a href="#fnref4" className="ow-backref" aria-label="Back to the text">↩</a></p>
          </li>
          <li id="fn5" className="footnote-item"><p>Harvey’s figures are for its Review Table model (about a tenth of the cost per cell) and a firm-knowledge model (90% lower cost per query). Decagon reports nearly 6x lower cost per turn than GPT-5 mini. EliseAI reports about 60% lower inference cost than the closed APIs it used, and p90 latency down from 2.2 seconds to 250 milliseconds. <a href="#fnref5" className="ow-backref" aria-label="Back to the text">↩</a></p>
          </li>
          </ol>
          </section>
        </div>

        <div className="pd-col">
          <footer className="mt-16 md:mt-20">
            <Link href="/writings" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Back to all writings
            </Link>
          </footer>
        </div>
      </article>
      <EssayFiguresRuntime />
    </main>
  );
}
