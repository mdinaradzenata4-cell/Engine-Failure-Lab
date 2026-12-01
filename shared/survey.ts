// The survey's questions and their allowed answers. Shared by the
// API (validation, counting) and the survey page. Adapted from the five questions
// in the course guide (Technical_Survey_Guide_GE.pdf, section 1).

export const CHOICES = {
  role: ['aviation_maintenance', 'other_maintenance', 'engineering_student', 'other'],
  last_time: ['last_month', 'last_year', 'over_a_year', 'never'],
  frequency: ['weekly', 'monthly', 'few_times_year', 'rarely'],
  most_helpful: ['remaining_life', 'inspection_cycle', 'plain_explanation', 'other'],
} as const;

export type ChoiceQuestion = keyof typeof CHOICES;
export const CHOICE_QUESTIONS = Object.keys(CHOICES) as ChoiceQuestion[];

/** Free-text questions and their maximum length. */
export const TEXTS = { how_now: 1000, tried: 1000, most_helpful_other: 300 } as const;
export type TextQuestion = keyof typeof TEXTS;
