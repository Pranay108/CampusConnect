import type { ConcernKey, UrgencyLevel } from '../types/navigation';

export interface ConcernOption {
  key: ConcernKey;
  label: string;
  description: string;
  defaultDepartment: string;
}

export interface FollowUpQuestion {
  id: string;
  categoryKey: ConcernKey;
  categoryLabel: string;
  question: string;
  options: string[];
  escalateOption?: string;
  essential?: boolean;
}

export const SAFETY_QUESTION =
  'Are you or someone else in immediate danger, or do you need emergency help right now?';

export const SAFETY_CHECK_ANSWERS = [
  'Yes, I need help now',
  'No, I need support with something else',
] as const;

export const CATEGORY_LABELS: Record<ConcernKey, string> = {
  financial: 'Financial',
  health: 'Health',
  academic: 'Academic',
  accommodation: 'Accommodation',
  mental: 'Mental Well-being',
  personal: 'Personal',
};

export const CONCERN_OPTIONS: ConcernOption[] = [
  {
    key: 'financial',
    label: 'Financial difficulties',
    description: 'Delayed scholarships, tuition fees, or everyday expenses.',
    defaultDepartment: 'Financial Aid Office',
  },
  {
    key: 'health',
    label: 'Health or medical concerns',
    description: 'Accessing medical care, appointments, or ongoing health needs.',
    defaultDepartment: 'Health Services',
  },
  {
    key: 'academic',
    label: 'Academic pressure or attendance',
    description: 'Coursework stress, attendance minimums, or faculty communication.',
    defaultDepartment: 'Academic Advising',
  },
  {
    key: 'accommodation',
    label: 'Accommodation or hostel concerns',
    description: 'Hostel facilities, mess arrangements, or housing safety.',
    defaultDepartment: 'Housing Office',
  },
  {
    key: 'mental',
    label: 'Mental well-being concerns',
    description: 'Feeling overwhelmed, anxious, isolated, or needing someone to talk to.',
    defaultDepartment: 'Counselling Services',
  },
  {
    key: 'personal',
    label: 'Personal or other concerns',
    description: 'Family matters, personal situations, or anything else on your mind.',
    defaultDepartment: 'Student Affairs',
  },
];

export const FOLLOW_UPS: Record<ConcernKey, Omit<FollowUpQuestion, 'categoryLabel'>[]> = {
  financial: [
    {
      id: 'financial-scholarship',
      categoryKey: 'financial',
      question: 'Is your scholarship delayed or pending?',
      options: ['Yes', 'No', 'Not applicable'],
    },
    {
      id: 'financial-fees',
      categoryKey: 'financial',
      question: 'Are you having difficulty paying your fees?',
      options: ['Yes, I cannot pay right now', 'Not yet, but I am worried', 'No'],
    },
    {
      id: 'financial-expenses',
      categoryKey: 'financial',
      question: 'Are daily expenses becoming difficult to manage?',
      options: ['Yes', 'Sometimes', 'No'],
    },
    {
      id: 'financial-classes',
      categoryKey: 'financial',
      question: 'Is this affecting your ability to attend classes?',
      options: ['Yes, I am missing classes', 'Sometimes', 'No'],
    },
  ],
  health: [
    {
      id: 'health-access',
      categoryKey: 'health',
      question: 'Do you need help accessing medical support?',
      options: ['Yes', 'Not right now'],
    },
    {
      id: 'health-routine',
      categoryKey: 'health',
      question: 'Is an existing health condition affecting your daily routine?',
      options: ['Yes', 'Sometimes', 'No'],
    },
    {
      id: 'health-appointments',
      categoryKey: 'health',
      question: 'Do you need help with medication or appointments?',
      options: ['Yes', 'No'],
    },
    {
      id: 'health-privacy',
      categoryKey: 'health',
      question: 'Would you prefer to discuss this privately?',
      options: ['Yes, privately', 'Standard support is fine'],
    },
  ],
  academic: [
    {
      id: 'academic-attendance',
      categoryKey: 'academic',
      question: 'Is your attendance close to the required minimum?',
      options: ['Yes', 'Not sure', 'No'],
    },
    {
      id: 'academic-coursework',
      categoryKey: 'academic',
      question: 'Are you struggling with coursework?',
      options: ['Yes, one subject', 'Yes, several subjects', 'No'],
    },
    {
      id: 'academic-impact',
      categoryKey: 'academic',
      question: 'Is a health or personal situation affecting your classes?',
      options: ['Yes', 'Somewhat', 'No'],
    },
    {
      id: 'academic-faculty',
      categoryKey: 'academic',
      question: 'Would you like help communicating with faculty?',
      options: ['Yes, please', 'Not right now'],
    },
  ],
  accommodation: [
    {
      id: 'accommodation-facilities',
      categoryKey: 'accommodation',
      question: 'Are you facing difficulties with hostel facilities?',
      options: ['Yes', 'No', 'I live off-campus'],
    },
    {
      id: 'accommodation-mess',
      categoryKey: 'accommodation',
      question: 'Is your food or mess arrangement affecting your wellbeing?',
      options: ['Yes', 'Sometimes', 'No'],
    },
    {
      id: 'accommodation-safe',
      categoryKey: 'accommodation',
      question: 'Do you have a safe place to stay?',
      options: ['Yes', 'No, I do not'],
      escalateOption: 'No, I do not',
      essential: true,
    },
  ],
  mental: [
    {
      id: 'mental-safety',
      categoryKey: 'mental',
      question: 'Do you feel safe right now?',
      options: ['Yes, I feel safe', 'No, I do not feel safe'],
      escalateOption: 'No, I do not feel safe',
      essential: true,
    },
    {
      id: 'mental-contact',
      categoryKey: 'mental',
      question: 'Would you like a member of the support team to reach out to you?',
      options: ['Yes, please contact me', 'I would prefer to contact them'],
    },
  ],
  personal: [
    {
      id: 'personal-kind',
      categoryKey: 'personal',
      question: 'Which best describes your situation?',
      options: [
        'Family or personal matter',
        'Discrimination or harassment',
        'Other personal concern',
      ],
    },
    {
      id: 'personal-contact',
      categoryKey: 'personal',
      question: 'Would you like someone from the support team to contact you?',
      options: ['Yes, please', 'I would prefer to contact them'],
    },
  ],
};

