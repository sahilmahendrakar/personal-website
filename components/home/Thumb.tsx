import Image from 'next/image';
import { imageAspect } from '@/lib/image-aspect';
import styles from './home.module.css';

/**
 * A 16:9 picture frame for a post cover or project screenshot. A picture much
 * wider or squarer than the frame is shown whole instead of being cropped.
 */
export function Thumb({ src, sizes }: { src: string; sizes: string }) {
  const aspect = imageAspect(src);
  const whole = aspect !== undefined && Math.abs(aspect / (16 / 9) - 1) > 0.2;
  return (
    <span className={whole ? `${styles.frame} ${styles.whole}` : styles.frame}>
      {/* Animated GIFs are served as-is so they keep moving. */}
      <Image src={src} alt="" fill sizes={sizes} unoptimized={src.endsWith('.gif')} />
    </span>
  );
}
