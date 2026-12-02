'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { LogoutButton } from '@/components/admin/LogoutButton';

const links = [
  { href: '/admin', label: 'Dashboard', icon: 'dashboard' },
  { href: '/admin/products', label: 'My PDFs', icon: 'pdfs' },
  { href: '/admin/analytics', label: 'Sales Analytics', icon: 'analytics' },
];

function NavigationIcon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    pdfs: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
    analytics: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-6" /></>,
  };

  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function AdminNavbar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="admin-navbar">
      <Link className="admin-brand" href="/admin" aria-label="EnglishHub Admin Overview">
        <Image className="admin-brand-logo" src="/images/logo.jpg" alt="" width={42} height={42} priority />
        <span className="admin-brand-name">EnglishHub <small>ADMIN DASHBOARD</small></span>
      </Link>

      <button
        className="admin-menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav className={`admin-nav${menuOpen ? ' is-open' : ''}`} aria-label="Admin navigation">
        {links.map(({ href, label, icon }) => {
          const active = href === '/admin'
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return <Link key={href} href={href} className={`admin-nav-link${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
            <NavigationIcon name={icon} />{label}
          </Link>;
        })}
      </nav>

      <div className="admin-navbar-tools">
        <span className="admin-brand-label">Ritirora</span>
        <details className="admin-profile-menu">
          <summary className="admin-profile" aria-label={`Open profile menu for ${adminName}`}>
            <span className="admin-profile-avatar">{adminName.trim().slice(0, 1).toUpperCase() || 'R'}</span>
            <span className="admin-profile-name">Ritirora</span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
          </summary>
          <div className="admin-profile-dropdown">
            <Link href="/admin/settings">Profile</Link>
            <LogoutButton />
          </div>
        </details>
      </div>
    </header>
  );
}
