import {
  BookOpenIcon,
  CalendarIcon,
  CheckCircleIcon,
  MicrophoneIcon,
  PencilIcon,
  RefreshIcon,
} from '@/components/common/Icons';
import { SectionHeading } from '@/components/common/SectionHeading';
import { FeatureCard } from './FeatureCard';
import styles from './FeatureGrid.module.css';

const FEATURES = [
  {
    title: 'Vocabulary building',
    description:
      'Learn useful words, idioms, and everyday expressions with word types, clear meanings, and natural example sentences.',
    icon: <BookOpenIcon size={22} />,
    accent: 'blue' as const,
  },
  {
    title: 'Grammar practice',
    description:
      'Study practical sentence patterns, common mistake comparisons, and focused exercises with an Answer Key to check yourself.',
    icon: <CheckCircleIcon size={22} />,
    accent: 'peach' as const,
  },
  {
    title: 'Speaking exercises',
    description:
      'Practice speaking aloud for 30 to 90 seconds using guiding questions, useful sentence starters, and self-recording prompts.',
    icon: <MicrophoneIcon size={22} />,
    accent: 'blue' as const,
  },
  {
    title: 'Guided writing',
    description:
      'Write short sentences and practical messages in a notebook or notes app, supported by a clear 4-point self-check list.',
    icon: <PencilIcon size={22} />,
    accent: 'peach' as const,
  },
  {
    title: 'Daily learning routines',
    description:
      'Follow a structured 30–45 minute daily plan or a 20-minute busy-day routine across 6 ten-day phases without guesswork.',
    icon: <CalendarIcon size={22} />,
    accent: 'blue' as const,
  },
  {
    title: 'Revision and self-assessment',
    description:
      'Reinforce what you learn with daily confidence check-ins, word associations, and dedicated review days.',
    icon: <RefreshIcon size={22} />,
    accent: 'peach' as const,
  },
];

export function FeatureGrid() {
  return (
    <section
      className="section section-surface"
      aria-labelledby="benefits-heading"
    >
      <div className="container">
        <SectionHeading
          headingId="benefits-heading"
          eyebrow="Structured Practice"
          title="Everything You Need to Practice English"
          subtitle="Each workbook combines vocabulary, grammar, speaking, and writing into one realistic daily routine."
        />

        <div className={styles.grid}>
          {FEATURES.map((feature) => (
            <FeatureCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              accent={feature.accent}
            />
          ))}
        </div>

        <p className={styles.honestyNote}>
          Steady practice builds lasting skill. Results depend on your daily
          effort—these workbooks do not promise overnight fluency.
        </p>
      </div>
    </section>
  );
}
