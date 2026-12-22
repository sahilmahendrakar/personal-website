import { Metadata } from 'next';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { KINGLET_POST as post } from '@/lib/native-posts';
import { ReadingProgress } from '@/components/ReadingProgress';
import { Toc } from '@/components/earlybird/Toc';
import { PostCover } from '@/components/PostCover';
import '../paradee/paradee.css';
import '../earlybird/earlybird.css';
import '../opendive/opendive.css';
import './kinglet.css';

const URL = `https://www.sahilmahendrakar.com/writings/${post.id}`;
// The cover is animated; link previews get the titled card. www directly so crawlers skip the redirect.
const SHARE_IMAGE = 'https://www.sahilmahendrakar.com/writings/kinglet/img/card.png';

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
  { id: 'requirements', label: 'Requirements: What Kinglet has to do' },
  { id: 'how-it-works', label: 'How Kinglet works' },
  { id: 'off-the-shelf', label: 'Starting from off-the-shelf models' },
  { id: 'data', label: 'Generating synthetic training data with a teacher model' },
  { id: 'one-step', label: 'Training Kinglet for one-step commands' },
  { id: 'results', label: 'Results on one-step commands' },
  { id: 'multi-step', label: 'Training Kinglet for multi-step tasks' },
  { id: 'what-didnt-work', label: 'What didn’t work' },
  { id: 'next-steps', label: 'Next steps' },
  { id: 'links', label: 'Links' },
];

/** This post's figures: one self-contained page, each figure picked with `?only=`. */
const FIGS = '/writings/kinglet/fig/figures.html';

