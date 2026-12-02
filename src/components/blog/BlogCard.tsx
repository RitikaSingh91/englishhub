import Link from 'next/link';
import { ArrowRightIcon } from '@/components/common/Icons';
import type { BlogPost } from '@/types/product';
import styles from './BlogCard.module.css';

function formatBlogDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) {
    return isoDate;
  }
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const [year, month, day] = parts;
  return `${day} ${months[(month - 1) % 12]} ${year}`;
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <article className={styles.card}>
      <div
        className={`${styles.banner} ${
          post.coverAccent === 'peach'
            ? styles.bannerPeach
            : post.coverAccent === 'sky'
              ? styles.bannerSky
              : styles.bannerBlue
        }`}
      >
        <span className={styles.category}>{post.category}</span>
        <span className={styles.readingTime}>{post.readingTime}</span>
      </div>

      <div className={styles.body}>
        <time dateTime={post.publishedAt} className={styles.date}>
          {formatBlogDate(post.publishedAt)}
        </time>

        <h3 className={styles.title}>
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </h3>

        <p className={styles.description}>{post.description}</p>

        <Link href={`/blog/${post.slug}`} className={styles.readMore}>
          <span>Read More</span>
          <ArrowRightIcon size={16} />
        </Link>
      </div>
    </article>
  );
}
