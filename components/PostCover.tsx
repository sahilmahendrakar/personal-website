import Image from 'next/image';
import { cn } from '@/lib/utils';

interface PostCoverProps {
  src: string;
  /**
   * Covers sit next to the post title everywhere they're used, so they're
   * decorative by default — an empty alt keeps screen readers from repeating
   * the headline.
   */
  alt?: string;
  /** Sizing/aspect classes for the frame, e.g. `aspect-[16/9] w-full`. */
  className?: string;
  sizes: string;
  priority?: boolean;
  /**
   * Width / height of the picture. When given, the frame takes the picture's
   * own proportions, so nothing is cropped.
   */
  aspect?: number;
}

/**
 * A post's Substack cover image (its social preview), framed consistently
 * across the writings index, the home page preview, and the post itself.
 */
export function PostCover({ src, alt = '', className, sizes, priority, aspect }: PostCoverProps) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border',
        className
      )}
      style={aspect ? { aspectRatio: aspect } : undefined}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        // Animated GIFs are served as-is so they keep moving.
        unoptimized={src.endsWith('.gif')}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
