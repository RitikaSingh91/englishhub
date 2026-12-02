import type { BlogPost } from '@/types/product';

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'how-to-improve-english-vocabulary',
    title:
      'How to Improve English Vocabulary Without Memorizing Boring Word Lists',
    description:
      'Learn a practical 5-to-10 minute daily routine to remember English words, collocations, and phrases by using them in real sentences.',
    category: 'Vocabulary',
    publishedAt: '2026-11-12',
    readingTime: '5 min read',
    targetKeyword: 'English vocabulary practice',
    coverAccent: 'blue',
    intro:
      'Many learners try to memorize twenty or thirty isolated words a day, only to forget almost all of them a week later. Vocabulary sticks when you learn fewer words in context, notice how they work inside a sentence, and actively use them yourself.',
    sections: [
      {
        heading: 'Why long word lists rarely work',
        paragraphs: [
          'When you memorize a word with only a single translated meaning, your brain has no clue how to use it naturally in conversation. For example, knowing that "confident" means feeling sure about yourself is helpful—but knowing you say "feel confident while speaking" or "speak with confidence" makes the word usable.',
          'Instead of chasing 30 new words every morning, aim for 4 to 5 focused words or expressions each day.',
        ],
      },
      {
        heading: 'A 3-step daily English vocabulary practice routine',
        paragraphs: [
          'Set aside just 5 to 10 minutes per day and move through each word using three quick steps:',
        ],
        bullets: [
          'Check the word type (noun, verb, adjective, idiom, or phrasal verb) so you know where it fits in a sentence.',
          'Read an example sentence aloud twice so your ear and tongue get familiar with the rhythm.',
          'Create one original sentence about your own day, work, or goals using that word.',
        ],
        subsections: [
          {
            heading: 'Example: turning passive words into active speech',
            paragraphs: [
              'Suppose today’s words are "improve" (verb) and "rapport" (noun). Do not just read the definition. Say aloud: "Daily practice will improve my English" and "I want to build rapport with my teammates."',
              'Hearing yourself speak the sentence links meaning, grammar, and pronunciation together.',
            ],
          },
        ],
      },
      {
        heading: 'Review old words before adding new ones',
        paragraphs: [
          'Every 7 to 10 days, pause new lists and revisit the words you practiced earlier in the week. Try connecting five related words around a single topic—such as "my morning routine" or "small talk at an event"—and use two of them in one short paragraph.',
        ],
      },
    ],
    recommendedProductSlug: 'basic-to-intermediate-english-workbook',
    relatedSlugs: [
      'english-grammar-practice-for-beginners',
      'how-to-practice-speaking-english-at-home',
    ],
  },
  {
    slug: 'english-grammar-practice-for-beginners',
    title:
      'English Grammar Practice for Beginners: A Simple Daily Method That Works',
    description:
      'Focus on sentence order, everyday tense choices, and spot-the-mistake comparisons instead of memorizing heavy textbook rules.',
    category: 'Grammar',
    publishedAt: '2026-11-16',
    readingTime: '6 min read',
    targetKeyword: 'English grammar workbook',
    coverAccent: 'peach',
    intro:
      'Grammar often feels intimidating when it is taught as dozens of abstract rules. In everyday speaking and writing, most mistakes happen around a handful of core patterns—like word order, verb agreement, and choosing between past and present tenses.',
    sections: [
      {
        heading: 'Start with clear sentence order (Subject + Verb + Object)',
        paragraphs: [
          'Before worrying about advanced clauses, make sure your basic sentence skeleton feels automatic. English sentences typically follow Subject + Verb + Object.',
          'Compare "I English learn" (incorrect word order) with "I learn English" (Subject: I + Verb: learn + Object: English). Practicing 5 short reordering exercises aloud builds strong instincts quickly.',
        ],
      },
      {
        heading: 'Learn through right-vs-wrong comparisons',
        paragraphs: [
          'Seeing an incorrect sentence next to the natural correction helps you catch habits carried over from direct translation. Try keeping a small error notebook where you write one common mistake and its corrected form side by side:',
        ],
        bullets: [
          'Incorrect: "I have attended the event last week." → Correct: "I attended the event last week." (Use Past Simple for finished actions at a specific past time.)',
          'Incorrect: "She teach English every day." → Correct: "She teaches English every day."',
        ],
      },
      {
        heading: 'Keep grammar sessions short and self-checked',
        paragraphs: [
          'Spend 10 to 15 minutes studying one grammar point, answering 5 focused questions, and immediately checking your answers against an Answer Key. Immediate feedback prevents repeating the same slip for weeks.',
        ],
      },
    ],
    recommendedProductSlug: 'basic-to-intermediate-english-workbook',
    relatedSlugs: [
      'how-to-improve-english-vocabulary',
      'daily-english-writing-practice-guide',
    ],
  },
  {
    slug: 'how-to-practice-speaking-english-at-home',
    title:
      'How to Practice Speaking English at Home (Even Without a Partner)',
    description:
      'Practical solo speaking techniques—guided prompts, 60-second voice recordings, and self-checklists—to build confidence at home.',
    category: 'Speaking',
    publishedAt: '2026-11-20',
    readingTime: '5 min read',
    targetKeyword: 'English speaking practice',
    coverAccent: 'sky',
    intro:
      'One of the biggest reasons learners hesitate to speak English is waiting for the "right partner" or waiting until their grammar feels perfect. You can start building spoken fluency today in a quiet room using only your phone and a timer.',
    sections: [
      {
        heading: 'Use guiding questions so your mind never goes blank',
        paragraphs: [
          'Telling yourself "speak English for one minute" feels stressful if you have no topic. Instead, answer 4 or 5 guiding questions in sequence. For example, to practice introducing yourself:',
        ],
        bullets: [
          'What is your name and where are you from?',
          'What do you currently study or do for work?',
          'Why do you want to improve your English?',
          'What is one goal you are working toward this year?',
        ],
      },
      {
        heading: 'Record 30 to 90 seconds on your phone',
        paragraphs: [
          'Start with 30–60 seconds if you are at a foundational level, or aim for 90 seconds when practicing workplace and networking topics. Useful sentence starters like "My name is…", "I got into this field because…", or "Let’s stay in touch" remove hesitation at the start of a thought.',
          'Play the recording back once. Do not judge your accent harshly—check only four things: Did I speak aloud? Did I use complete sentences? Did I include one new word? Did I finish my thought?',
        ],
      },
      {
        heading: 'Focus on practice, not perfection',
        paragraphs: [
          'Confidence grows through speaking imperfectly and noticing small improvements over weeks. Even 5 minutes of speaking aloud every day builds far more comfort than hours of silent reading.',
        ],
      },
    ],
    recommendedProductSlug: 'intermediate-to-advanced-english-workbook',
    relatedSlugs: [
      'how-to-improve-english-vocabulary',
      'daily-english-writing-practice-guide',
    ],
  },
  {
    slug: 'daily-english-writing-practice-guide',
    title:
      'Daily English Writing Practice: 10-Minute Exercises for Clear Expression',
    description:
      'Turn daily vocabulary and grammar into clear written sentences, emails, and short reflections with a 4-point self-check list.',
    category: 'Writing',
    publishedAt: '2026-11-24',
    readingTime: '5 min read',
    targetKeyword: 'English writing exercises',
    coverAccent: 'blue',
    intro:
      'Writing slows your thoughts down just enough for you to choose better words and notice grammar patterns. You do not need to write long essays—3 to 6 purposeful sentences a day in a notebook or notes app can sharpen both your writing and your speaking.',
    sections: [
      {
        heading: 'Write small, realistic messages',
        paragraphs: [
          'Match your writing exercise to real life. Beginners can write 3 clear sentences introducing themselves or describing their day. Intermediate learners can draft a short networking follow-up message such as: "It was great to meet you at the workshop. I really enjoyed our conversation about career growth, and I would love to stay in touch."',
        ],
      },
      {
        heading: 'Use a 4-point self-check after every task',
        paragraphs: [
          'Before closing your notebook, spend one minute checking your response against four simple criteria:',
        ],
        bullets: [
          'Clear purpose: Does the reader immediately understand my main point?',
          'Accurate grammar: Did I check verb tenses and basic sentence order?',
          'Strong vocabulary: Did I include at least one new word or phrase from today?',
          'Cohesive ideas: Do my sentences connect smoothly in a logical order?',
        ],
      },
      {
        heading: 'Have a busy-day backup plan',
        paragraphs: [
          'Consistency matters more than length. On busy days, keep a 20-minute minimum routine: 5 minutes vocabulary, 7 minutes grammar, 3 minutes speaking, and 5 minutes writing or daily check-in. If you miss a day, simply pick up where you left off tomorrow.',
        ],
      },
    ],
    recommendedProductSlug: 'complete-english-workbook-bundle',
    relatedSlugs: [
      'english-grammar-practice-for-beginners',
      'how-to-practice-speaking-english-at-home',
    ],
  },
];

export function getAllBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
