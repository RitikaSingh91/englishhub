import Image from 'next/image';
import Link from 'next/link';
import { InstagramIcon, YoutubeIcon } from '@/components/common/Icons';
import { SITE_CONFIG } from '@/data/site';
import styles from './CreatorSection.module.css';

export function CreatorSection() {
  return (
    <section
      className="section section-peach-tint"
      id="about-creator"
      aria-labelledby="creator-heading"
    >
      <div className="container">
        <div className={styles.card}>
          <div className={styles.avatarWrap}>
            {SITE_CONFIG.creatorPhoto ? (
              <Image
                src={SITE_CONFIG.creatorPhoto}
                alt={SITE_CONFIG.creatorName}
                width={150}
                height={150}
                className={styles.avatarImg}
              />
            ) : (
              <div
                className={styles.avatarFallback}
                aria-label={`${SITE_CONFIG.creatorName} monogram`}
              >
                <span>RS</span>
              </div>
            )}
          </div>

          <div className={styles.content}>
            <span className={styles.eyebrow}>Meet the Creator</span>
            <h2 id="creator-heading" className={styles.heading}>
              Created by {SITE_CONFIG.creatorName}
            </h2>
            <blockquote className={styles.quote}>
              “Every confident sentence begins with one small step. Let’s
              practise it together.”
            </blockquote>
            <p className={styles.bio}>
              {SITE_CONFIG.creatorName} builds practical English-learning
              resources for learners across India and around the world who want
              to stop hesitating and start practicing consistently. Each
              workbook turns big language goals into clear 20-to-45 minute
              daily routines covering vocabulary, grammar, speaking, and
              writing.
            </p>

            <div className={styles.channels}>
              <a
                href={SITE_CONFIG.social.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.channelChip}
              >
                <InstagramIcon size={18} />
                <div>
                  <strong>Instagram</strong>
                  <span>{SITE_CONFIG.social.instagram.handle}</span>
                </div>
              </a>
              <a
                href={SITE_CONFIG.social.youtubePersonal.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.channelChip}
              >
                <YoutubeIcon size={18} />
                <div>
                  <strong>Personal Channel</strong>
                  <span>{SITE_CONFIG.social.youtubePersonal.handle}</span>
                </div>
              </a>
            </div>

            <div className={styles.moreLink}>
              <Link href="/about" className="btn btn-outline">
                Read More About Ritika
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
