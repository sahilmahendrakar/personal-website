import { Metadata } from 'next';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { PaintedName } from '@/components/home/PaintedName';
import styles from '@/components/home/home.module.css';
import { PostCover } from '@/components/PostCover';
import { imageAspect } from '@/lib/image-aspect';
import { SubstackButton } from '@/components/SubstackLink';
import { getAllPosts } from '@/lib/native-posts';
import { isSubstackConfigured, substackBaseUrl, type PostData } from '@/lib/substack';

export const metadata: Metadata = {
  title: 'Writings',
  description: 'Thoughts on building software, AI, and learning.',
};

// Refresh the post list (mirrored from Substack) via ISR.
export const revalidate = 600;

export default async function BlogPage() {
  const posts = await getAllPosts();
  const [featured, ...rest] = posts;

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
        <div className={styles.column}>
          <PaintedName lines={['Writing']} start="last" className={styles.title} />
        </div>

        <div className={styles.posts}>
          {posts.length === 0 ? (
            <p className="text-muted-foreground">No posts yet. Check back soon!</p>
          ) : (
            <>
              <FeaturedPost post={featured} />

              {rest.length > 0 && (
                <div className="mt-16 flex flex-col">
                  {rest.map((post) => (
                    <PostRow key={post.id} post={post} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function FeaturedPost({ post }: { post: PostData }) {
  return (
    <article className="group">
      <Link href={`/writings/${post.id}`} className="block">
        {post.coverImage && (
          <PostCover
            src={post.coverImage}
            className="aspect-[16/9] w-full mb-7"
            aspect={imageAspect(post.coverImage)}
            sizes="(max-width: 768px) 100vw, 48rem"
            priority
          />
        )}
        <PostMeta post={post} />
        <h2 className="font-serif text-3xl md:text-[2.125rem] font-semibold tracking-tight leading-[1.15] text-balance mt-3">
          {post.title}
        </h2>
        {post.subtitle && (
          <p className="font-serif text-lg md:text-xl text-muted-foreground leading-snug text-pretty mt-3">
            {post.subtitle}
          </p>
        )}
      </Link>
    </article>
  );
}

function PostRow({ post }: { post: PostData }) {
  return (
    <article className="group">
      <Link
        href={`/writings/${post.id}`}
        className="flex items-start gap-5 sm:gap-8 -mx-4 rounded-xl px-4 py-6 transition-colors hover:bg-muted/60"
      >
        <div className="min-w-0 flex-1">
          <PostMeta post={post} />
          <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight leading-snug text-balance mt-2">
            {post.title}
          </h2>
          {post.subtitle && (
            <p className="font-serif text-base sm:text-lg text-muted-foreground leading-snug text-pretty mt-1.5 line-clamp-2">
              {post.subtitle}
            </p>
          )}
        </div>
        {post.coverImage && (
          <PostCover
            src={post.coverImage}
            className="aspect-[16/9] w-28 sm:w-40 mt-1"
            aspect={imageAspect(post.coverImage)}
            sizes="(max-width: 640px) 96px, 144px"
          />
        )}
      </Link>
      <div className="border-b border-border group-last:hidden" />
    </article>
  );
}

function PostMeta({ post }: { post: PostData }) {
  return (
    <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
      <time dateTime={post.date}>{format(parseISO(post.date), 'MMMM d, yyyy')}</time>
      <span aria-hidden="true">·</span>
      <span>{post.readingMinutes} min read</span>
    </div>
  );
}
