import { Metadata } from 'next';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { PaintedName } from '@/components/home/PaintedName';
import { Thumb } from '@/components/home/Thumb';
import styles from '@/components/home/home.module.css';
import { SubstackButton } from '@/components/SubstackLink';
import { getAllPosts } from '@/lib/native-posts';
import { isSubstackConfigured, substackBaseUrl } from '@/lib/substack';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Writings',
  description: 'Thoughts on building software, AI, and learning.',
};

// Refresh the post list (mirrored from Substack) via ISR.
export const revalidate = 600;

export default async function BlogPage() {
  const posts = await getAllPosts();

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.topRow}>
          <Link href="/" className={styles.back}>
            &larr; Sahil Mahendrakar
          </Link>
          {isSubstackConfigured() && (
            <SubstackButton href={substackBaseUrl()} className="py-1.5 text-[0.8125rem]">
              View on Substack
            </SubstackButton>
          )}
        </div>
        <PaintedName lines={['Writing']} start="last" className={styles.title} />
        {posts.length === 0 ? (
          <p className={styles.back}>No posts yet. Check back soon!</p>
        ) : (
          <ul className={cn(styles.list, styles.grid)}>
            {posts.map((post, index) => (
              <li key={post.id} className={styles.item}>
                <Link href={`/writings/${post.id}`}>
                  {post.coverImage && (
                    <Thumb
                      src={post.coverImage}
                      sizes="(max-width: 480px) 100vw, (max-width: 900px) 50vw, 420px"
                      priority={index < 3}
                    />
                  )}
                  <b>{post.title}</b>
                  {post.subtitle && <span className={styles.clamp}>{post.subtitle}</span>}
                  <span className={styles.meta}>
                    <time dateTime={post.date}>{format(parseISO(post.date), 'MMM d, yyyy')}</time>
                    {' · '}
                    {post.readingMinutes} min read
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
