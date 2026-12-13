import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  EyeOff,
  Lock,
  Paperclip,
  Send,
  ShieldCheck,
  StickyNote,
} from 'lucide-react';
import type {
  ReferralStatus,
  RequestStatus,
  SupportRequest,
} from '../types/navigation';
import { PriorityBadge, StatusBadge } from '../components/StatusBadges';
import { maskPiiInText } from '../utils/privacyMask';
import {
  getApprovedAttachmentsForDepartment,
  getDepartmentDisplayIdentity,
  getRequestReferrals,
} from '../utils/referralRouting';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Select, Textarea } from '../components/common/FormControls';

interface DepartmentPortalPageProps {
  requests: SupportRequest[];
  defaultDepartment?: string;
  staffName?: string;
  onUpdateStatus: (id: string, status: RequestStatus, note?: string) => void;
  onUpdateReferral?: (
    requestId: string,
    department: string,
    status: ReferralStatus,
    studentUpdate?: string,
    assignedStaff?: string
  ) => void;
  onAddInternalNote?: (
    requestId: string,
    department: string,
    noteText: string,
    author?: string
  ) => void;
  onNotify?: (msg: string) => void;
}

const DEPARTMENTS = [
  'All Departments',
  'Financial Aid Office',
  'Health Services',
  'Academic Advising',
  'Housing Office',
  'Counselling Services',
  'Student Affairs',
  'Academic Affairs & Controller of Exams',
  'Library Services',
  'Office of the Registrar',
];

const STAFF_MEMBERS = [
  'Meera Nair',
  'Dr. Priya Sharma',
  'Dr. R. Subramanian',
  'K. Deshmukh',
  'Registrar Desk',
  'Support Coordinator',
];

