import Link from 'next/link';
import { CartButton } from '@/components/cart/CartButton';
import { BrandLogo } from '@/components/common/BrandLogo';
import { DesktopNavigation } from '@/components/navigation/DesktopNavigation';
import { MobileNavigation } from '@/components/navigation/MobileNavigation';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.brand} aria-label="EnglishHub home">
          <BrandLogo />
        </Link>

        <DesktopNavigation />

        <div className={styles.actions}>
          <CartButton />
          <Link href="/admin/login" className={`btn btn-outline ${styles.adminBtn}`}>
            Admin
          </Link>
          <Link href="/workbooks" className={`btn btn-primary ${styles.ctaBtn}`}>
            Explore Workbooks
          </Link>
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
