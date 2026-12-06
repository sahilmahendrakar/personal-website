'use client';

import { useEffect } from 'react';
import { mountEssayFigures } from './essay-figures';
import './essay-figures.css';

// Interactive figures for the own-your-intelligence essay. essay-figures.js and essay-figures.css are the same portable,
// dependency-free files the Cerebellum blog uses; to update the figures, copy the new versions over these two files.
// <EssayFigure /> only renders the markup the module draws into, and <EssayFiguresRuntime /> (once, at the end of the
// post) draws every figure on the page.

export type EssayFigureId = 'share' | 'coinbase' | 'lag' | 'ptb' | 'loop' | 'cost';

export function EssayFigure({ id }: { id: EssayFigureId }) {
  return <figure className="ef-fig" data-ef={id} />;
}

/** Draws every figure on the page once the markup is mounted, and clears them on the way out. */
export function EssayFiguresRuntime() {
  useEffect(() => {
    // This site has no dark mode, so the figures stay light even when the reader's system is dark. The figure
    // styles look for data-theme="light" on the root element.
    const root = document.documentElement;
    const setTheme = !root.hasAttribute('data-theme');
    if (setTheme) root.setAttribute('data-theme', 'light');
    const stop = mountEssayFigures();
    return () => {
      stop();
      if (setTheme) root.removeAttribute('data-theme');
    };
  }, []);
  return null;
}
