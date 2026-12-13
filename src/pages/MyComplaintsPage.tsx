import React, { useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  CheckCircle2,
  Clock,
  EyeOff,
  Paperclip,
  Search,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { ComplaintFilter, SupportRequest } from '../types/navigation';
import { PriorityBadge, StatusBadge } from '../components/StatusBadges';
import {
  maskPiiInText,
  maskStudentId,
  maskStudentName,
} from '../utils/privacyMask';
import {
  getAttachmentName,
  getRequestReferrals,
} from '../utils/referralRouting';
import { PageContainer } from '../components/layout/PageContainer';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';

interface MyComplaintsPageProps {
  requests: SupportRequest[];
  selectedId: string;
  activeFilter: ComplaintFilter;
  anonymousMode: boolean;
  onChangeFilter: (filter: ComplaintFilter) => void;
  onSelectId: (id: string) => void;
  onAddReply: (requestId: string, text: string) => void;
}

const FILTER_TABS: ComplaintFilter[] = [
  'All',
  'Pending',
  'Priority',
  'In Progress',
  'Awaiting Student',
  'AI Triaged',
  'Resolved',
];

const URGENCY_RANK: Record<string, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Informational: 3,
  Low: 4,
};

export const MyComplaintsPage: React.FC<MyComplaintsPageProps> = ({
  requests,
  selectedId,
  activeFilter,
  anonymousMode,
  onChangeFilter,
  onSelectId,
  onAddReply,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'priority'>('default');
  const [page, setPage] = useState(1);
  const [reply, setReply] = useState('');

  const pageSize = 5;

  const filtered = requests
    .filter((r) => {
      const matchesStatus =
        activeFilter === 'All'
          ? true
          : activeFilter === 'Pending'
          ? r.status !== 'Resolved'
          : activeFilter === 'Priority'
          ? (r.urgency === 'Critical' || r.urgency === 'High') &&
            r.status !== 'Resolved'
          : r.status === activeFilter;

      const referralDepts = getRequestReferrals(r)
        .map((ref) => ref.department)
        .join(' ')
        .toLowerCase();

      const matchesQuery =
        r.title.toLowerCase().includes(query.toLowerCase()) ||
        r.id.toLowerCase().includes(query.toLowerCase()) ||
        r.department.toLowerCase().includes(query.toLowerCase()) ||
        referralDepts.includes(query.toLowerCase());

      return matchesStatus && matchesQuery;
    })
    .sort((a, b) =>
      sortBy === 'priority'
        ? (URGENCY_RANK[a.urgency] ?? 9) - (URGENCY_RANK[b.urgency] ?? 9)
        : 0
    );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const active =
    filtered.find((r) => r.id === selectedId) ??
    paginated[0] ??
    requests.find((r) => r.id === selectedId) ??
    requests[0];

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim() || !active) return;
    onAddReply(active.id, reply.trim());
    setReply('');
  };

  return (
    <PageContainer>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left List */}
        <Card variant="default" className="lg:col-span-5 p-0 overflow-hidden">
          <div className="p-4 border-b border-[var(--cc-border)] space-y-3">
            <div className="flex items-center gap-2">
              <div className="cc-theme-transition flex flex-1 items-center gap-2 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-3 py-2 focus-within:border-[var(--cc-primary)]">
                <Search className="h-4 w-4 text-[var(--cc-text-muted)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search ID, title, or department..."
                  className="w-full bg-transparent text-xs text-[var(--cc-text)] placeholder-[var(--cc-text-muted)] focus:outline-none"
                />
              </div>

              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowUpDown className="h-3.5 w-3.5" />}
                onClick={() =>
                  setSortBy((s) => (s === 'default' ? 'priority' : 'default'))
                }
              >
                {sortBy === 'priority' ? 'Priority' : 'Recent'}
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    onChangeFilter(tab);
                    setPage(1);
                  }}
                  className={`rounded-[var(--cc-radius-sm)] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    activeFilter === tab
                      ? 'bg-[var(--cc-primary)] text-white'
                      : 'bg-[var(--cc-surface-subtle)] text-[var(--cc-text-muted)] hover:text-[var(--cc-text)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[var(--cc-border)]">
            {paginated.length === 0 ? (
              <p className="p-6 text-center cc-secondary-text">
                No requests match the selected filter.
              </p>
            ) : (
              paginated.map((req) => {
                const isSelected = active?.id === req.id;
                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => onSelectId(req.id)}
                    className={`w-full p-4 text-left transition-colors ${
                      isSelected
                        ? 'bg-[var(--cc-accent-bg)]/80'
                        : 'hover:bg-[var(--cc-surface-subtle)]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-[var(--cc-text-muted)]">
                        {req.id}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[var(--cc-text)] line-clamp-2">
                      {req.title}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--cc-text-muted)]">
                      <span className="truncate pr-2">
                        {getRequestReferrals(req)
                          .map((ref) => ref.department)
                          .join(' + ')}
                      </span>
                      <PriorityBadge urgency={req.urgency} />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--cc-border)] px-4 py-2.5 text-xs text-[var(--cc-text-muted)]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Right Detailed Case View */}
        {active && (
          <Card variant="default" className="lg:col-span-7 p-6 space-y-6">
            <div className="border-b border-[var(--cc-border)] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[var(--cc-primary)]">
                  {active.id}
                </span>
                <PriorityBadge urgency={active.urgency} />
                <StatusBadge status={active.status} />
                <span className="ml-auto flex items-center gap-1 rounded-[var(--cc-radius-sm)] bg-[var(--cc-accent-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cc-primary)]">
                  <Clock className="h-3 w-3" />
                  SLA: {active.slaRemaining}
                </span>
              </div>

              <h2 className="mt-2.5 text-base font-semibold text-[var(--cc-text)]">
                {active.title}
              </h2>
              <p className="mt-1.5 cc-body-text text-[var(--cc-text-muted)]">
                {maskPiiInText(active.description, anonymousMode)}
              </p>

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--cc-text-muted)]">
                <span>
                  Student:{' '}
                  <strong className="font-medium text-[var(--cc-text)]">
                    {maskStudentName(active.studentName, anonymousMode)} (
                    {maskStudentId(active.studentId, anonymousMode)})
                  </strong>
                </span>
                {active.anonymousMode && active.anonymousUsername && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cc-accent-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cc-primary)]">
                    <EyeOff className="h-3 w-3" />
                    Shared as: {active.anonymousUsername}
                  </span>
                )}
                <span>
                  {getRequestReferrals(active).length > 1
                    ? 'Departments:'
                    : 'Department:'}{' '}
                  <strong className="font-medium text-[var(--cc-text)]">
                    {getRequestReferrals(active)
                      .map((ref) => ref.department)
                      .join(', ')}
                  </strong>
                </span>
                {active.assignedOfficer && (
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-[var(--cc-primary)]" />
                    Officer:{' '}
                    <strong className="font-medium text-[var(--cc-text)]">
                      {active.assignedOfficer}
                    </strong>
                  </span>
                )}
              </div>

              {active.aiExplanation && (
                <div className="mt-3 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-accent-bg)]/65 p-3 text-xs text-[var(--cc-text)]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--cc-primary)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Routing &amp; Triage Summary ({active.aiConfidence}% confidence)
                  </span>
                  <p className="mt-1 text-[var(--cc-text-muted)]">
                    {maskPiiInText(active.aiExplanation, anonymousMode)}
                  </p>
                </div>
              )}

              {active.attachments && active.attachments.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {active.attachments.map((file, idx) => {
                    const fileName = getAttachmentName(file);
                    const sharedWith =
                      typeof file !== 'string' && file.allowedDepartments.length > 0
                        ? ` · ${file.allowedDepartments.join(', ')}`
                        : '';
                    return (
                      <span
                        key={`${fileName}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-[var(--cc-radius-sm)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] px-2.5 py-1 text-xs text-[var(--cc-text)]"
                      >
                        <Paperclip className="h-3 w-3 text-[var(--cc-text-muted)]" />
                        <span>{maskPiiInText(fileName, anonymousMode)}</span>
                        {sharedWith && (
                          <span className="text-[11px] text-[var(--cc-primary)]">
                            ({sharedWith.replace(' · ', '')})
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Department Referrals & Progress */}
            {(() => {
              const referrals = getRequestReferrals(active);
              const resolvedCount = referrals.filter(
                (r) => r.status === 'Resolved'
              ).length;
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="cc-label">
                      Department Referrals ({resolvedCount}/{referrals.length} Resolved)
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {referrals.map((ref) => (
                      <div
                        key={ref.id}
                        className="rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/55 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cc-text)]">
                            <Building2 className="h-3.5 w-3.5 text-[var(--cc-primary)]" />
                            {ref.department}
                          </span>
                          <StatusBadge status={ref.status} />
                        </div>

                        {ref.approvedInfo.concerns.length > 0 && (
                          <p className="text-[11px] text-[var(--cc-text-muted)]">
                            Concern: {ref.approvedInfo.concerns.join(', ')}
                          </p>
                        )}

                        {ref.assignedStaff && (
                          <p className="text-[11px] text-[var(--cc-text-muted)]">
                            Assigned: <span className="font-medium text-[var(--cc-text)]">{ref.assignedStaff}</span>
                          </p>
                        )}

                        {ref.studentUpdates.length > 0 ? (
                          <div className="border-t border-[var(--cc-border)] pt-2 space-y-1">
                            {ref.studentUpdates.map((upd) => (
                              <p
                                key={upd.id}
                                className="text-[11px] leading-relaxed text-[var(--cc-text)]"
                              >
                                <span className="font-semibold text-[var(--cc-primary)]">
                                  {upd.sender}:
                                </span>{' '}
                                {upd.text}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] italic text-[var(--cc-text-muted)]">
                            Awaiting update from {ref.department}.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Real-time Status Timeline */}
            <div>
              <h3 className="cc-label">Real-Time Status Timeline</h3>
              <div className="mt-3 space-y-3">
                {active.timeline.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        step.completed
                          ? 'bg-[var(--cc-primary)] text-white'
                          : 'border border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text-muted)]'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--cc-text)]">
                          {step.step}
                        </span>
                        <span className="cc-caption">{step.time}</span>
                      </div>
                      <p className="cc-secondary-text">
                        {maskPiiInText(step.detail, anonymousMode)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Conversation Thread */}
            <div className="border-t border-[var(--cc-border)] pt-4 space-y-3">
              <h3 className="cc-label">Student Communication History</h3>
              <div className="space-y-2.5 max-h-56 overflow-y-auto">
                {active.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/70 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--cc-text)]">
                        {m.role === 'Student'
                          ? maskStudentName(m.sender, anonymousMode)
                          : m.sender}{' '}
                        <span className="font-normal text-[var(--cc-text-muted)]">
                          ({m.role})
                        </span>
                      </span>
                      <span className="cc-caption">{m.time}</span>
                    </div>
                    <p className="mt-1 text-[var(--cc-text)] leading-relaxed">
                      {maskPiiInText(m.text, anonymousMode)}
                    </p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReplySubmit} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Reply to department officer..."
                  className="flex-1 rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-card-bg)] px-3.5 py-2 text-xs text-[var(--cc-text)] placeholder-[var(--cc-text-muted)] focus:border-[var(--cc-primary)] focus:outline-none"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  rightIcon={<Send className="h-3.5 w-3.5" />}
                >
                  Reply
                </Button>
              </form>
            </div>
          </Card>
        )}
      </div>
    </PageContainer>
  );
};
