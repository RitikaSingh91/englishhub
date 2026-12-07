'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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

  useEffect(() => {
    const desktopNavigation = window.matchMedia('(min-width: 1160px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsOpen(false);
      }
    };

    desktopNavigation.addEventListener('change', handleViewportChange);
    return () =>
      desktopNavigation.removeEventListener('change', handleViewportChange);
  }, []);

  return (
    <div className={styles.wrapper}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.menuButton}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
        aria-controls={DRAWER_ID}
        onClick={() => setIsOpen((open) => !open)}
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
