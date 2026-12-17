'use client';

import { useEffect, useRef } from 'react';

type Twttr = { widgets?: { load: (el?: HTMLElement) => void } };

/** X's standard post embed (dark theme), centred in the column. Loads X's widgets script once. */
export function TweetEmbed({ url }: { url: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as { twttr?: Twttr };
    const load = () => w.twttr?.widgets?.load(ref.current ?? undefined);
    if (w.twttr?.widgets) { load(); return; }
    let s = document.getElementById('x-widgets') as HTMLScriptElement | null;
    if (!s) {
      s = document.createElement('script');
      s.id = 'x-widgets';
      s.src = 'https://platform.twitter.com/widgets.js';
      s.async = true;
      s.charset = 'utf-8';
      document.body.appendChild(s);
    }
    s.addEventListener('load', load);
    return () => s?.removeEventListener('load', load);
  }, [url]);

  // twitter.com in the link is what widgets.js expects; x.com links work too.
  const href = url.replace('://x.com/', '://twitter.com/');
  return (
    <figure className="od-fig od-tweet" ref={ref}>
      <blockquote className="twitter-tweet" data-theme="dark" data-dnt="true" data-align="center">
        <a href={href}>The OpenDive demo on X</a>
      </blockquote>
    </figure>
  );
}
