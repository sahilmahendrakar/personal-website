'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Twttr = { widgets?: { load: (el?: HTMLElement) => void } };

/** How long to wait for X's embed before showing the fallback instead. */
const GIVE_UP_MS = 8000;

/**
 * X's standard post embed (dark theme), centred in the column. Loads X's widgets script once.
 * If the script is blocked or the post never renders, shows `fallback` (the YouTube video) instead.
 */
export function TweetEmbed({ url, fallback }: { url: string; fallback?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const w = window as unknown as { twttr?: Twttr };
    const rendered = () => !!ref.current?.querySelector('iframe');
    const load = () => w.twttr?.widgets?.load(ref.current ?? undefined);
    const fail = () => { if (!rendered()) setFailed(true); };

    let s = document.getElementById('x-widgets') as HTMLScriptElement | null;
    if (w.twttr?.widgets) load();
    else {
      if (!s) {
        s = document.createElement('script');
        s.id = 'x-widgets';
        s.src = 'https://platform.twitter.com/widgets.js';
        s.async = true;
        s.charset = 'utf-8';
        document.body.appendChild(s);
      }
      s.addEventListener('load', load);
      s.addEventListener('error', fail);
    }
    const timer = window.setTimeout(fail, GIVE_UP_MS);
    return () => {
      window.clearTimeout(timer);
      s?.removeEventListener('load', load);
      s?.removeEventListener('error', fail);
    };
  }, [url]);

  if (failed && fallback) return <>{fallback}</>;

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
