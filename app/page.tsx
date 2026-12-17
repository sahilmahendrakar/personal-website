import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { Connections } from '@/components/Connections';
import { PaintedName } from '@/components/home/PaintedName';
import { Thumb } from '@/components/home/Thumb';
import styles from '@/components/home/home.module.css';
import { projects, projectHref } from '@/lib/data/projects';
import { publications } from '@/lib/data/publications';
import { getAllPosts } from '@/lib/native-posts';
import { cn } from '@/lib/utils';

const WRITING_LIMIT = 8;

/** "Earlybird: Predictive…" becomes a short name and a one-line description. */
function publicationLines(title: string, kind: string, year: string) {
  if (kind === 'patent') return { name: title, detail: `U.S. patent, ${year}` };
  const [name, ...rest] = title.split(': ');
  return { name, detail: rest.join(': ') };
}

export default async function Home() {
  const posts = (await getAllPosts()).slice(0, WRITING_LIMIT);

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div />
        <PaintedName lines={['Sahil', 'Mahendrakar']} />
        <div className={styles.base}>
          <p>Building in AI infra, post-training, and alternative learning algorithms</p>
          <div className={styles.icons}>
            <Connections />
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.section}>
          <h2 className={styles.label}>
            <Link href="/writings">Writing &rarr;</Link>
          </h2>
          <ul className={cn(styles.list, styles.rail)}>
            {posts.map((post) => (
              <li key={post.id} className={styles.item}>
                <Link href={`/writings/${post.id}`}>
                  {post.coverImage && <Thumb src={post.coverImage} sizes="216px" />}
                  <b>{post.title}</b>
                  <span>{format(parseISO(post.date), 'MMM yyyy')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.label}>
            <Link href="/projects">Projects &rarr;</Link>
          </h2>
          <ul className={cn(styles.list, styles.rail, styles.narrow)}>
            {projects.map((project) => (
              <li key={project.id} className={styles.item}>
                <a href={projectHref(project)} target="_blank" rel="noopener noreferrer">
                  {project.image && <Thumb src={project.image} sizes="176px" />}
                  <b>{project.name}</b>
                  <span>{project.tagline}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.section}>
          <h2 className={styles.label}>Research</h2>
          <ul className={cn(styles.list, styles.papers)}>
            {publications.map((publication) => {
              const { name, detail } = publicationLines(publication.title, publication.kind, publication.year);
              return (
                <li key={publication.id} className={styles.item}>
                  <a href={publication.url} target="_blank" rel="noopener noreferrer">
                    <b>{name}</b>
                    <span>{detail}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}
