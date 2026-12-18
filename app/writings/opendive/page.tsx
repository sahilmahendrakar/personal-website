import { Metadata } from 'next';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { OPENDIVE_POST as post } from '@/lib/native-posts';
import { ReadingProgress } from '@/components/ReadingProgress';
import { Toc } from '@/components/earlybird/Toc';
import { PostCover } from '@/components/PostCover';
import { TweetEmbed } from '@/components/opendive/TweetEmbed';
import '../paradee/paradee.css';
import '../earlybird/earlybird.css';
import './opendive.css';

const URL = `https://www.sahilmahendrakar.com/writings/${post.id}`;
// The cover is animated; link previews get the titled card. www directly so crawlers skip the redirect.
const SHARE_IMAGE = 'https://www.sahilmahendrakar.com/writings/opendive/img/card.png';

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
  { id: 'different', label: 'How OpenDive is different' },
  { id: 'overview', label: 'An overview of how OpenDive works' },
  { id: 'hearing', label: 'Hearing words as they are spoken' },
  { id: 'screen', label: 'Reading the screen quickly' },
  { id: 'kinglet', label: 'Kinglet: deciding when to act and what to do' },
  { id: 'acting', label: 'Carrying out the action' },
  { id: 'hand-off', label: 'Handing off bigger requests' },
  { id: 'next-steps', label: 'Next steps' },
  { id: 'links', label: 'Links' },
];

/** YouTube id of the demo video (the part after "v=" or "youtu.be/"). Empty hides the video. */
const DEMO_VIDEO_ID = 'fZiF15VsVLE';

/** Link to the demo post on X. When set, the post is embedded in place of the YouTube video (the video stays as the fallback if X can't load). */
const DEMO_TWEET_URL = 'https://x.com/sahilmdkr/status/2132995615969951816';

