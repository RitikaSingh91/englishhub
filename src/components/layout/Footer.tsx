import Link from 'next/link';
import { BrandLogo } from '@/components/common/BrandLogo';
import {
  InstagramIcon,
  MailIcon,
  YoutubeIcon,
} from '@/components/common/Icons';
import {
  FOOTER_RESOURCE_LINKS,
  FOOTER_WORKBOOK_LINKS,
  LEGAL_LINKS,
  PRIMARY_NAV_LINKS,
} from '@/data/navigation';
import { SITE_CONFIG } from '@/data/site';
import styles from './Footer.module.css';

export function Footer() {
  const year = 2026;

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.brandColumn}>
            <Link
              href="/"
              className={styles.brandLink}
              aria-label="EnglishHub home"
            >
              <BrandLogo />
            </Link>
            <p className={styles.brandDesc}>
              Structured English-learning PDF workbooks on{' '}
              <strong>{SITE_CONFIG.brandName}</strong>, founded by{' '}
              {SITE_CONFIG.creatorName} ({SITE_CONFIG.parentBrand}) to help
              learners build vocabulary, grammar, speaking, and writing skills
              through daily practice.
            </p>
            <div className={styles.contactRow}>
              <MailIcon size={17} />
              <a href={`mailto:${SITE_CONFIG.supportEmail}`}>
                {SITE_CONFIG.supportEmail}
              </a>
            </div>
            <div className={styles.socialRow}>
              <a
                href={SITE_CONFIG.social.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialChip}
              >
                <InstagramIcon size={17} />
                <span>Instagram</span>
              </a>
              <a
                href={SITE_CONFIG.social.youtubePersonal.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialChip}
              >
                <YoutubeIcon size={17} />
                <span>Personal Channel</span>
              </a>
            </div>
          </div>

          <div>
            <h3 className={styles.colTitle}>Navigation</h3>
            <ul className={styles.linkList}>
              {PRIMARY_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={styles.colTitle}>Workbooks</h3>
            <ul className={styles.linkList}>
              {FOOTER_WORKBOOK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={styles.colTitle}>Free Resources</h3>
            <ul className={styles.linkList}>
              {FOOTER_RESOURCE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <p className={styles.copyright}>
            © {year} {SITE_CONFIG.brandName} · {SITE_CONFIG.parentBrand} (Founded
            by {SITE_CONFIG.creatorName}).
          </p>
          <ul className={styles.legalList}>
            {LEGAL_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
