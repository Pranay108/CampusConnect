export type NavId =
  | 'dashboard'
  | 'ai-assistant'
  | 'submit-request'
  | 'my-complaints'
  | 'smart-triage'
  | 'department-portal'
  | 'anonymous-reporting'
  | 'knowledge-hub'
  | 'analytics';

export type RequestStatus =
  | 'Submitted'
  | 'AI Triaged'
  | 'Under Review'
  | 'In Progress'
  | 'Awaiting Student'
  | 'Resolved';

export type ReferralStatus =
  | 'Submitted'
  | 'Under Review'
  | 'In Progress'
  | 'Awaiting Student'
  | 'Resolved';

export type UrgencyLevel =
  | 'Critical'
  | 'High'
  | 'Medium'
  | 'Informational'
  | 'Low';

export type ComplaintFilter =
  | 'All'
  | 'Pending'
  | 'Priority'
  | RequestStatus;

export type ConcernKey =
  | 'financial'
  | 'health'
  | 'academic'
  | 'accommodation'
  | 'mental'
  | 'personal';

export interface QuestionnaireAnswer {
  id: string;
  categoryKey: ConcernKey;
  question: string;
  answer: string;
}

export interface ReferralUpdateItem {
  id: string;
  sender: string;
  time: string;
  text: string;
}

export interface ReferralApprovedInfo {
  concerns: string[];
  answers: QuestionnaireAnswer[];
  summaryNote: string;
  overallImpact?: string;
}

export interface DepartmentReferral {
  id: string;
  parentRequestId: string;
  department: string;
  concernKeys: ConcernKey[];
  reason: string;
  approvedInfo: ReferralApprovedInfo;
  approvedDocumentIds: string[];
  status: ReferralStatus;
  assignedStaff?: string;
  updatedAt: string;
  studentUpdates: ReferralUpdateItem[];
  internalNotes: ReferralUpdateItem[];
}

export interface RequestAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  allowedDepartments: string[];
}

export interface SupportRequest {
  id: string;
  title: string;
  description: string;
  category: string;
  department: string;
  assignedOfficer?: string;
  urgency: UrgencyLevel;
  status: RequestStatus;
  submittedAt: string;
  updatedAt: string;
  slaRemaining: string;
  aiConfidence: number;
  aiExplanation?: string;
  studentName: string;
  studentId: string;
  anonymousMode?: boolean;
  anonymousUsername?: string;
  selectedConcerns?: ConcernKey[];
  questionnaireAnswers?: QuestionnaireAnswer[];
  overallImpact?: string;
  escalated?: boolean;
  referrals?: DepartmentReferral[];
  attachments?: (string | RequestAttachment)[];
  timeline: {
    step: string;
    time: string;
    detail: string;
    completed: boolean;
  }[];
  messages: {
    sender: string;
    role: 'Student' | 'Department' | 'AI Triage';
    time: string;
    text: string;
  }[];
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category:
    | 'Academic Policies'
    | 'Scholarships & Aid'
    | 'Hostel & Campus'
    | 'Examination Rules'
    | 'Wellness & Conduct';
  summary: string;
  updatedAt: string;
  readTime: string;
  content: string[];
}
