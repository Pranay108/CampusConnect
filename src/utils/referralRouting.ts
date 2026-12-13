import type {
  ConcernKey,
  DepartmentReferral,
  QuestionnaireAnswer,
  RequestAttachment,
  RequestStatus,
  SupportRequest,
  UrgencyLevel,
} from '../types/navigation';
import {
  CATEGORY_LABELS,
  CONCERN_OPTIONS,
  detectPriorityForConcerns,
} from './triageRules';

const CONCERN_DEPARTMENT_REASON: Record<ConcernKey, string> = {
  financial:
    'Financial Aid Office reviews scholarship delays, tuition fee support, and hardship assistance.',
  health:
    'Health Services coordinates medical support, appointments, and health documentation.',
  academic:
    'Academic Advising supports coursework pressure, attendance concerns, and faculty communication.',
  accommodation:
    'Housing Office handles hostel facilities, mess arrangements, and safe housing.',
  mental:
    'Counselling Services provides confidential mental well-being support from university professionals.',
  personal:
    'Student Affairs coordinates personal matters and cross-team support.',
};

export interface CoordinatedPlanResult {
  title: string;
  categoryLabel: string;
  primaryDepartment: string;
  referrals: DepartmentReferral[];
  urgency: UrgencyLevel;
  explanation: string;
}

/**
 * Deterministic multi-department referral builder.
 * Deduplicates departments, filters questionnaire answers per department,
 * and does NOT automatically expose the full free-text description unless consented.
 */
export function buildCoordinatedPlan({
  parentRequestId,
  concernKeys,
  answers,
  overallImpact,
  description,
  escalated,
  overrideDepartment,
  departmentSummaryConsent = {},
  shareFullSummaryWithAll = false,
  attachments = [],
}: {
  parentRequestId: string;
  concernKeys: ConcernKey[];
  answers: QuestionnaireAnswer[];
  overallImpact: string;
  description: string;
  escalated: boolean;
  overrideDepartment?: string;
  departmentSummaryConsent?: Record<string, boolean>;
  shareFullSummaryWithAll?: boolean;
  attachments?: RequestAttachment[];
}): CoordinatedPlanResult {
  const byDepartment = new Map<
    string,
    {
      department: string;
      concernKeys: ConcernKey[];
      concernLabels: string[];
      reasons: string[];
      answers: QuestionnaireAnswer[];
    }
  >();

  if (overrideDepartment) {
    byDepartment.set(overrideDepartment, {
      department: overrideDepartment,
      concernKeys: [...concernKeys],
      concernLabels: concernKeys.map(
        (key) => CONCERN_OPTIONS.find((opt) => opt.key === key)?.label ?? CATEGORY_LABELS[key]
      ),
      reasons: [`Manually routed to ${overrideDepartment}.`],
      answers: [...answers],
    });
  } else {
    concernKeys.forEach((key) => {
      const option = CONCERN_OPTIONS.find((item) => item.key === key);
      if (!option) return;
      const dept = option.defaultDepartment;
      const relevantAnswers = answers.filter((ans) => ans.categoryKey === key);
      const reason = CONCERN_DEPARTMENT_REASON[key] || option.description;

      const existing = byDepartment.get(dept);
      if (!existing) {
        byDepartment.set(dept, {
          department: dept,
          concernKeys: [key],
          concernLabels: [option.label],
          reasons: [reason],
          answers: [...relevantAnswers],
        });
      } else {
        existing.concernKeys.push(key);
        existing.concernLabels.push(option.label);
        existing.reasons.push(reason);
        existing.answers.push(...relevantAnswers);
      }
    });
  }

  if (byDepartment.size === 0) {
    byDepartment.set('Student Support Centre', {
      department: 'Student Support Centre',
      concernKeys: ['personal'],
      concernLabels: ['General Student Support'],
      reasons: [
        'Student Support Centre will review your situation and connect you with the right team.',
      ],
      answers: [...answers],
    });
  }

  const trimmedDescription = description.trim();
  const referrals: DepartmentReferral[] = Array.from(byDepartment.values()).map(
    (entry, index) => {
      const canSeeSummary =
        shareFullSummaryWithAll || Boolean(departmentSummaryConsent[entry.department]);
      const approvedDocumentIds = attachments
        .filter((att) => att.allowedDepartments.includes(entry.department))
        .map((att) => att.id);
      return {
        id: `REF-${parentRequestId}-${index + 1}`,
        parentRequestId,
        department: entry.department,
        concernKeys: entry.concernKeys,
        reason: entry.reasons.join(' '),
        approvedInfo: {
          concerns: entry.concernLabels,
          answers: entry.answers,
          summaryNote: canSeeSummary ? trimmedDescription : '',
          overallImpact: overallImpact || undefined,
        },
        approvedDocumentIds,
        status: 'Submitted',
        updatedAt: 'Just now',
        studentUpdates: [],
        internalNotes: [],
      };
    }
  );

  const primaryDepartment = referrals[0].department;
  const urgency = detectPriorityForConcerns({
    concernKeys,
    description: trimmedDescription,
    overallImpact,
    escalated,
  });

  const primaryLabel =
    concernKeys.length === 1
      ? CONCERN_OPTIONS.find((opt) => opt.key === concernKeys[0])?.label ??
        'Support Request'
      : 'Coordinated Support';

  const title =
    referrals.length > 1
      ? `Coordinated Support Plan (${referrals.length} departments)`
      : `${primaryLabel} Support Request`;

  const explanation =
    referrals.length > 1
      ? `Your request spans ${referrals.length} departments (${referrals
          .map((r) => r.department)
          .join(', ')}). Each department receives only its relevant concern answers and approved documents.`
      : referrals[0].reason;

  return {
    title,
    categoryLabel: primaryLabel,
    primaryDepartment,
    referrals,
    urgency,
    explanation,
  };
}

