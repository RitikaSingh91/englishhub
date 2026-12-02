'use client';

import { useCallback, useRef, useState } from 'react';
import { MenuIcon } from '@/components/common/Icons';
import { MobileMenuDrawer } from './MobileMenuDrawer';
import styles from './MobileNavigation.module.css';

const DRAWER_ID = 'mobile-nav-drawer';

export function MobileNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <div className={styles.wrapper}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.menuButton}
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls={DRAWER_ID}
        onClick={() => setIsOpen(true)}
      >
        <MenuIcon size={22} />
      </button>

      <MobileMenuDrawer
        id={DRAWER_ID}
        isOpen={isOpen}
        onClose={handleClose}
        triggerRef={triggerRef}
      />
    </div>
  );
}
