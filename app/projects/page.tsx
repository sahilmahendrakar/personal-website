import type { Metadata } from 'next';
import Link from 'next/link';
import { PaintedName } from '@/components/home/PaintedName';
import { Thumb } from '@/components/home/Thumb';
import styles from '@/components/home/home.module.css';
import { projects, projectHref } from '@/lib/data/projects';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Things Sahil Mahendrakar has built, from agent tooling to small speech models.',
};

export default function ProjectsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <Link href="/" className={styles.back}>
          &larr; Sahil Mahendrakar
        </Link>
        <PaintedName lines={['Projects']} start="last" className={styles.title} />
        <ul className={cn(styles.list, styles.grid)}>
          {projects.map((project) => (
            <li key={project.id} className={styles.item}>
              <a href={projectHref(project)} target="_blank" rel="noopener noreferrer">
                {project.image && (
                  <Thumb src={project.image} sizes="(max-width: 480px) 100vw, (max-width: 900px) 50vw, 420px" />
                )}
                <b>{project.name}</b>
                <span>{project.tagline}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
