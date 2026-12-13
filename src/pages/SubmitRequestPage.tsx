import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  EyeOff,
  FileText,
  Loader2,
  Mic,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  UserRound,
} from 'lucide-react';
import type {
  ConcernKey,
  NavId,
  QuestionnaireAnswer,
  RequestAttachment,
  SupportRequest,
  UrgencyLevel,
} from '../types/navigation';
import { analyzeRequestTriage } from '../services/groqAi';
import {
  answersNeedEscalation,
  CATEGORY_LABELS,
  CONCERN_OPTIONS,
  detectPriorityForConcerns,
  getFollowUpsForConcerns,
  IMPACT_OPTIONS,
  SAFETY_CHECK_ANSWERS,
  SAFETY_QUESTION,
} from '../utils/triageRules';
import {
  buildCoordinatedPlan,
  isPseudonymTaken,
  validatePseudonym,
} from '../utils/referralRouting';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input, Textarea } from '../components/common/FormControls';
import { AttachmentPermissionPicker } from '../components/request/AttachmentPermissionPicker';

interface SubmitRequestPageProps {
  existingRequests: SupportRequest[];
  studentName?: string;
  studentId?: string;
  anonymousMode: boolean;
  onToggleAnonymousMode: (enabled: boolean) => void;
  onSubmitRequest: (req: SupportRequest) => void;
  onNavigate: (id: NavId) => void;
  onNotify?: (msg: string) => void;
}

type WizardPhase =
  | 'safety'
  | 'emergency'
  | 'concerns'
  | 'followup'
  | 'impact'
  | 'review'
  | 'consent'
  | 'done';

const STEPS = [
  'Safety check',
  'Concerns',
  'Follow-up',
  'Impact',
  'Review',
  'Submit',
] as const;

const EMERGENCY_TEXT =
  'Student reported an immediate safety concern during the safety check and asked for urgent human support.';

