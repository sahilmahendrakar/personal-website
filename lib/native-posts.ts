import { getSortedPostsData, type PostData } from './substack';

/**
 * Posts written for this site, each with its own route under `/writings`.
 * They are listed alongside the posts mirrored from Substack.
 */
export const PARADEE_POST: PostData = {
  id: 'paradee',
  title: 'Paradee: Distilling a voice model to one-tenth its size',
  subtitle: 'What I learned shrinking Kokoro-82M into an 8M-parameter voice model that runs on a CPU.',
  date: '2026-10-05',
  contentHtml: '',
  // TODO: set once the Substack version is published.
  substackUrl: '',
  readingMinutes: 8,
  coverImage: '/writings/paradee/img/cover.png',
};

export const PARADEE_11_POST: PostData = {
  id: 'paradee-1-1',
  title: 'Paradee-8M-v1.1',
  subtitle: 'A new decoder head makes Paradee three times faster and removes most of the buzz.',
  date: '2026-10-19',
  contentHtml: '',
  substackUrl: '',
  readingMinutes: 3,
  coverImage: '/writings/paradee-1-1/img/cover.jpg',
};

export const PARADEE_12_POST: PostData = {
  id: 'paradee-1-2',
  title: 'Paradee 1.2: Expanding to additional voices',
  subtitle: 'Paradee now speaks four voices without growing in size or losing quality.',
  date: '2026-10-28',
  contentHtml: '',
  substackUrl: '',
  readingMinutes: 3,
  coverImage: '/writings/paradee-1-2/img/cover.jpg',
};

export const EARLYBIRD_POST: PostData = {
  id: 'earlybird',
  title: 'Earlybird: predictive speech-to-text in 29M parameters',
  subtitle: 'A tiny streaming speech-to-text model that predicts words before the speaker finishes saying them with a confidence score.',
  date: '2026-11-10',
  contentHtml: '',
  substackUrl: '',
  readingMinutes: 7,
  coverImage: '/writings/earlybird/img/cover.png',
};

export const PARADEE_13_POST: PostData = {
  id: 'paradee-1-3',
  title: 'Paradee 1.3: The smallest multilingual TTS model',
  subtitle:
    'Paradee now speaks Hindi, French and Spanish along with English, without growing in size or losing quality on existing voices.',
  date: '2026-11-09',
  contentHtml: '',
  substackUrl: '',
  readingMinutes: 4,
  coverImage: '/writings/paradee-1-3/img/cover.jpg',
};

export const COLD_STARTS_POST: PostData = {
  id: 'cold-starts',
  title: 'Serving custom models efficiently with fast cold starts',
  subtitle: 'How GPU memory snapshots cut a custom model’s cold start from minutes to seconds, and how that improves the feasibility of serving custom models at low traffic.',
  date: '2026-11-13',
  contentHtml: '',
  substackUrl: '',
  coverImage: '/writings/cold-starts/img/cover.gif',
  readingMinutes: 7,
};

export const OWN_YOUR_INTELLIGENCE_POST: PostData = {
  id: 'own-your-intelligence',
  title: 'The Case for the Own-Your-Intelligence Era',
  subtitle:
    'Are we heading toward a future where frontier labs rent intelligence to everyone, or one where more and more companies own their own models?',
  date: '2026-12-07',
  contentHtml: '',
  substackUrl: '',
  coverImage: '/writings/own-your-intelligence/img/cover.gif',
  readingMinutes: 10,
};

export const PAGED_EXPERTS_POST: PostData = {
  id: 'paged-experts',
  title: 'Fitting DeepSeek V4.1 Flash on one H200 with Paged Experts',
  subtitle:
    'DeepSeek V4.1 Flash is a 475 GiB model, and an H200 has 140 GiB of memory. How Paged Experts lets us serve the full model from a single GPU, what it costs in speed, and what we changed to start it faster.',
  date: '2026-12-14',
  contentHtml: '',
  substackUrl: '',
  coverImage: '/writings/paged-experts/img/cover.gif',
  readingMinutes: 11,
};

export const DEMAND_FIRST_POST: PostData = {
  id: 'demand-first-expert-loading',
  title: 'Demand-First Expert Loading: Shortening cold starts for MoE models',
  subtitle:
    'A mixture-of-experts model reads a small share of its experts for each token. By prioritizing loading only the experts needed for the first token, we reduce time-to-first-token by a factor of 3 to 5.5.',
  date: '2026-12-15',
  contentHtml: '',
  substackUrl: '',
  coverImage: '/writings/demand-first-expert-loading/img/cover.gif',
  readingMinutes: 6,
};

export const OPENDIVE_POST: PostData = {
  id: 'opendive',
  title: 'OpenDive: an open-source, local-first alternative to OpenAI’s Skydive',
  subtitle: 'Voice control for your Mac that acts mid-sentence, using small models that run entirely on your laptop.',
  date: '2026-12-17',
  contentHtml: '',
  substackUrl: '',
  coverImage: '/writings/opendive/img/cover.gif',
  readingMinutes: 7,
};

export const KINGLET_POST: PostData = {
  id: 'kinglet',
  title: 'Kinglet: Post-training a 2B model for real-time computer use',
  subtitle: 'How I post-trained Kinglet, the small computer-use model behind OpenDive.',
  date: '2026-12-22',
  contentHtml: '',
  substackUrl: '',
  coverImage: '/writings/kinglet/img/cover.gif',
  readingMinutes: 11,
};

const NATIVE_POSTS: PostData[] = [KINGLET_POST, OPENDIVE_POST, DEMAND_FIRST_POST, PAGED_EXPERTS_POST, OWN_YOUR_INTELLIGENCE_POST, COLD_STARTS_POST, EARLYBIRD_POST, PARADEE_POST, PARADEE_11_POST, PARADEE_12_POST, PARADEE_13_POST];

/** Native and Substack posts together, newest first. */
export async function getAllPosts(): Promise<PostData[]> {
  const titles = new Set(NATIVE_POSTS.map((post) => post.title));
  // A native post replaces its Substack mirror, so it isn't listed twice.
  const mirrored = (await getSortedPostsData()).filter((post) => !titles.has(post.title));
  return [...NATIVE_POSTS, ...mirrored].sort((a, b) => (a.date < b.date ? 1 : -1));
}