/** The demo video, served from YouTube's no-cookie domain. The frame matches the recording's 1664 x 1080 shape. */
function DemoVideo({ id }: { id: string }) {
  if (!id) return null;
  return (
    <figure className="od-fig od-video">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`}
        title="OpenDive demo"
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </figure>
  );
}

/** One animated figure: a self-contained page in public/writings/opendive/fig, shown in a frame. */
function Fig({ file, only, ratio, title }: { file: string; only: string; ratio: string; title: string }) {
  return (
    <figure className="od-fig">
      {/* The page sets the frame's height itself once it has drawn; the ratio holds the space until then. */}
      <iframe src={`/writings/opendive/fig/${file}.html?only=${only}`} title={title} style={{ aspectRatio: ratio }} />
    </figure>
  );
}

export default function OpenDivePost() {
  return (
    <main className="pd eb od min-h-screen">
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
            About a month ago I released <Link href="/writings/earlybird">Earlybird</Link>, a small speech-to-text model that
            predicts each word before the speaker finishes saying it. The reason I cared about getting words early is that a
            voice agent could use them to start working while I’m still talking, instead of waiting for me to finish the
            sentence.
          </p>
          <p>
            Recently, OpenAI launched <a href="https://openai.com/index/meet-skydive/">Skydive</a>, a feature in ChatGPT for Mac built around a similar idea. You talk, and a large
            model in the cloud watches your screen and clicks and types for you, often before you’ve finished the sentence.
            Skydive, however, is pretty expensive and built around cloud models. I wanted to see how close I could get with
            small models running entirely on my own laptop.
          </p>
          <p>
            OpenDive is the result. It’s an open-source app for the Mac that listens to what I say and
            carries it out on my screen by clicking, typing, and interacting with apps. Everything runs locally. If I say
            “open Spotify and play Kind of Blue”, Spotify starts opening as soon as I say “Spotify”, while I’m still saying
            the rest of the sentence.
          </p>

          <p>Here’s a demo of OpenDive:</p>
          {DEMO_TWEET_URL ? <TweetEmbed url={DEMO_TWEET_URL} fallback={<DemoVideo id={DEMO_VIDEO_ID} />} /> : <DemoVideo id={DEMO_VIDEO_ID} />}

          <h2 id="different">How OpenDive is different</h2>
          <p>
            Voice-driven computer-use agents usually work in a loop. First, a speech-to-text model waits for me to finish
            talking and turns what I said into text. Then the agent takes a screenshot, sends it along with the text to a
            large model in the cloud, gets one action back, and then takes another screenshot to see what changed. Each trip
            around the loop takes a few seconds, and a model that large can’t run on a laptop.
          </p>
          <Fig
            file="figure1"
            only="fig1a"
            ratio="760 / 480"
            title="The usual loop: nothing happens until the sentence ends, then each action is one trip to a large cloud model"
          />
          <p>
            OpenDive does things differently. After every word, it looks at what I’ve said so far and what’s on the screen,
            and decides whether it’s time to act and what to do. It’s built on two custom post-trained models that run
            locally: Earlybird for speech-to-text, and Kinglet for deciding what to do on the computer. Kinglet itself is
            split between two models. A 23M-parameter gate listens to every word, and a 1.9B-parameter action model decides
            what to do.
          </p>
          <Fig
            file="figure1"
            only="fig1b"
            ratio="760 / 480"
            title="OpenDive on the same sentence: it acts at the word Spotify and again at the word Blue, and nothing leaves the Mac"
          />
          <p>
            In this post I go over the architecture of OpenDive and how each of these parts works together for a responsive,
            realtime experience. In another post, I will go over how Kinglet was trained.
          </p>

          <h2 id="overview">An overview of how OpenDive works</h2>
          <p>
            At a high-level here’s what happens when you talk to OpenDive. First, the STT model Earlybird turns the audio into
            words as you are speaking. At the first word, OpenDive also reads the screen and builds a list of everything it
            could interact with. Each new word and that list then goes to the computer use model Kinglet. Kinglet itself is
            made of two sub-models. The first is a small and fast gate decision model, which decides if Kinglet should take
            any action. If the gate decides that an action should be taken, then a larger action decision model determines
            exactly what should be done. OpenDive carries out the actions through macOS. If the request is particularly
            difficult and requires reasoning, Kinglet can optionally decide to hand off to a larger cloud model.
          </p>
          <Fig
            file="pipeline"
            only="pipeline"
            ratio="760 / 410"
            title="How the parts of OpenDive fit together"
          />
          <p>
            OpenDive uses a modular architecture, which means that any model can be swapped out. We’ll walk through every
            step in this architecture.
          </p>

          <h2 id="hearing">Hearing words as they are spoken</h2>
          <p>
            The first step in OpenDive is to recognize what the user is saying, as it’s being said. Our requirements for this
            step then are as follows:
          </p>
          <ul>
            <li>Streaming: words should be recognized as they are spoken, instead of waiting for the end of an utterance</li>
            <li>Accuracy: words should be recognized accurately while maintaining low latency</li>
            <li>Local: the model should be small enough to run on device</li>
          </ul>
          <p>
            The default STT model OpenDive uses is Earlybird, a 29M-parameter streaming speech-to-text model built for ultra
            low latency. Earlybird is trained to predict a word before the speaker finishes speaking it. Earlybird is small
            enough to run on a CPU and takes about 6ms to process each 80ms of audio. It can predict words correctly a median
            of 90 ms before the speaker finishes saying them. I wrote more about how it works in{' '}
            <Link href="/writings/earlybird">the Earlybird article</Link>.
          </p>
          <Fig
            file="earlybird"
            only="earlybird"
            ratio="760 / 304"
            title="Earlybird shows a word before I finish saying it"
          />
          <p>
            Earlybird enables ultra low latency STT in a model that runs on-device. If users want to optimize for accuracy
            instead of latency, they can switch out the STT model for alternatives in OpenDive.
          </p>

          <h2 id="screen">Reading the screen quickly</h2>
          <p>
            In order for OpenDive to make decisions about what to do, it needs to understand what is on the user’s screen.
            Often, this is done by taking screenshots and sending it to a computer use model. However, taking screenshots,
            then having a model process it and produce a decision, can be inefficient and slow.
          </p>
          <p>
            OpenDive instead captures the screen as text through the macOS Accessibility API. Every app reports its menu
            items, buttons, text fields, and more through it. Reading the screen takes about 200 ms and it happens at the
            first word spoken, so it’s finished well before the user is done speaking.
          </p>
          <Fig
            file="screen"
            only="screen"
            ratio="760 / 326"
            title="The screen as a list of things that can be pressed"
          />
          <p>
            Working from a text representation of the screen instead of a picture helps in two ways. The list is small enough
            for a small model to read. And once Kinglet picks a candidate, OpenDive can press it directly through
            Accessibility, so there are no screen coordinates to guess.
          </p>

          <h2 id="kinglet">Kinglet: deciding when to act and what to do</h2>
          <p>
            Now, we have two inputs for our computer use model: the words spoken so far and a text-representation of the
            screen. Kinglet, a custom post-trained 2B param computer-use model, takes in those inputs and needs to decide if
            it should act, and if so what action it should take. Specifically, Kinglet can decide:
          </p>
          <ol>
            <li>Pick an action</li>
            <li>Don’t act yet, keep listening</li>
            <li>Hand off to a bigger model (configurable)</li>
          </ol>
          <p>
            In this case Kinglet has to pick one choice out of many options, which makes it a perfect use-case for a decision
            model. A decision model without auto-regressive reasoning also cuts down on latency.
          </p>
          <p>
            Kinglet can act mid-sentence. For example, if you say “Could you export this to PDF for me,” by the time you
            finish saying PDF Kinglet decides to press Export to PDF. This means OpenDive acts while the user is still
            speaking which is crucial for a real time, responsive experience.
          </p>
          <p>
            Although it’s useful to think of Kinglet as a single computer use model, Kinglet is actually composed of two
            sub-models. First is a gate decision model which decides if an action should be taken. Second is an action
            decision model which decides which action should be taken. This split architecture allows for fast, efficient
            computer use because the whole model does not need to be run on every step.
          </p>
          <Fig
            file="kingletarch"
            only="kingletarch"
            ratio="760 / 396"
            title="Inside Kinglet: the gate decision model and the action decision model"
          />

          <h3>The gate decision model</h3>
          <p>
            The gate is a 23M-parameter model, a fine-tuned MiniLM, that runs on the CPU. When the user starts speaking, it
            turns every candidate action into a vector. Then at each new word it only has to encode what I’ve said so far and
            compare it against those vectors, which takes about 3 ms per word.
          </p>
          <p>
            At each word the gate outputs two things: a shortlist of the 16 most likely candidate actions, and a yes or no on
            whether to wake the action model.
          </p>
          <p>
            I fine-tuned the gate to be optimized for this task. The gate decides correctly in 95% of the moments where
            acting is the right thing to do. The tradeoff is that it raises some false positives, but that’s fine because the
            larger action model can still decide to not take an action.
          </p>
          <p>
            By having the gate, we don’t need to wake the more expensive action decision model for each word and we can
            narrow down to a subset of reasonable actions, which is significantly more efficient.
          </p>

          <h3>The action decision model</h3>
          <p>
            Once the gate decides that it is time to act, it passes its shortlist of the 16 most likely candidate actions to
            the action decision model.
          </p>
          <p>
            The action decision model is a 1.9B-parameter model, Liquid’s{' '}
            <a href="https://huggingface.co/LiquidAI/d1-2B">d1-2B</a> with a LoRA adapter, that runs on the GPU. It reads the
            words so far and the gate’s shortlist, and picks one answer in a single pass without generating any tokens. The
            answer is either one of the candidates, “not yet”, or “hand off”.
          </p>
          <p>
            The action model also has the final say on timing. If it answers “not yet”, nothing happens and OpenDive keeps
            listening. This means a false positive from the gate is not a problem.
          </p>
          <Fig
            file="kinglet"
            only="kinglet"
            ratio="760 / 360"
            title="Kinglet deciding word by word, three actions in one sentence"
          />

          <h2 id="acting">Carrying out the action</h2>
          <p>
            Once Kinglet picks a candidate, carrying it out is the easy part. OpenDive is deeply integrated into macOS through
            the Accessibility API so it can take actions directly instead of having to point-and-click for everything.
            Pressing a menu item or a button is a single Accessibility call that takes about 0.1 ms. Opening an app takes
            about half a second.
          </p>
          <p>
            Anything that can’t be undone requires confirmation, regardless of what the models say. That includes sending a
            message, deleting something, emptying the Trash, and running a command in Terminal. Pressing Esc twice stops
            everything.
          </p>

          <h2 id="hand-off">Handing off bigger requests</h2>
          <p>
            Some requests aren’t a single step on the screen, like “plan my week and book dinner on Friday”. Since Kinglet is
            only a 2B param model which runs locally, its performance is limited on open-ended tasks like that.
          </p>
          <Fig
            file="handoff"
            only="handoff"
            ratio="760 / 392"
            title="Handing off a bigger request"
          />
          <p>
            By default, OpenDive is local only. But if configured, Kinglet can hand off ambitious, open-ended tasks to a
            larger reasoning model. Hand-off is compatible with a variety of popular frontier models, including OpenAI and
            Anthropic models. OpenDive then carries out the actions determined by that reasoning model. This is the only time
            screenshots leave the Mac.
          </p>
          <p>
            With hand-off turned on, OpenDive achieves a strong balance of using local models for simple tasks and cloud
            reasoning models for harder tasks. With hand-off turned off, OpenDive is still a capable and responsive voice
            control experience.
          </p>

          <h2 id="next-steps">Next steps</h2>
          <ul>
            <li>
              <strong>Open-ended, multi-step tasks.</strong> I’m training Kinglet to have better performance on more ambitious
              tasks that usually require reasoning. Examples include tasks with a goal like “play the Acquired podcast” which
              require clicking through multiple screens.
            </li>
            <li>
              <strong>Pointing and clicking anywhere.</strong> Today Kinglet can only act on what an app reports to
              Accessibility. I want to pair Kinglet with a VLA model for point-and-click functionality, so OpenDive can act on
              whatever is on the screen.
            </li>
          </ul>

          <h2 id="links">Links</h2>
          <ul>
            <li>Try it out: <a href="https://tryopendive.com">tryopendive.com</a></li>
            <li>GitHub: <a href="https://github.com/sahilmahendrakar/opendive">github.com/sahilmahendrakar/opendive</a></li>
            <li>
              Models:
              <ul>
                <li>Earlybird-29M: <a href="https://huggingface.co/sahilmahendrakar/Earlybird-29M">huggingface.co/sahilmahendrakar/Earlybird-29M</a></li>
                <li>Kinglet-2B: <a href="https://huggingface.co/sahilmahendrakar/Kinglet-2B">huggingface.co/sahilmahendrakar/Kinglet-2B</a></li>
              </ul>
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
