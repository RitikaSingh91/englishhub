import { revalidatePath, revalidateTag } from 'next/cache';

export function revalidateProductPages(...slugs: string[]) {
  revalidateTag('published-products', { expire: 0 });
  revalidatePath('/');
  revalidatePath('/workbooks');
  revalidatePath('/sitemap.xml');
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/workbooks/${slug}`);
  }
}
