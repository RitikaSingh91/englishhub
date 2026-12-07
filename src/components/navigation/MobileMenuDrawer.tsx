'use client';

import { useEffect, useRef, type RefObject } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { BrandLogo } from '@/components/common/BrandLogo';
import { CloseIcon } from '@/components/common/Icons';
import { PRIMARY_NAV_LINKS } from '@/data/navigation';
import styles from './MobileMenuDrawer.module.css';

interface MobileMenuDrawerProps {
  id: string;
  isOpen: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export function MobileMenuDrawer({
  id,
  isOpen,
  onClose,
  triggerRef,
}: MobileMenuDrawerProps) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  // Lock background scroll and manage focus when opening/closing
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const timer = window.setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 20);

      return () => {
        window.clearTimeout(timer);
        document.body.style.overflow = previousOverflow;
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      if (triggerRef.current?.getClientRects().length) {
        triggerRef.current.focus();
      }
    }
  }, [isOpen, triggerRef]);

  // Close on Escape and trap Tab focus within drawer
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) {
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div className={styles.overlay} role="presentation">
      <div
        className={styles.backdrop}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        id={id}
        ref={drawerRef}
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation menu"
      >
        <div className={styles.drawerHeader}>
          <Link
            href="/"
            className={styles.brand}
            onClick={onClose}
            aria-label="EnglishHub home"
          >
            <BrandLogo compact />
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={22} />
          </button>
        </div>

        <nav className={styles.drawerNav} aria-label="Mobile primary navigation">
          <ul className={styles.list}>
            {PRIMARY_NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`${styles.link} ${isActive ? styles.active : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={onClose}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.drawerFooter}>
          <Link
            href="/workbooks"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={onClose}
          >
            Explore Workbooks
          </Link>
          <Link
            href="/order-recovery"
            className={styles.recoveryLink}
            onClick={onClose}
          >
            Already purchased? Find your order
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}
