import Image from 'next/image';
import styles from './home.module.css';

/** A 16:9 picture frame for a post cover or project screenshot. */
export function Thumb({ src, sizes, priority }: { src: string; sizes: string; priority?: boolean }) {
  return (
    <span className={styles.frame}>
      {/* Animated GIFs are served as-is so they keep moving. */}
      <Image src={src} alt="" fill sizes={sizes} priority={priority} unoptimized={src.endsWith('.gif')} />
    </span>
  );
}