/**
 * Returns referrals for a request, synthesizing one for legacy mock requests
 * so all views can handle single-department and multi-department records uniformly.
 */
export function getRequestReferrals(request: SupportRequest): DepartmentReferral[] {
  if (Array.isArray(request.referrals) && request.referrals.length > 0) {
    return request.referrals;
  }
  return [
    {
      id: `REF-${request.id}-1`,
      parentRequestId: request.id,
      department: request.department,
      concernKeys: request.selectedConcerns ?? ['personal'],
      reason: request.aiExplanation || 'Routed to this department for support.',
      approvedInfo: {
        concerns: [request.category],
        answers: request.questionnaireAnswers ?? [],
        summaryNote: request.description,
        overallImpact: request.overallImpact,
      },
      approvedDocumentIds: [],
      status:
        request.status === 'AI Triaged'
          ? 'Submitted'
          : (request.status as DepartmentReferral['status']),
      assignedStaff: request.assignedOfficer,
      updatedAt: request.updatedAt,
      studentUpdates: request.messages
        .filter((m) => m.role === 'Department')
        .map((m, idx) => ({
          id: `MSG-${request.id}-${idx}`,
          sender: m.sender,
          time: m.time,
          text: m.text,
        })),
      internalNotes: [],
    },
  ];
}

export function deriveOverallStatus(referrals: DepartmentReferral[]): RequestStatus {
  if (referrals.length === 0) return 'Submitted';
  const statuses = referrals.map((r) => r.status);
  if (statuses.every((s) => s === 'Resolved')) return 'Resolved';
  if (statuses.some((s) => s === 'Awaiting Student')) return 'Awaiting Student';
  if (statuses.some((s) => s === 'In Progress' || s === 'Resolved')) return 'In Progress';
  if (statuses.some((s) => s === 'Under Review')) return 'Under Review';
  return 'Submitted';
}

export function getDepartmentDisplayIdentity(
  request: SupportRequest
): { name: string; id: string; isAnonymous: boolean } {
  const pseudonym = request.anonymousUsername?.trim();

  if (request.anonymousMode && pseudonym) {
    return { name: pseudonym, id: 'Anonymous', isAnonymous: true };
  }
  if (request.anonymousMode) {
    return { name: 'Anonymous Student', id: '••••••', isAnonymous: true };
  }
  return { name: request.studentName, id: request.studentId, isAnonymous: false };
}

export function getAttachmentName(att: string | RequestAttachment): string {
  return typeof att === 'string' ? att : att.name;
}

export function getApprovedAttachmentsForDepartment(
  request: SupportRequest,
  department: string
): RequestAttachment[] {
  const list = request.attachments ?? [];
  if (!department) return [];
  const referral = request.referrals?.find((ref) => ref.department === department);

  return list
    .map((item, idx): RequestAttachment =>
      typeof item === 'string'
        ? {
            id: `LEGACY-${request.id}-${idx}`,
            name: item,
            type: 'application/pdf',
            size: 0,
            allowedDepartments:
              request.department === department ? [department] : [],
          }
        : item
    )
    .filter((att) => {
      if (att.allowedDepartments.includes(department)) return true;
      if (referral?.approvedDocumentIds.includes(att.id)) return true;
      return false;
    });
}

export function validatePseudonym(username: string): string | null {
  const trimmed = username.trim();
  if (!trimmed) return 'Please choose a pseudonym for Anonymous Support Mode.';
  if (trimmed.length < 3 || trimmed.length > 24) {
    return 'Pseudonym must be between 3 and 24 characters.';
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return 'Use only letters, numbers, underscores, or hyphens.';
  }
  return null;
}

export function isPseudonymTaken(
  username: string,
  requests: SupportRequest[],
  currentStudentId = 'CS22B1042'
): boolean {
  const candidate = username.trim().toLowerCase();
  if (!candidate) return false;
  return requests.some(
    (req) =>
      req.anonymousMode &&
      req.anonymousUsername?.trim().toLowerCase() === candidate &&
      req.studentId !== currentStudentId
  );
}