export const IMPACT_OPTIONS = [
  'Rarely',
  'Sometimes',
  'Frequently',
  'Almost every day',
] as const;

const URGENT_TERMS = [
  'suicide',
  'suicidal',
  'kill myself',
  'end my life',
  'self harm',
  'self-harm',
  'hurt myself',
  'overdose',
  'assault',
  'abuse',
  'violence',
  'immediate danger',
  'emergency',
  'unsafe',
  'homeless',
  'nowhere to sleep',
  'panic attack',
];

const HIGH_TERMS = [
  'failing',
  'cannot afford',
  "can't afford",
  'unable to pay',
  'cannot pay',
  "can't pay",
  'evict',
  'arrears',
  'depressed',
  'hopeless',
  'overwhelmed',
  'anxious',
  'anxiety',
  'panic',
  'stress',
  'deadline',
  'final warning',
  'no money',
];

export function getFollowUpsForConcerns(concernKeys: ConcernKey[]): FollowUpQuestion[] {
  const list: FollowUpQuestion[] = [];
  concernKeys.forEach((key) => {
    const items = FOLLOW_UPS[key] || [];
    items.forEach((item) => {
      list.push({
        ...item,
        categoryLabel: CATEGORY_LABELS[key],
      });
    });
  });
  return list;
}

export function answersNeedEscalation(
  questions: FollowUpQuestion[],
  answers: Record<string, string>
): boolean {
  return questions.some((q) => q.escalateOption && answers[q.id] === q.escalateOption);
}

export function detectPriorityForConcerns({
  concernKeys,
  description,
  overallImpact,
  escalated,
}: {
  concernKeys: ConcernKey[];
  description: string;
  overallImpact: string;
  escalated: boolean;
}): UrgencyLevel {
  if (escalated) return 'Critical';
  const normalized = description.toLowerCase();
  if (URGENT_TERMS.some((term) => normalized.includes(term))) {
    return 'Critical';
  }
  if (
    concernKeys.includes('mental') ||
    concernKeys.includes('financial') ||
    concernKeys.includes('health') ||
    overallImpact === 'Almost every day' ||
    overallImpact === 'Frequently' ||
    HIGH_TERMS.some((term) => normalized.includes(term))
  ) {
    return 'High';
  }
  return 'Medium';
}