export const DepartmentPortalPage: React.FC<DepartmentPortalPageProps> = ({
  requests,
  defaultDepartment,
  staffName,
  onUpdateStatus,
  onUpdateReferral,
  onAddInternalNote,
  onNotify,
}) => {
  const [selectedDept, setSelectedDept] = useState(
    defaultDepartment || 'All Departments'
  );
  const [activeId, setActiveId] = useState(requests[0]?.id ?? '');
  const [responseText, setResponseText] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [staffOverride, setStaffOverride] = useState<Record<string, string>>({});

  const deptRequests = useMemo(() => {
    if (selectedDept === 'All Departments') return requests;
    return requests.filter((r) =>
      getRequestReferrals(r).some((ref) => ref.department === selectedDept)
    );
  }, [requests, selectedDept]);

  const active =
    deptRequests.find((r) => r.id === activeId) ?? deptRequests[0] ?? null;

  const activeReferrals = useMemo(
    () => (active ? getRequestReferrals(active) : []),
    [active]
  );

  const isDeptScoped = selectedDept !== 'All Departments';
  const activeReferral = useMemo(() => {
    if (!active) return null;
    if (isDeptScoped) {
      return (
        activeReferrals.find((ref) => ref.department === selectedDept) ??
        activeReferrals[0] ??
        null
      );
    }
    return activeReferrals[0] ?? null;
  }, [active, activeReferrals, isDeptScoped, selectedDept]);

  const targetDept = activeReferral?.department ?? active?.department ?? '';
  const approvedDocs = useMemo(() => {
    if (!active) return [];
    if (isDeptScoped) {
      return getApprovedAttachmentsForDepartment(active, selectedDept);
    }
    if (activeReferral) {
      return getApprovedAttachmentsForDepartment(active, activeReferral.department);
    }
    return [];
  }, [active, activeReferral, isDeptScoped, selectedDept]);

  const activeStaffKey = active ? `${active.id}:${targetDept}` : '';
  const currentStaff =
    (activeStaffKey && staffOverride[activeStaffKey]) ||
    activeReferral?.assignedStaff ||
    active?.assignedOfficer ||
    staffName ||
    STAFF_MEMBERS[0];

  const handleReferralStatusChange = (status: ReferralStatus) => {
    if (!active) return;
    if (onUpdateReferral && targetDept) {
      onUpdateReferral(
        active.id,
        targetDept,
        status,
        responseText.trim() || undefined,
        currentStaff
      );
      onNotify?.(`${active.id} (${targetDept}) updated to ${status}`);
    } else {
      onUpdateStatus(active.id, status, responseText.trim() || undefined);
      onNotify?.(`${active.id} updated to ${status}`);
    }
    setResponseText('');
  };

  const handleSaveInternalNote = () => {
    if (!active || !targetDept || !internalNote.trim()) return;
    onAddInternalNote?.(active.id, targetDept, internalNote.trim(), currentStaff);
    onNotify?.(`Private internal note saved for ${targetDept}`);
    setInternalNote('');
  };

  return (
    <PageContainer>
      {/* Department Filter Bar */}
      <Card
        variant="compact"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cc-text)]">
          <Building2 className="h-4 w-4 text-[var(--cc-primary)]" />
          <span>Department Queue</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className={`rounded-[var(--cc-radius-md)] px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedDept === dept
                  ? 'bg-[var(--cc-primary)] text-white'
                  : 'bg-[var(--cc-surface-subtle)] text-[var(--cc-text-muted)] hover:text-[var(--cc-text)]'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Assigned Queue */}
        <Card
          variant="default"
          className="lg:col-span-5 p-0 divide-y divide-[var(--cc-border)] overflow-hidden"
        >
          {deptRequests.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[var(--cc-text)]">
                No referrals in {selectedDept}
              </p>
              <p className="mt-1 cc-secondary-text">
                Submitted requests routed to {selectedDept} will appear here.
              </p>
            </div>
          ) : (
            deptRequests.map((req) => {
              const identity = getDepartmentDisplayIdentity(req);
              const reqReferrals = getRequestReferrals(req);
              const deptRef = isDeptScoped
                ? reqReferrals.find((r) => r.department === selectedDept)
                : reqReferrals[0];
              const displayStatus = deptRef?.status ?? req.status;

              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setActiveId(req.id)}
                  className={`w-full p-4 text-left transition-colors ${
                    active?.id === req.id
                      ? 'bg-[var(--cc-accent-bg)]/80'
                      : 'hover:bg-[var(--cc-surface-subtle)]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-[var(--cc-text-muted)]">
                      {req.id} · {identity.id}
                    </span>
                    <PriorityBadge urgency={req.urgency} />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--cc-text)] line-clamp-1">
                    {req.title}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-[var(--cc-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      {identity.isAnonymous && (
                        <EyeOff className="h-3 w-3 text-[var(--cc-primary)]" />
                      )}
                      {identity.name}
                    </span>
                    <StatusBadge status={displayStatus} />
                  </div>
                </button>
              );
            })
          )}
        </Card>

        {/* Resolution Workspace */}
        {active && activeReferral && (
          <Card variant="default" className="lg:col-span-7 p-6 space-y-5">
            {(() => {
              const identity = getDepartmentDisplayIdentity(active);
              const isAnon = identity.isAnonymous;
              const approvedAnswers = activeReferral.approvedInfo.answers;
              const approvedSummary = activeReferral.approvedInfo.summaryNote;

              return (
                <>
                  {isDeptScoped && (
                    <div className="flex items-start gap-2.5 rounded-[var(--cc-radius-md)] border border-[var(--cc-primary)]/25 bg-[var(--cc-accent-bg)]/55 px-3.5 py-2.5 text-xs text-[var(--cc-text)]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cc-primary)]" />
                      <span>
                        Viewing referral <strong>{activeReferral.id}</strong> as{' '}
                        <strong>{selectedDept}</strong>. Only concerns, answers, and
                        documents approved for this department are shown.
                      </span>
                    </div>
                  )}

                  <div className="border-b border-[var(--cc-border)] pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--cc-primary)]">
                        {active.id} · {targetDept}
                      </span>
                      <StatusBadge status={activeReferral.status} />
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-[var(--cc-text)]">
                      {active.title}
                    </h2>
                    <p className="mt-1 cc-secondary-text flex items-center gap-1.5">
                      {isAnon && <EyeOff className="h-3.5 w-3.5 text-[var(--cc-primary)]" />}
                      <span>
                        Student: <strong>{identity.name}</strong> ({identity.id})
                      </span>
                    </p>

                    {activeReferral.approvedInfo.concerns.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {activeReferral.approvedInfo.concerns.map((concern) => (
                          <span
                            key={concern}
                            className="rounded-full bg-[var(--cc-accent-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cc-primary)]"
                          >
                            {concern}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Department-approved summary or privacy notice */}
                    {approvedSummary ? (
                      <p className="mt-3 cc-body-text">
                        {maskPiiInText(approvedSummary, isAnon)}
                      </p>
                    ) : (
                      <p className="mt-3 flex items-center gap-1.5 rounded-[var(--cc-radius-sm)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-2 text-xs text-[var(--cc-text-muted)]">
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                        Full written description kept private by student consent.
                        Department-relevant questionnaire answers are shown below.
                      </p>
                    )}

                    {/* Department-specific questionnaire answers */}
                    {approvedAnswers.length > 0 && (
                      <div className="mt-4 space-y-2 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/60 p-3.5">
                        <p className="cc-label">
                          Relevant Questionnaire Responses ({targetDept})
                        </p>
                        <dl className="space-y-2 text-xs">
                          {approvedAnswers.map((ans) => (
                            <div
                              key={ans.id}
                              className="flex flex-col gap-0.5 border-b border-[var(--cc-border)]/60 pb-1.5 last:border-b-0 last:pb-0"
                            >
                              <dt className="text-[var(--cc-text-muted)]">
                                {ans.question}
                              </dt>
                              <dd className="font-semibold text-[var(--cc-text)]">
                                {ans.answer}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}

                    {/* Department-approved documents ONLY */}
                    <div className="mt-4 space-y-2">
                      <p className="cc-label">
                        Approved Documents for {targetDept}
                      </p>
                      {approvedDocs.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {approvedDocs.map((doc) => (
                            <span
                              key={doc.id}
                              className="inline-flex items-center gap-1.5 rounded-[var(--cc-radius-sm)] border border-[var(--cc-border)] bg-[var(--cc-card-bg)] px-2.5 py-1 text-xs font-medium text-[var(--cc-text)]"
                            >
                              <Paperclip className="h-3 w-3 text-[var(--cc-primary)]" />
                              {doc.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--cc-text-muted)]">
                          No documents shared with {targetDept}.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Staff assignment & Private internal note */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Select
                      id="staff-assignee"
                      label="Assigned Staff Officer"
                      value={currentStaff}
                      onChange={(e) => {
                        setStaffOverride((prev) => ({
                          ...prev,
                          [activeStaffKey]: e.target.value,
                        }));
                        onNotify?.(
                          `Assigned ${active.id} (${targetDept}) to ${e.target.value}`
                        );
                      }}
                    >
                      {STAFF_MEMBERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="internal-note"
                        className="flex items-center gap-1.5 text-xs font-medium text-[var(--cc-text)]"
                      >
                        <StickyNote className="h-3.5 w-3.5 text-[var(--cc-text-muted)]" />
                        Internal Staff Note (Private)
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="internal-note"
                          type="text"
                          value={internalNote}
                          onChange={(e) => setInternalNote(e.target.value)}
                          placeholder="Hidden from student..."
                          className="cc-theme-transition flex-1 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-card-bg)] px-3 py-2 text-xs text-[var(--cc-text)] placeholder-[var(--cc-text-muted)] focus:border-[var(--cc-primary)] focus:outline-none"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleSaveInternalNote}
                          disabled={!internalNote.trim()}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Private internal notes history (never visible to students) */}
                  {activeReferral.internalNotes.length > 0 && (
                    <div className="rounded-[var(--cc-radius-md)] border border-[#E6C98A] bg-[#FEF9EC] p-3.5 space-y-2">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8A5A10]">
                        <Lock className="h-3 w-3" />
                        Internal Staff Notes ({targetDept} Only — Hidden from Student)
                      </p>
                      <ul className="space-y-1.5 text-xs text-[var(--cc-text)]">
                        {activeReferral.internalNotes.map((note) => (
                          <li key={note.id} className="leading-relaxed">
                            <span className="font-semibold">{note.sender}:</span>{' '}
                            {note.text}{' '}
                            <span className="text-[10px] text-[var(--cc-text-muted)]">
                              ({note.time})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Student-visible update & Referral status controls */}
                  <div className="space-y-3">
                    <Textarea
                      id="dept-response"
                      label="Student-Visible Department Update"
                      rows={3}
                      value={responseText}
                      onChange={(e) => setResponseText(e.target.value)}
                      placeholder="Write an update visible to the student in their tracking view..."
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReferralStatusChange('Under Review')}
                        >
                          Under Review
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReferralStatusChange('In Progress')}
                        >
                          In Progress
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleReferralStatusChange('Awaiting Student')
                          }
                        >
                          Request Info
                        </Button>
                      </div>
                      <Button
                        variant="primary"
                        size="md"
                        leftIcon={
                          responseText.trim() ? (
                            <Send className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() => handleReferralStatusChange('Resolved')}
                      >
                        Send &amp; Mark Resolved
                      </Button>
                    </div>
                  </div>
                </>
              );
            })()}
          </Card>
        )}
      </div>
    </PageContainer>
  );
};