/** One animated figure, shown in a frame. The page sets the frame's height itself once it has drawn; the ratio holds the space until then. */
function Fig({ src, ratio, title, caption }: { src: string; ratio: string; title: string; caption?: string }) {
  return (
    <figure className="od-fig">
      <iframe src={src} title={title} style={{ aspectRatio: ratio }} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

const ROUNDS: [string, string, string][] = [
  ['Before', 'The one-step Kinglet, run in a loop', '21'],
  ['1', 'Trained on 541 successful runs by the teacher', '20'],
  ['2', 'The teacher corrects Kinglet’s own runs step by step (302 runs, 2,109 corrected steps)', '27 (47%)'],
  ['3', 'Kinglet writes a short thought before each step', '16, and each step is about 20x slower'],
  ['4', '162 more correction runs on top of round 2', 'No gain over round 2'],
];

export default function KingletPost() {
  return (
    <main className="pd eb od kg min-h-screen">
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
            Last week I released <Link href="/writings/opendive">OpenDive</Link>, an open-source, local-first alternative to
            OpenAI’s <a href="https://openai.com/index/meet-skydive/">Skydive</a>. OpenDive listens to what a user says and carries it out on their laptop by opening apps,
            clicking, typing, etc., while the user is still talking.
          </p>
          <p>
            To act while the user is talking, a model has to make two decisions after every word. First, has it heard enough
            to act? Second, which of the few hundred actions on the screen is the right one? I tested nine off-the-shelf
            models. They often picked the right action, but none of them were good at acting while I was still talking.
          </p>
          <p>
            I post-trained my own model to fix this. Kinglet is a 2B parameter computer-use model that runs locally and acts
            word by word. It works alongside Earlybird, the 29M parameter speech-to-text model I wrote about{' '}
            <Link href="/writings/earlybird">here</Link>.
          </p>
          <Fig
            src="/writings/opendive/fig/pipeline.html?only=pipeline"
            ratio="760 / 410"
            title="How the parts of OpenDive fit together"
          />
          <p>
            On a blind test set of one-step commands, Kinglet gets 87% right. The same system with the off-the-shelf base
            model gets 70%, and a frontier model that waits for the user to finish gets 89%. Kinglet also acts before a pause
            on about half of the steps. Multi-step tasks are harder, and Kinglet is still well behind a frontier model there.
          </p>
          <p>In this post, I will go over how Kinglet was trained, including what didn’t work.</p>

          <h2 id="requirements">Requirements: What Kinglet has to do</h2>
          <p>
            Kinglet has two inputs. The first is the words that have been said so far. The second is a list of everything on
            the screen that OpenDive could interact with, like menu items, buttons and text fields. As mentioned in a
            previous <Link href="/writings/opendive">article about how OpenDive works</Link>, Kinglet does not take in an image screenshot as input, but rather a
            text representation of the screen that comes from the macOS Accessibility API.
          </p>
          <p>After every word, Kinglet has to answer with one of three things:</p>
          <ul>
            <li>
              <strong>An action:</strong> pick one of the candidates on the screen
            </li>
            <li>
              <strong>Not yet:</strong> keep listening
            </li>
            <li>
              <strong>Hand off:</strong> the request needs a bigger model
            </li>
          </ul>
          <p>
            For example, suppose I’m in Obsidian and I ask, “could you export this to PDF for me”. Until I say “PDF”, the
            right answer is “not yet”. At “PDF”, it becomes the Export to PDF action, even though I’m still talking.
          </p>
          <p>
            So the model has two things to get right at every word. It has to determine if it has heard enough to act, and
            it has to pick the right candidate action out of a few hundred.
          </p>
          <Fig
            src={`${FIGS}?only=io`}
            ratio="760 / 369"
            title="Kinglet’s inputs and outputs: the words so far and a text representation of the screen go in, and one answer comes out after every word"
          />

          <h2 id="how-it-works">How Kinglet works</h2>
          <p>
            One challenge is that because Kinglet runs locally, we want it to be very resource efficient. Running a large
            model on every word would take a lot of compute and add a lot of latency. Instead, we separate Kinglet’s
            capabilities into two separate functions: 1) deciding whether to act, and 2) deciding which action to take.
          </p>
          <p>Kinglet is made of two sub-models: the gate decision model and the action decision model.</p>
          <p>
            The <strong>gate decision model</strong> is a 23M-parameter encoder, a fine-tuned MiniLM, that runs on the CPU.
            This model has two functions: decide when the action decision model should act, and narrow down the number of
            candidate actions. The gate decision model embeds the words spoken so far and the candidate actions. At each
            subsequent word, it only has to embed the words so far and compare them to the candidates, which takes about
            3 ms.
          </p>
          <p>
            The gate uses the same embeddings to decide when to act. “Not yet” is embedded just like the candidates, and for
            most of a sentence it’s the closest match. Once the words are nearly as close to one of the candidates as they
            are to “not yet”, the gate wakes the action model. In the example above, that happens at the word “PDF”. The 16
            candidate actions closest to the command embedding are passed to the action decision model.
          </p>
          <Fig
            src={`${FIGS}?only=gate`}
            ratio="760 / 531"
            title="The gate’s embedding space for “could you export this to PDF for me”, word by word"
            caption="The gate’s embedding space for this command, from the real embeddings. Each dot’s distance from the center is its distance from the words so far. The direction only spreads the dots out."
          />
          <p>
            The <strong>action decision model</strong> is a 1.9B-parameter model, Liquid’s{' '}
            <a href="https://huggingface.co/LiquidAI/d1-2B">d1-2B</a> with a LoRA adapter, that runs on the GPU. It reads the
            words and the candidates together, so running it on the full list at every word would be too slow. Instead, it
            only runs when the gate wakes it. The action decision model’s inputs are the command and the 16 candidate
            action shortlist forwarded from the gate. It picks either one of the candidate actions, “not yet”, or “hand off”
            in a single pass.
          </p>
          <Fig
            src="/writings/opendive/fig/kingletarch.html?only=kingletarch"
            ratio="760 / 396"
            title="Inside Kinglet: the gate decision model and the action decision model"
          />

          <h2 id="off-the-shelf">Starting from off-the-shelf models</h2>
          <p>
            To measure how well a model decides when to act and which action to take, I put together a test set of 310
            commands on eight real screens captured on my Mac. Each command is fed to the model one word at a time, as if it
            were being spoken. A command only counts as right if every step in it gets the right action and nothing fires
            early.
          </p>
          <p>
            Before training anything, I measured nine open models on this test to see how far I could get off the shelf.
            They could often find the right item, but none of them knew when to wait.
          </p>
          <Fig src={`${FIGS}?only=shelf`} ratio="760 / 451" title="Nine open models on the test set, before any training" />
          <p>
            The one I ended up building on is Liquid’s d1-2B. At the last word of a step it picked the right action 64% of
            the time. But it also acted on 51% of the words where it should have waited, so it got only 9% of whole commands
            right.
          </p>
          <p>
            I still picked it as the base for the action model because it’s a decision model. It answers in a single pass
            without generating any tokens, which keeps it fast. For the gate I picked MiniLM, a much smaller model that’s
            fast enough to run at every word.
          </p>

          <h2 id="data">Generating synthetic training data with a teacher model</h2>
          <p>
            In order to train Kinglet, we need data of half-finished sentences along with the correct action to take.
            There’s no open-source dataset like this that I could find, so I generated one.
          </p>
          <p>
            I started with a variety of screens captured on my Mac. Each capture includes a list of candidate actions from
            the macOS Accessibility API that Kinglet would see in OpenDive. For each action in a list, a larger teacher model
            wrote several ways a person might ask for it. Some name the menu item directly, and some are casual wordings
            that don’t use the item’s name at all. Every command is then checked by a second model and sometimes by a third
            one from a different model family. Then, each command is cut into subsequences at each word. This gives us a dataset of commands and their corresponding actions.
          </p>
          <p>
            To improve quality control, we used another LLM checker which gets the screen and the command, but not the
            intended answer, and has to pick the action itself. A row is kept only if the checkers pick the intended action.
            This check allows us to throw out data that is too hard and would otherwise just add noise.
          </p>
          <p>Using this method, I created a synthetic dataset of about 10,000 commands and actions.</p>

          <Fig
            src={`${FIGS}?only=data`}
            ratio="760 / 537"
            title="How the training data is made: pick an action on a captured screen, a teacher model writes commands for it, a checker picks blind, and each kept command is cut at every word"
          />

          <h2 id="one-step">Training Kinglet for one-step commands</h2>
          <p>
            The two models are trained separately. The gate is trained first. The action model is then trained on the gate’s
            shortlists, so during training it sees the same kind of options that it gets in the app.
          </p>
          <p>
            Both models are trained with supervised learning using a cross-entropy loss. At each word, the model scores
            every candidate action. The loss is computed against the correct answer from the dataset. The gate is
            fine-tuned in full. The action model is trained with a LoRA adapter of rank 16 and its base weights are
            frozen. For both models, I kept the checkpoint with the lowest loss on a held-out set.
          </p>

          <h3>The gate decision model</h3>
          <p>
            The gate is a MiniLM that is fully fine-tuned. It’s trained so that the words so far in embedding space end up
            closest to the right candidate, or closest to “not yet” when it’s too early to act. For example, “could you
            export this to” should end up closest to “not yet”, while “could you export this to PDF” should end up closest
            to Export to PDF. The final version is trained on about 61,000 examples like these, one for each word in the
            training commands.
          </p>
          <Fig
            src={`${FIGS}?only=gatefit`}
            ratio="760 / 392"
            title="How often the gate ranks the right candidate first over 8,400 training steps: 46% to 92% on held-out training commands"
          />

          <h3>The action decision model</h3>
          <p>
            The action model is d1-2B with a LoRA adapter, which adds 16.5M weights, under 1% of the model. After training
            it picks the right candidate on about 90% of steps, up from 82% before.
          </p>
          <Fig
            src={`${FIGS}?only=pick`}
            ratio="760 / 392"
            title="The action model’s accuracy at picking the right candidate over 276 training steps: 81% to 93% on held-out training commands, and 82% to 90% on the test set"
          />

          <h3>Teaching it to wait</h3>
          <p>
            At this point Kinglet was accurate but late. In this first version the small model decided on its own when to
            act, and to keep it from acting too early it had to be very cautious. It acted before a pause on only 9% of
            steps. Loosening it didn’t help, since acting early on 40% of steps meant a wrong action on about 20% of all
            steps. The rest of the time the system waited for a pause, or for a word like “and”, before asking the action
            model.
          </p>
          <p>
            The action model couldn’t be asked any earlier because “not yet” had been left out of its training. It had only
            ever seen moments where acting was right, so it always picked something.
          </p>
          <p>
            The fix was to make “not yet” a trained answer. I retrained the action model on 15,946 examples, 61% of them
            moments where it should keep listening. With that, the decision of when to act moved to the action model, and
            the small model became the gate that only wakes it up.
          </p>
          <Fig
            src={`${FIGS}?only=wait`}
            ratio="760 / 392"
            title="The action model on held-out moments while “not yet” is trained: it goes from waiting 11% of the time to 86%"
          />
          <p>
            After this change Kinglet acted early and correctly on 30% of steps instead of 9%, with the same accuracy. On
            steps followed by another step, like “open Spotify and ...”, it went from 4 of 53 to 37 of 53.
          </p>

          <h2 id="results">Results on one-step commands</h2>
          <p>
            I tested Kinglet on a blind test set that I froze before scoring anything on it. It has 356 commands on 12 new
            screens, including four apps that never appear in training. Each command is scored end to end, with the whole
            system running as it does in the app.
          </p>
          <Fig
            src={`${FIGS}?only=frontier`}
            ratio="760 / 466"
            title="Accuracy against earliness on the blind test set of 356 commands: Kinglet at three settings, off-the-shelf d1-2B behind the same gate, and a frontier model that waits"
          />
          <p>
            Kinglet has a setting for how eagerly it acts, so it shows up as three points. The app uses the most eager
            one.
          </p>
          <p>
            On one-step commands, Kinglet has accuracy comparable to a frontier model, though it acts much quicker.
          </p>
          <p>
            I also used my first test set to see how much each stage of training helped. There, Kinglet went from 9% of
            commands right off the shelf to 83%, after a final retrain of both models on the full dataset. The first test set
            uses the same screens as the training data, so the blind set is the better measure of how Kinglet does in
            practice.
          </p>
          <Fig
            src={`${FIGS}?only=climb`}
            ratio="760 / 388"
            title="Whole commands right on the first test set at each stage, from 9% off the shelf to 83%"
          />

          <h2 id="multi-step">Training Kinglet for multi-step tasks</h2>
          <p>
            So far Kinglet maps one spoken step to one action. But many requests require actions chained together. For
            example, a command like “play the Dwarkesh podcast” takes a search, a click, and a press on Play.
          </p>
          <p>
            I tried a variety of techniques to improve Kinglet at multi-step tasks. First, I updated the harness so that
            the model can run in a loop. It takes an action, reads the screen again, and picks the next action given the
            goal and what it has done so far. It keeps going until it’s done or stuck.
          </p>
          <p>
            I also tried further post-training Kinglet specifically for multi-step tasks. For training data, I had a
            frontier model work through 1,269 practice tasks on rented Macs in the cloud, using OpenDive’s own actions,
            and trained Kinglet on those runs. I also tried training Kinglet to write out a short thought before each
            step, though this didn’t improve performance and instead slowed it down. I ran four rounds of training and
            scored each one on the same 58 simple held-out tasks:
          </p>
          <div className="pd-table-wrap">
            <table className="pd-table pd-table-text kg-table">
              <thead>
                <tr>
                  <th scope="col">Round</th>
                  <th scope="col">What changed</th>
                  <th scope="col">Tasks completed (of 58)</th>
                </tr>
              </thead>
              <tbody>
                {ROUNDS.map(([round, what, done]) => (
                  <tr key={round}>
                    <th scope="row" className={round === '2' ? 'pd-table-us' : ''}>{round}</th>
                    <td className={round === '2' ? 'pd-table-us' : ''}>{what}</td>
                    <td className={round === '2' ? 'pd-table-us' : ''}>{done}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Round 2 performed the best and it was the checkpoint that the final Kinglet used. It’s a second 33 MB LoRA
            adapter on the same model, and it’s only used for multi-step tasks.
          </p>
          <Fig
            src={`${FIGS}?only=nextstep`}
            ratio="760 / 392"
            title="How often Kinglet picks the right next action on held-out practice tasks during round 2: 34% with the one-step Kinglet, 64% at the checkpoint that was kept"
          />
          <p>
            There is certainly still room for improvement here. Kinglet often says it’s done when it hasn’t completed a
            task. On harder tasks modelled on the Skydive demos it completes 5 of 24, while the frontier model I used as the
            teacher completes 22 of 24, so those tasks still need hand-off. It’s also slower. A step in a multi-step task
            takes about 1.5 s on my M4 Pro MacBook, against about 265 ms for a one-step command, since the model reads about
            100 options instead of 16.
          </p>
          <p>
            On multi-step tasks, Kinglet is still well behind the frontier model. Here are one-step and multi-step tasks side
            by side:
          </p>
          <Fig
            src={`${FIGS}?only=compare`}
            ratio="760 / 297"
            title="One-step commands: frontier model 89%, Kinglet 87%, off-the-shelf d1-2B 70%. Multi-step tasks: frontier model 98%, Kinglet 39%"
          />

          <h2 id="what-didnt-work">What didn’t work</h2>
          <p>Not everything I tried made it into Kinglet:</p>
          <ul>
            <li>
              <strong>Reinforcement learning on the timing.</strong> Before “not yet” was a trained answer, I tried
              reinforcement learning on the small model to teach it when to act. It got a reward for a right action, a
              penalty for a wrong one, and a small penalty for every word it waited. It learned to take fewer wrong actions,
              but its timing didn’t improve and it didn’t get more commands right in any of six runs. What made Kinglet act
              earlier was training “not yet” as a plain label.
            </li>
            <li>
              <strong>Distilling the action model into the gate.</strong> Off the shelf, d1-2B picked the right action
              more often than an early version of the gate did on the test set (74% against 68%). So I tried training the
              gate to match d1-2B’s scores as well as the labels. Across five runs the gate didn’t pick the right action any more often, and it got
              worse at building the shortlist. The right action was in its top 32 on 94% of steps instead of 98%.
            </li>
            <li>
              <strong>More data of the same kind.</strong> 1,866 more commands and a retrain came out slightly worse on the
              blind set, at 304 of 356 against 309.
            </li>
            <li>
              <strong>Thinking before each step, and more correction runs.</strong> These are rounds 3 and 4 of the
              multi-step training above. In round 3, I trained Kinglet to write a one-line thought before picking each
              action, copied from the frontier model’s reasoning on the same step. It finished 16 of the 58 tasks instead
              of 27, got stuck on more than half of the test tasks, and each step took about 20 times longer. In round 4, I
              collected 162 more runs where the frontier model corrects Kinglet step by step, this time starting from the
              round 2 model. The loss on held-out tasks never got lower than round 2’s so we didn’t pursue it further.
            </li>
          </ul>

          <h2 id="next-steps">Next steps</h2>
          <ul>
            <li>
              <strong>Better performance on multi-step tasks.</strong> Right now Kinglet completes about half of the simple
              multi-step tasks I tested, and harder ones still need to be handed off to a bigger model. I want to keep
              improving this so that more tasks can run fully on the laptop.
            </li>
            <li>
              <strong>Fewer false “done” answers.</strong> Kinglet often says a multi-step task is done when it isn’t. This
              is its most common failure on these tasks, and further training should help Kinglet persist on multi-step
              tasks.
            </li>
            <li>
              <strong>Learning from use.</strong> If I undo an action right after OpenDive takes it, or say no when it asks
              for confirmation, the action was probably wrong. These signals could be used as training data to create a
              continuously improving OpenDive.
            </li>
          </ul>

          <h2 id="links">Links</h2>
          <ul>
            <li>Try it out: <a href="https://tryopendive.com">tryopendive.com</a></li>
            <li>GitHub: <a href="https://github.com/sahilmahendrakar/opendive">github.com/sahilmahendrakar/opendive</a></li>
            <li>
              Kinglet weights:{' '}
              <a href="https://huggingface.co/sahilmahendrakar/Kinglet-2B">huggingface.co/sahilmahendrakar/Kinglet-2B</a>
            </li>
            <li>The base of the action model: <a href="https://huggingface.co/LiquidAI/d1-2B">d1-2B</a></li>
            <li>
              Earlier posts: <Link href="/writings/opendive">OpenDive</Link> and{' '}
              <Link href="/writings/earlybird">Earlybird</Link>
            </li>
          </ul>
        </div>

        <div className="pd-col">
          <footer className="mt-16 md:mt-20">
            <Link href="/writings" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Back to all writings
            </Link>
          </footer>
        </div>
      </article>
    </main>
  );
}
