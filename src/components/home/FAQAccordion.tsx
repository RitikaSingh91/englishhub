'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDownIcon } from '@/components/common/Icons';
import type { FAQItem } from '@/types/product';
import styles from './FAQAccordion.module.css';

interface FAQAccordionProps {
  items: FAQItem[];
  defaultOpenId?: string;
}

export function FAQAccordion({ items, defaultOpenId }: FAQAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);

  function toggle(id: string) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <div className={styles.list}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        const buttonId = `faq-btn-${item.id}`;
        const panelId = `faq-panel-${item.id}`;

        return (
          <div
            key={item.id}
            className={`${styles.item} ${isOpen ? styles.open : ''}`}
          >
            <h3 className={styles.questionHeading}>
              <button
                id={buttonId}
                type="button"
                className={styles.trigger}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
              >
                <span>{item.question}</span>
                <ChevronDownIcon
                  size={20}
                  className={`${styles.chevron} ${isOpen ? styles.rotated : ''}`}
                />
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className={styles.panel}
            >
              <p className={styles.answer}>{item.answer}</p>
              {item.linkHref && item.linkLabel ? (
                <p className={styles.linkLine}>
                  <Link href={item.linkHref}>{item.linkLabel}</Link>
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