export const SubmitRequestPage: React.FC<SubmitRequestPageProps> = ({
  existingRequests,
  studentName = 'Pranay Burgalkar',
  studentId = 'CS22B1042',
  anonymousMode,
  onToggleAnonymousMode,
  onSubmitRequest,
  onNavigate,
  onNotify,
}) => {
  const [phase, setPhase] = useState<WizardPhase>('safety');
  const [selectedConcerns, setSelectedConcerns] = useState<ConcernKey[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skipped, setSkipped] = useState<string[]>([]);
  const [overallImpact, setOverallImpact] = useState<string>('');

  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [recording, setRecording] = useState(false);
  const [voiceRecorded, setVoiceRecorded] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [humanRequested, setHumanRequested] = useState(false);

  const [attachments, setAttachments] = useState<RequestAttachment[]>([]);
  const [pseudonym, setPseudonym] = useState('');
  const [privacyAck, setPrivacyAck] = useState('');
  const [departmentSummaryConsent, setDepartmentSummaryConsent] = useState<
    Record<string, boolean>
  >({});
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [error, setError] = useState('');
  const [submittedSummary, setSubmittedSummary] = useState<{
    id: string;
    departments: string[];
    concernLabels: string[];
    answeredCount: number;
    anonymousLabel?: string;
  } | null>(null);

  const [aiPreview, setAiPreview] = useState<{
    category: string;
    department: string;
    urgency: UrgencyLevel;
    confidence: number;
    rationale: string;
  }>({
    category: 'General Student Support',
    department: 'Student Support Desk',
    urgency: 'Medium',
    confidence: 92,
    rationale: 'Answer the guided questions for deterministic multi-department triage.',
  });
  const [analyzing, setAnalyzing] = useState(false);

  const questions = useMemo(
    () => getFollowUpsForConcerns(selectedConcerns),
    [selectedConcerns]
  );

  const currentQuestion = questions[questionIndex] || null;
  const escalated =
    phase === 'emergency' || answersNeedEscalation(questions, answers);

  const selectedConcernLabels = useMemo(
    () =>
      selectedConcerns.map(
        (key) => CONCERN_OPTIONS.find((item) => item.key === key)?.label ?? key
      ),
    [selectedConcerns]
  );

  const answeredEntries: QuestionnaireAnswer[] = useMemo(
    () =>
      questions
        .filter((q) => Boolean(answers[q.id]))
        .map((q) => ({
          id: q.id,
          categoryKey: q.categoryKey,
          question: q.question,
          answer: answers[q.id],
        })),
    [questions, answers]
  );

  const suggestedDepartments = useMemo(() => {
    if (selectedConcerns.length === 0) return [aiPreview.department];
    const depts = new Set<string>();
    selectedConcerns.forEach((key) => {
      const match = CONCERN_OPTIONS.find((opt) => opt.key === key);
      if (match) depts.add(match.defaultDepartment);
    });
    return Array.from(depts);
  }, [selectedConcerns, aiPreview.department]);

  const liveUrgency = useMemo(() => {
    const base = detectPriorityForConcerns({
      concernKeys: selectedConcerns,
      description,
      overallImpact,
      escalated,
    });
    if (humanRequested && base === 'Medium') return 'High';
    return base;
  }, [selectedConcerns, description, overallImpact, escalated, humanRequested]);

  const stepIndex =
    phase === 'safety' || phase === 'emergency'
      ? 0
      : phase === 'concerns'
        ? 1
        : phase === 'followup'
          ? 2
          : phase === 'impact'
            ? 3
            : phase === 'done'
              ? 5
              : 4;

  const progressPercent = useMemo(() => {
    if (phase === 'done') return 100;
    const subProgress =
      phase === 'followup' && questions.length > 0
        ? (questionIndex + 1) / (questions.length + 1)
        : 0;
    const raw = ((stepIndex + subProgress) / (STEPS.length - 1)) * 100;
    return Math.min(100, Math.max(8, Math.round(raw)));
  }, [phase, stepIndex, questionIndex, questions.length]);

  useEffect(() => {
    const combinedLength = title.trim().length + description.trim().length;
    if (combinedLength < 20) return;

    const timer = setTimeout(async () => {
      setAnalyzing(true);
      try {
        const result = await analyzeRequestTriage(title, description);
        setAiPreview(result);
      } catch {
        // Keep current preview silently
      } finally {
        setAnalyzing(false);
      }
    }, 750);

    return () => clearTimeout(timer);
  }, [title, description]);

  const toggleConcern = (key: ConcernKey) => {
    setError('');
    setSelectedConcerns((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((item) => item !== key) : [...prev, key];
      if (exists) {
        setAnswers((curr) => {
          const cleaned = { ...curr };
          Object.keys(cleaned).forEach((qId) => {
            if (qId.startsWith(`${key}-`)) delete cleaned[qId];
          });
          return cleaned;
        });
      }
      return next;
    });
  };

  const continueFromConcerns = () => {
    if (selectedConcerns.length === 0) {
      setError('Please select at least one area that applies to you.');
      return;
    }
    setError('');
    const nextQuestions = getFollowUpsForConcerns(selectedConcerns);
    if (nextQuestions.length > 0) {
      setQuestionIndex(0);
      setPhase('followup');
    } else {
      setPhase('impact');
    }
  };

  const selectAnswer = (questionId: string, option: string) => {
    setSkipped((prev) => prev.filter((id) => id !== questionId));
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    setError('');
  };

  const nextQuestion = () => {
    if (currentQuestion?.essential && !answers[currentQuestion.id]) {
      setError('Please answer this required safety question to continue.');
      return;
    }
    setError('');
    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((idx) => idx + 1);
    } else {
      setPhase('impact');
    }
  };

  const prevQuestion = () => {
    setError('');
    if (questionIndex > 0) {
      setQuestionIndex((idx) => idx - 1);
    } else {
      setPhase('concerns');
    }
  };

  const skipCurrentQuestion = () => {
    if (!currentQuestion || currentQuestion.essential) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
    setSkipped((prev) =>
      prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
    );
    nextQuestion();
  };

  const continueFromImpact = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!overallImpact) {
      setError('Please choose how frequently these issues affect your everyday life.');
      return;
    }
    setError('');
    setPhase('review');
  };

  const goToConsent = () => {
    if (anonymousMode) {
      const formatErr = validatePseudonym(pseudonym);
      if (formatErr) {
        setError(formatErr);
        return;
      }
      if (isPseudonymTaken(pseudonym, existingRequests, studentId)) {
        setError('This pseudonym is already in use. Please choose another one (e.g., bluebird27).');
        return;
      }
      if (attachments.length > 0 && !privacyAck) {
        setError(
          'Please confirm how you want to handle your uploaded document(s) under Anonymous Support Mode.'
        );
        return;
      }
    }
    setError('');
    setConsentConfirmed(false);
    setPhase('consent');
  };

  const handleToggleRecording = () => {
    if (recording) {
      setRecording(false);
      setVoiceRecorded(true);
      if (!description) {
        setDescription(
          'Voice transcript: My scholarship disbursement is delayed and I also need campus health support.'
        );
      }
      if (!title) {
        setTitle('Delayed Scholarship & Health Support');
      }
    } else {
      setRecording(true);
    }
  };

  const submitEmergency = () => {
    const newId = `REQ-${Math.floor(7500 + Math.random() * 450)}`;
    const plan = buildCoordinatedPlan({
      parentRequestId: newId,
      concernKeys: ['mental'],
      answers: [],
      overallImpact: 'Almost every day',
      description: description.trim() || EMERGENCY_TEXT,
      escalated: true,
      overrideDepartment: 'Counselling Services',
      shareFullSummaryWithAll: true,
    });

    const emergencyRequest: SupportRequest = {
      id: newId,
      title: 'Urgent Safety Support Request',
      description: description.trim() || EMERGENCY_TEXT,
      category: 'Mental Well-being',
      department: 'Counselling Services',
      urgency: 'Critical',
      status: 'Submitted',
      submittedAt: 'Just now',
      updatedAt: 'Just now',
      slaRemaining: '1h 00m',
      aiConfidence: 100,
      aiExplanation:
        'Safety check reported an immediate concern. Marked Critical and routed to Counselling Services for urgent human follow-up.',
      studentName,
      studentId,
      selectedConcerns: ['mental'],
      escalated: true,
      referrals: plan.referrals,
      attachments: [],
      timeline: [
        {
          step: 'Submitted (Urgent)',
          time: 'Just now',
          detail: 'Immediate safety check triggered urgent routing to Counselling Services',
          completed: true,
        },
      ],
      messages: [
        {
          sender: 'AI Triage Engine',
          role: 'AI Triage',
          time: 'Just now',
          text: 'Marked Critical for urgent human follow-up by Counselling Services.',
        },
      ],
    };

    onSubmitRequest(emergencyRequest);
    onNotify?.(`Urgent request ${newId} routed to Counselling Services`);
    setSubmittedSummary({
      id: newId,
      departments: ['Counselling Services'],
      concernLabels: ['Mental well-being concerns'],
      answeredCount: 0,
    });
    setPhase('done');
  };

  const handleFinalSubmit = () => {
    if (!consentConfirmed) {
      setError('Please confirm your consent before submitting.');
      return;
    }
    setError('');

    const newId = `REQ-${Math.floor(7500 + Math.random() * 450)}`;
    const plan = buildCoordinatedPlan({
      parentRequestId: newId,
      concernKeys: selectedConcerns,
      answers: answeredEntries,
      overallImpact,
      description,
      escalated,
      departmentSummaryConsent,
      attachments,
    });

    const routedDepartments = plan.referrals.map((r) => r.department);
    const finalUrgency: UrgencyLevel =
      humanRequested && plan.urgency === 'Medium' ? 'High' : plan.urgency;

    const effectiveTitle =
      title.trim() ||
      (selectedConcernLabels.length > 1
        ? `Coordinated Support: ${selectedConcernLabels.join(' & ')}`
        : plan.title);

    const summaryDescription =
      description.trim() ||
      `Selected concerns: ${selectedConcernLabels.join(', ')}. Impact: ${
        overallImpact || 'Not specified'
      }.`;

    const cleanPseudonym = anonymousMode ? pseudonym.trim() : '';

    const newRequest: SupportRequest = {
      id: newId,
      title: effectiveTitle,
      description: summaryDescription,
      category: plan.categoryLabel,
      department: plan.primaryDepartment,
      urgency: finalUrgency,
      status: 'Submitted',
      submittedAt: 'Just now',
      updatedAt: 'Just now',
      slaRemaining: finalUrgency === 'Critical' ? '4h 00m' : '24h 00m',
      aiConfidence: aiPreview.confidence,
      aiExplanation: plan.explanation,
      studentName,
      studentId,
      anonymousMode,
      anonymousUsername: cleanPseudonym || undefined,
      selectedConcerns,
      questionnaireAnswers: answeredEntries,
      overallImpact: overallImpact || undefined,
      escalated,
      referrals: plan.referrals,
      attachments,
      timeline: [
        {
          step: 'Submitted',
          time: 'Just now',
          detail: `Created ${plan.referrals.length} department referral${
            plan.referrals.length === 1 ? '' : 's'
          } (${routedDepartments.join(', ')}) with ${answeredEntries.length} questionnaire response${
            answeredEntries.length === 1 ? '' : 's'
          }`,
          completed: true,
        },
        {
          step: 'Resolved',
          time: 'Pending',
          detail: 'Awaiting department review',
          completed: false,
        },
      ],
      messages: [
        {
          sender: 'AI Triage Engine',
          role: 'AI Triage',
          time: 'Just now',
          text:
            plan.referrals.length > 1
              ? `Coordinated support plan created across ${plan.referrals.length} departments: ${routedDepartments.join(', ')}.`
              : `Recorded concern and routed to ${plan.primaryDepartment}.`,
        },
      ],
    };

    onSubmitRequest(newRequest);
    onNotify?.(
      plan.referrals.length > 1
        ? `Request ${newId} routed to ${plan.referrals.length} departments`
        : `Request ${newId} submitted and routed to ${plan.primaryDepartment}`
    );

    setSubmittedSummary({
      id: newId,
      departments: routedDepartments,
      concernLabels: selectedConcernLabels,
      answeredCount: answeredEntries.length,
      anonymousLabel: cleanPseudonym || undefined,
    });
    setPhase('done');
  };

  const startOver = () => {
    setPhase('safety');
    setSelectedConcerns([]);
    setQuestionIndex(0);
    setAnswers({});
    setSkipped([]);
    setOverallImpact('');
    setTitle('');
    setDescription('');
    setVoiceRecorded(false);
    setHumanRequested(false);
    setAttachments([]);
    setPseudonym('');
    setPrivacyAck('');
    setDepartmentSummaryConsent({});
    setConsentConfirmed(false);
    setError('');
    setSubmittedSummary(null);
  };

  return (
    <PageContainer
      breadcrumbs={[
        { label: 'Dashboard', onClick: () => onNavigate('dashboard') },
        { label: 'Submit a Request' },
      ]}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Wizard Progress Header */}
          {phase !== 'done' && phase !== 'emergency' && (
            <Card variant="compact" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--cc-text-muted)]">
                <span>
                  Step {stepIndex + 1} of {STEPS.length} ·{' '}
                  <strong className="text-[var(--cc-text)]">
                    {STEPS[stepIndex]}
                  </strong>
                </span>
                {phase === 'followup' && questions.length > 0 && (
                  <span className="text-[var(--cc-primary)] font-semibold">
                    Question {questionIndex + 1} of {questions.length}
                  </span>
                )}
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cc-surface-subtle)]"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Questionnaire progress"
              >
                <div
                  className="h-full rounded-full bg-[var(--cc-primary)] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </Card>
          )}

          {humanRequested && phase !== 'done' && phase !== 'emergency' && (
            <div className="flex items-center gap-2 rounded-[var(--cc-radius-md)] border border-[var(--cc-primary)]/25 bg-[var(--cc-accent-bg)]/60 px-4 py-2.5 text-xs text-[var(--cc-text)]">
              <UserRound className="h-4 w-4 shrink-0 text-[var(--cc-primary)]" />
              <span>
                Human support requested. Your request will be prioritized for prompt team follow-up.
              </span>
            </div>
          )}

          {/* STEP 1: SAFETY CHECK */}
          {phase === 'safety' && (
            <Card className="p-6 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cc-accent-bg)] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--cc-primary)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Before we start
              </span>
              <div>
                <h2 className="text-lg font-semibold text-[var(--cc-text)]">
                  {SAFETY_QUESTION}
                </h2>
                <p className="mt-1.5 cc-secondary-text">
                  This one question helps us put urgent situations first. You can ask for a person at any time.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="danger"
                  leftIcon={<AlertTriangle className="h-4 w-4" />}
                  onClick={() => {
                    setError('');
                    setPhase('emergency');
                  }}
                >
                  {SAFETY_CHECK_ANSWERS[0]}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => {
                    setError('');
                    setPhase('concerns');
                  }}
                >
                  {SAFETY_CHECK_ANSWERS[1]}
                </Button>
              </div>
              <p className="flex items-center gap-2 text-xs text-[var(--cc-text-muted)]">
                <Clock3 className="h-3.5 w-3.5 shrink-0" />
                If you are in immediate danger, contact your local emergency number or campus security now.
              </p>
            </Card>
          )}

          {/* EMERGENCY SCREEN */}
          {phase === 'emergency' && (
            <Card className="p-6 space-y-4 border-[#E5B4B4]">
              <div className="flex items-center gap-2.5 text-[#9B2C2C]">
                <AlertTriangle className="h-5 w-5" />
                <h2 className="text-lg font-semibold">Get help now</h2>
              </div>
              <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--cc-text)]">
                <li>Contact your local emergency number or campus security immediately.</li>
                <li>Go to the nearest staffed reception and ask someone to stay with you.</li>
                <li>Tell a friend, warden, or family member where you are.</li>
                <li>Do not wait for a written request to be reviewed.</li>
              </ul>
              <p className="rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-3 text-xs text-[var(--cc-text-muted)]">
                CampusConnect cannot contact emergency services automatically. Clicking below creates a Critical request so Counselling Services sees it immediately.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  type="button"
                  variant="danger"
                  leftIcon={<Send className="h-4 w-4" />}
                  onClick={submitEmergency}
                >
                  Create urgent request
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setPhase('safety')}
                >
                  Back
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 2: CONCERNS (MULTI-SELECT) */}
          {phase === 'concerns' && (
            <Card className="p-6 space-y-5">
              <div>
                <p className="cc-label">Step 2 · Select all that apply</p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--cc-text)]">
                  What has been going on lately?
                </h2>
                <p className="mt-1 cc-secondary-text">
                  You can select more than one option. We will coordinate with the relevant teams so you do not have to repeat yourself.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CONCERN_OPTIONS.map((option) => {
                  const selected = selectedConcerns.includes(option.key);
                  return (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleConcern(option.key)}
                      className={`flex items-start gap-3 rounded-[var(--cc-radius-md)] border p-3.5 text-left transition-all ${
                        selected
                          ? 'border-[var(--cc-primary)] bg-[var(--cc-accent-bg)]/80 shadow-[var(--cc-shadow-xs)]'
                          : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)] hover:border-[var(--cc-primary)]/40 hover:bg-[var(--cc-surface-subtle)]/50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                            : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--cc-text)]">
                          {option.label}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--cc-text-muted)]">
                          {option.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {error && (
                <p className="text-xs font-medium text-[#B83B3B]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between border-t border-[var(--cc-border)] pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setPhase('safety')}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={continueFromConcerns}
                >
                  {selectedConcerns.length > 0
                    ? `Continue (${selectedConcerns.length} selected)`
                    : 'Continue'}
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 3: CONDITIONAL FOLLOW-UP (ONE QUESTION AT A TIME) */}
          {phase === 'followup' && currentQuestion && (
            <Card className="p-6 space-y-5" key={currentQuestion.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[var(--cc-accent-bg)] px-3 py-1 text-xs font-semibold text-[var(--cc-primary)]">
                  {CATEGORY_LABELS[currentQuestion.categoryKey]}
                </span>
                <span className="cc-caption">
                  Question {questionIndex + 1} of {questions.length}
                </span>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-[var(--cc-text)]">
                  {currentQuestion.question}
                  {currentQuestion.essential && (
                    <span className="ml-2 text-xs font-medium text-[var(--cc-primary)]">
                      (Required)
                    </span>
                  )}
                </h2>
                {currentQuestion.categoryKey === 'health' && (
                  <p className="mt-1 cc-secondary-text">
                    You do not need to share detailed diagnoses or medical histories.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5">
                {currentQuestion.options.map((option) => {
                  const chosen = answers[currentQuestion.id] === option;
                  const isEscalate = currentQuestion.escalateOption === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => selectAnswer(currentQuestion.id, option)}
                      className={`flex items-center justify-between rounded-[var(--cc-radius-md)] border px-4 py-3 text-left text-xs font-medium transition-all ${
                        chosen
                          ? isEscalate
                            ? 'border-[#C64545] bg-[#FDF2F2] text-[#9B2C2C]'
                            : 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                          : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] hover:border-[var(--cc-primary)]/40 hover:bg-[var(--cc-surface-subtle)]/60'
                      }`}
                    >
                      <span>{option}</span>
                      {chosen && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {answersNeedEscalation(questions, answers) && (
                <div className="flex items-start gap-2.5 rounded-[var(--cc-radius-md)] border border-[#E5B4B4] bg-[#FDF2F2] p-3 text-xs text-[#8C2D2D]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Based on your response, this request will be marked <strong>Critical</strong> for priority human follow-up.
                  </span>
                </div>
              )}

              {error && (
                <p className="text-xs font-medium text-[#B83B3B]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cc-border)] pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={prevQuestion}
                >
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  {!currentQuestion.essential && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={skipCurrentQuestion}
                    >
                      {skipped.includes(currentQuestion.id) ? 'Skipped' : 'Skip'}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    disabled={
                      Boolean(currentQuestion.essential) &&
                      !answers[currentQuestion.id]
                    }
                    onClick={nextQuestion}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* STEP 4: IMPACT & SITUATION SUMMARY */}
          {phase === 'impact' && (
            <Card className="p-6">
              <form onSubmit={continueFromImpact} className="space-y-5">
                <div>
                  <p className="cc-label">Step 4 · Overall impact</p>
                  <h2 className="mt-1 text-lg font-semibold text-[var(--cc-text)]">
                    How frequently do these issues affect your everyday life?
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {IMPACT_OPTIONS.map((option) => {
                    const selected = overallImpact === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setOverallImpact(option);
                          setError('');
                        }}
                        className={`flex items-center justify-between rounded-[var(--cc-radius-md)] border px-4 py-3 text-left text-xs font-medium transition-all ${
                          selected
                            ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                            : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] hover:border-[var(--cc-primary)]/40'
                        }`}
                      >
                        <span>{option}</span>
                        {selected && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 border-t border-[var(--cc-border)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="cc-label">Explain Your Situation Once (Optional)</p>
                    <div className="flex gap-1 rounded-[var(--cc-radius-sm)] bg-[var(--cc-surface-subtle)] p-0.5">
                      {[
                        { id: 'text', label: 'Text', icon: FileText },
                        { id: 'voice', label: 'Voice', icon: Mic },
                      ].map((m) => {
                        const Icon = m.icon;
                        const active = inputMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setInputMode(m.id as 'text' | 'voice')}
                            className={`flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium ${
                              active
                                ? 'bg-[var(--cc-card-bg)] text-[var(--cc-primary)] shadow-xs'
                                : 'text-[var(--cc-text-muted)]'
                            }`}
                          >
                            <Icon className="h-3 w-3" />
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {inputMode === 'voice' && (
                    <div className="flex items-center justify-between rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] p-3">
                      <span className="text-xs text-[var(--cc-text)]">
                        {recording
                          ? 'Recording voice note...'
                          : voiceRecorded
                            ? 'Voice note transcribed'
                            : 'Record a voice summary'}
                      </span>
                      <Button
                        type="button"
                        variant={recording ? 'danger' : 'outline'}
                        size="sm"
                        leftIcon={
                          recording ? (
                            <Square className="h-3 w-3" />
                          ) : (
                            <Mic className="h-3 w-3" />
                          )
                        }
                        onClick={handleToggleRecording}
                      >
                        {recording ? 'Stop' : 'Record'}
                      </Button>
                    </div>
                  )}

                  <Input
                    id="req-title"
                    label="Subject / Short Title (optional)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Delayed scholarship and medical support"
                  />

                  <Textarea
                    id="req-desc"
                    label="Anything else you want to share (explained once)"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share any additional context once here..."
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-[#B83B3B]" role="alert">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-[var(--cc-border)] pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                    onClick={() => {
                      setError('');
                      if (questions.length > 0) {
                        setQuestionIndex(questions.length - 1);
                        setPhase('followup');
                      } else {
                        setPhase('concerns');
                      }
                    }}
                  >
                    Back
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Review Support Plan
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* STEP 5A: REVIEW, DOCUMENTS & ANONYMOUS MODE */}
          {phase === 'review' && (
            <Card className="p-6 space-y-5">
              <div>
                <p className="cc-label">Step 5 · Review &amp; Permissions</p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--cc-text)]">
                  Your Coordinated Support Plan
                </h2>
                <p className="mt-1 cc-secondary-text">
                  One main request will create {suggestedDepartments.length}{' '}
                  connected department referral
                  {suggestedDepartments.length === 1 ? '' : 's'}. Each department sees only its relevant answers and approved documents.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {suggestedDepartments.map((dept) => (
                  <div
                    key={dept}
                    className="flex items-center gap-2.5 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/60 p-3 text-xs font-semibold text-[var(--cc-text)]"
                  >
                    <Building2 className="h-4 w-4 text-[var(--cc-primary)]" />
                    <span>{dept}</span>
                  </div>
                ))}
              </div>

              {/* Anonymous Support Mode & Pseudonym */}
              <div className="space-y-3 border-t border-[var(--cc-border)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="cc-label">Anonymous Support Mode</p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={anonymousMode}
                    onClick={() => onToggleAnonymousMode(!anonymousMode)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      anonymousMode
                        ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                        : 'border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-text)]'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>{anonymousMode ? 'Enabled' : 'Disabled'}</span>
                  </button>
                </div>

                {anonymousMode && (
                  <div className="rounded-[var(--cc-radius-md)] border border-[var(--cc-primary)]/30 bg-[var(--cc-accent-bg)]/50 p-3.5 space-y-2.5">
                    <p className="text-xs text-[var(--cc-text)]">
                      Your real account stays linked internally for tracking, while departments only see your chosen pseudonym.
                    </p>
                    <Input
                      id="req-pseudonym"
                      label="Choose a Unique Pseudonym"
                      required
                      value={pseudonym}
                      onChange={(e) => {
                        setPseudonym(e.target.value);
                        setError('');
                      }}
                      placeholder="e.g., bluebird27"
                    />
                  </div>
                )}
              </div>

              {/* Document Uploads & Per-Department Permissions */}
              <div className="border-t border-[var(--cc-border)] pt-4">
                <AttachmentPermissionPicker
                  attachments={attachments}
                  onChange={setAttachments}
                  departments={suggestedDepartments}
                  anonymousMode={anonymousMode}
                  privacyAck={privacyAck}
                  onPrivacyAckChange={setPrivacyAck}
                />
              </div>

              {/* Free-text summary consent per department */}
              {description.trim().length > 0 && (
                <div className="rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/60 p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-[var(--cc-text)]">
                    Share written summary with departments? (Default: Private)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestedDepartments.map((dept) => {
                      const allowed = Boolean(departmentSummaryConsent[dept]);
                      return (
                        <button
                          key={dept}
                          type="button"
                          aria-pressed={allowed}
                          onClick={() =>
                            setDepartmentSummaryConsent((prev) => ({
                              ...prev,
                              [dept]: !allowed,
                            }))
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
                            allowed
                              ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                              : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text-muted)]'
                          }`}
                        >
                          <span>{dept}:</span>
                          <span>{allowed ? 'Allow Summary' : 'Keep Private'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs font-medium text-[#B83B3B]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between border-t border-[var(--cc-border)] pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setPhase('impact')}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={goToConsent}
                >
                  Continue to Final Consent
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 5B: EXPLICIT CONSENT & SUBMIT */}
          {phase === 'consent' && (
            <Card className="p-6 space-y-5">
              <div>
                <p className="cc-label">Step 5 · Final Consent</p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--cc-text)]">
                  Confirm what each department will receive
                </h2>
              </div>

              <div className="space-y-2.5">
                {suggestedDepartments.map((dept) => {
                  const sharedDocs = attachments
                    .filter((a) => a.allowedDepartments.includes(dept))
                    .map((a) => a.name);
                  const sharesSummary = Boolean(departmentSummaryConsent[dept]);
                  return (
                    <div
                      key={dept}
                      className="rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/50 p-3.5 text-xs space-y-1"
                    >
                      <p className="font-semibold text-[var(--cc-text)]">{dept}</p>
                      <p className="text-[var(--cc-text-muted)]">
                        Identity:{' '}
                        <strong className="text-[var(--cc-text)]">
                          {anonymousMode ? pseudonym.trim() : studentName}
                        </strong>
                      </p>
                      <p className="text-[var(--cc-text-muted)]">
                        Written summary:{' '}
                        <strong className="text-[var(--cc-text)]">
                          {sharesSummary ? 'Shared' : 'Kept private'}
                        </strong>
                      </p>
                      <p className="text-[var(--cc-text-muted)]">
                        Documents:{' '}
                        <strong className="text-[var(--cc-text)]">
                          {sharedDocs.length > 0 ? sharedDocs.join(', ') : 'None'}
                        </strong>
                      </p>
                    </div>
                  );
                })}
              </div>

              <label className="flex items-start gap-2.5 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-card-bg)] p-3.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentConfirmed}
                  onChange={(e) => {
                    setConsentConfirmed(e.target.checked);
                    setError('');
                  }}
                  className="mt-0.5"
                />
                <span className="text-[var(--cc-text)]">
                  I confirm these department referrals, identity settings, and document sharing permissions.
                </span>
              </label>

              {error && (
                <p className="text-xs font-medium text-[#B83B3B]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between border-t border-[var(--cc-border)] pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                  onClick={() => setPhase('review')}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  leftIcon={<Send className="h-4 w-4" />}
                  onClick={handleFinalSubmit}
                >
                  Submit Support Request
                </Button>
              </div>
            </Card>
          )}

          {/* STEP 6: DONE */}
          {phase === 'done' && submittedSummary && (
            <Card className="p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F2EC] text-[#367A59]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--cc-text)]">
                Request {submittedSummary.id} Submitted
              </h2>
              <p className="cc-body-text text-[var(--cc-text-muted)]">
                Recorded {submittedSummary.answeredCount} follow-up{' '}
                {submittedSummary.answeredCount === 1 ? 'answer' : 'answers'} and routed to{' '}
                <span className="font-medium text-[var(--cc-text)]">
                  {submittedSummary.departments.join(' and ')}
                </span>
                {submittedSummary.anonymousLabel
                  ? ` under pseudonym "${submittedSummary.anonymousLabel}".`
                  : '.'}
              </p>
              {submittedSummary.concernLabels.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1.5">
                  {submittedSummary.concernLabels.map((label) => (
                    <span
                      key={label}
                      className="rounded-full bg-[var(--cc-accent-bg)] px-3 py-1 text-xs font-medium text-[var(--cc-primary)]"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex justify-center gap-3 pt-2">
                <Button
                  variant="primary"
                  onClick={() => onNavigate('my-complaints')}
                >
                  Track in My Complaints
                </Button>
                <Button variant="outline" onClick={startOver}>
                  Submit Another
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Live Smart Triage Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <Card variant="highlighted" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[var(--cc-primary)]">
                <Sparkles className="h-4 w-4" />
                <h3 className="cc-card-title">Live Smart Triage</h3>
              </div>
              {analyzing && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--cc-primary)]" />
              )}
            </div>
            <p className="cc-secondary-text">
              {selectedConcerns.length > 0
                ? `Guided questionnaire active for ${selectedConcernLabels.join(', ')}.`
                : aiPreview.rationale}
            </p>

            <dl className="space-y-2.5 border-t border-[var(--cc-border)] pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--cc-text-muted)]">Concerns</dt>
                <dd className="font-medium text-[var(--cc-text)] text-right">
                  {selectedConcernLabels.length > 0
                    ? selectedConcernLabels.join(', ')
                    : 'Not selected yet'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--cc-text-muted)]">Target Depts</dt>
                <dd className="font-medium text-[var(--cc-primary)] text-right">
                  {selectedConcerns.length > 0
                    ? suggestedDepartments.join(' + ')
                    : aiPreview.department}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--cc-text-muted)]">Priority</dt>
                <dd className="font-semibold text-[var(--cc-text)]">
                  {liveUrgency}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--cc-text-muted)]">Follow-ups</dt>
                <dd className="font-medium text-[var(--cc-text)]">
                  {answeredEntries.length}/{questions.length} answered
                </dd>
              </div>
            </dl>

            {phase !== 'done' && phase !== 'emergency' && (
              <div className="border-t border-[var(--cc-border)] pt-3">
                <button
                  type="button"
                  onClick={() => setHumanRequested((prev) => !prev)}
                  className={`flex w-full items-center justify-center gap-2 rounded-[var(--cc-radius-md)] border px-3 py-2 text-xs font-medium transition-colors ${
                    humanRequested
                      ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                      : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] hover:border-[var(--cc-primary)]/40'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {humanRequested
                    ? 'Human Follow-up Requested'
                    : 'Ask for a Person Anytime'}
                </button>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
};
