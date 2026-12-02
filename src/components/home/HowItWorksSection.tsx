import {
  BookOpenIcon,
  DownloadIcon,
  LockIcon,
} from '@/components/common/Icons';
import { SectionHeading } from '@/components/common/SectionHeading';
import styles from './HowItWorksSection.module.css';

const STEPS = [
  {
    number: '1',
    title: 'Choose your workbook',
    description:
      'Pick the Basic to Intermediate workbook, the Intermediate to Advanced workbook, or get both in the Complete Bundle.',
    icon: <BookOpenIcon size={22} />,
  },
  {
    number: '2',
    title: 'Complete secure payment',
    description:
      'Pay safely in INR via Razorpay using UPI, debit/credit card, or net banking. No shipping fees are ever charged.',
    icon: <LockIcon size={22} />,
  },
  {
    number: '3',
    title: 'Download your PDF',
    description:
      'Once payment is verified on our server, your order confirmation page opens with instant, secure PDF download links.',
    icon: <DownloadIcon size={22} />,
  },
];

export function HowItWorksSection() {
  return (
    <section
      className="section section-blue-tint"
      id="how-it-works"
      aria-labelledby="how-heading"
    >
      <div className="container">
        <SectionHeading
          headingId="how-heading"
          eyebrow="Simple Purchase Journey"
          title="How It Works"
          subtitle="Digital products are delivered electronically right after payment verification—no physical book will be shipped."
        />

        <ol className={styles.stepsGrid}>
          {STEPS.map((step) => (
            <li key={step.number} className={styles.stepCard}>
              <div className={styles.stepTop}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {step.number}
                </span>
                <span className={styles.stepIcon}>{step.icon}</span>
              </div>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepDesc}>{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
