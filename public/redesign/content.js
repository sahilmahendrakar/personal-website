// Shared content for the redesign prototypes. Mirrors lib/data and lib/native-posts.
window.SITE = {
  name: 'Sahil Mahendrakar',
  intro: 'I build small, fast speech models and tools for working alongside AI agents.',
  now: 'Building in stealth',
  before: ['Agentic AI at AWS', 'Co-founder and CTO, IronMill', "Columbia '24"],
  writing: [
    { t: 'Fitting DeepSeek V4.1 Flash on one H200 with Paged Experts', d: 'Dec 2026', s: 'paged-experts' },
    { t: 'The Case for the Own-Your-Intelligence Era', d: 'Dec 2026', s: 'own-your-intelligence' },
    { t: 'Serving custom models efficiently with fast cold starts', d: 'Nov 2026', s: 'cold-starts' },
    { t: 'Earlybird: predictive speech-to-text in 29M parameters', d: 'Nov 2026', s: 'earlybird' },
    { t: 'Paradee 1.3: The smallest multilingual TTS model', d: 'Nov 2026', s: 'paradee-1-3' },
    { t: 'Paradee: Distilling a voice model to one-tenth its size', d: 'Oct 2026', s: 'paradee' },
  ],
  projects: [
    { n: 'Chickadee', d: 'reads any web page aloud, on your machine', u: 'https://www.usechickadee.com', i: 'p-chickadee' },
    { n: 'Jungle', d: 'a workspace for teammates and agents', u: 'https://jungleagents.com', i: 'p-jungle' },
    { n: 'Fluxx', d: 'project management for coding agents', u: 'https://fluxx.sh', i: 'p-fluxx' },
    { n: 'ccbeam', d: 'teleport a Claude Code session between devices', u: 'https://www.npmjs.com/package/ccbeam', i: 'p-ccbeam' },
    { n: 'Context Overflow', d: 'a shared knowledge network for agents', u: 'https://ctxoverflow.dev', i: 'p-ctx' },
    { n: 'Aristotle', d: 'an e-reader for deeper understanding', u: 'https://www.aristotlereader.com', i: 'p-aristotle' },
    { n: 'Waves', d: 'adaptive generated music for focus', u: 'https://listenwaves.com', i: 'p-waves' },
    { n: 'Boomie', d: 'album recommendations for curious listeners', u: 'https://listenboomie.com', i: 'p-boomie' },
  ],
  papers: [
    { n: 'Earlybird', d: 'predictive streaming speech recognition in 29M parameters', y: '2026', u: 'https://arxiv.org/abs/2611.14421' },
    { n: 'Paradee', d: 'distilling Kokoro-82M into an 8M-parameter voice', y: '2026', u: 'https://arxiv.org/abs/2610.06817' },
    { n: 'Zero-knowledge proof system selection', d: 'U.S. patent, 2024', y: '2024', u: 'https://patents.google.com/patent/US12250316B2' },
    { n: 'Filesystem interception and encryption enforcement', d: 'U.S. patent, 2022', y: '2022', u: 'https://patents.google.com/patent/US11295029B1' },
  ],
  links: [
    { n: 'GitHub', h: 'sahilmahendrakar', u: 'https://github.com/sahilmahendrakar' },
    { n: 'X', h: '@sahilmdkr', u: 'https://x.com/sahilmdkr' },
    { n: 'LinkedIn', h: 'sahil-mahendrakar', u: 'https://www.linkedin.com/in/sahil-mahendrakar/' },
    { n: 'Substack', h: 'sahilmahendrakar', u: 'https://sahilmahendrakar.substack.com' },
  ],
  post: (s) => 'https://sahilmahendrakar.com/writings/' + s,
  allWriting: 'https://sahilmahendrakar.com/writings',
};
