import type { BlogPost } from '@/types/product';
import { BlogCard } from './BlogCard';
import styles from './BlogGrid.module.css';

export function BlogGrid({ posts }: { posts: BlogPost[] }) {
  return (
    <div className={styles.grid}>
      {posts.map((post) => (
        <BlogCard key={post.slug} post={post} />
      ))}
    </div>
  );
}
