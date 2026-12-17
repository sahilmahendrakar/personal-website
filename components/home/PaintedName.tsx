'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import styles from './home.module.css';

/**
 * Paintings shown through the letters; x/y is the focal point.
 * `fit` zooms out as far as the letters allow, showing the painting's full width.
 */
const ART: { file: string; x: number; y: number; fit?: boolean }[] = [
  { file: 'lilies', x: 50, y: 55 }, // Monet, Water Lilies, 1906
  { file: 'parasol', x: 50, y: 26 }, // Monet, Woman with a Parasol, 1875
  { file: 'almond', x: 50, y: 50 }, // Van Gogh, Almond Blossom, 1890
  { file: 'sunrise', x: 62, y: 38 }, // Monet, Impression, Sunrise, 1872
  { file: 'redstudio', x: 50, y: 50, fit: true }, // Matisse, The Red Studio, 1911
  { file: 'hat', x: 50, y: 35, fit: true }, // Matisse, Woman with a Hat, 1905
  { file: 'surf', x: 50, y: 45, fit: true }, // Jan Toorop, fisherman in the surf
  { file: 'mountains', x: 50, y: 45, fit: true }, // mountain landscape, artist unknown
];
const STORAGE_KEY = 'painted-name';

interface PaintedNameProps {
  /** One entry per line. */
  lines: string[];
  /**
   * `random` picks a painting per visit, never the same twice in a row.
   * `last` keeps whichever painting the visitor saw most recently.
   */
  start?: 'random' | 'last';
  className?: string;
}

/**
 * Heavy letters cut out of the page with a still painting behind them.
 * Clicking the name swaps in the next painting.
 */
export function PaintedName({ lines, start = 'random', className }: PaintedNameProps) {
  const [shown, setShown] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  const index = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hang = useCallback((i: number) => {
    index.current = i;
    const image = new window.Image();
    image.onload = () => {
      setShown(i);
      setVisible(true);
    };
    image.src = `/images/art/${ART[i].file}.jpg`;
    try {
      localStorage.setItem(STORAGE_KEY, String(i));
    } catch {
      // Storage can be unavailable (private mode); the choice just isn't remembered.
    }
  }, []);

  useEffect(() => {
    let last = -1;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) last = Number(stored) % ART.length;
    } catch {
      // See above.
    }
    let i = Math.floor(Math.random() * ART.length);
    if (start === 'last' && last >= 0) i = last;
    else if (i === last) i = (i + 1) % ART.length;
    hang(i);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [hang, start]);

  const next = () => {
    setVisible(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => hang((index.current + 1) % ART.length), 450);
  };

  const art = shown === null ? null : ART[shown];

  return (
    <h1
      role="button"
      tabIndex={0}
      aria-label={lines.join(' ')}
      onClick={next}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          next();
        }
      }}
      className={cn(styles.name, visible ? styles.on : shown !== null && styles.out, className)}
      style={
        art
          ? ({
              '--art': `url(/images/art/${art.file}.jpg)`,
              '--px': `${art.x}%`,
              '--py': `${art.y}%`,
              ...(art.fit && { '--size': 'cover' }),
            } as React.CSSProperties)
          : undefined
      }
    >
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
    </h1>
  );
}
