import React, { useId, useRef, useState } from 'react';
import {
  Check,
  FileText,
  Image as ImageIcon,
  Paperclip,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import type { RequestAttachment } from '../../types/navigation';
import { Button } from '../common/Button';

const MAX_FILES = 5;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);
const ALLOWED_EXT = /\.(pdf|jpe?g|png)$/i;

interface AttachmentPermissionPickerProps {
  attachments: RequestAttachment[];
  onChange: (next: RequestAttachment[]) => void;
  departments: string[];
  anonymousMode: boolean;
  privacyAck: string;
  onPrivacyAckChange: (ack: string) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return 'Sample file';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AttachmentPermissionPicker: React.FC<
  AttachmentPermissionPickerProps
> = ({
  attachments,
  onChange,
  departments,
  anonymousMode,
  privacyAck,
  onPrivacyAckChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [error, setError] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    e.target.value = '';
    if (incoming.length === 0) return;

    const errors: string[] = [];
    const accepted: RequestAttachment[] = [];

    incoming.forEach((file) => {
      if (attachments.length + accepted.length >= MAX_FILES) {
        errors.push(`Maximum ${MAX_FILES} documents allowed.`);
        return;
      }
      const validType =
        ALLOWED_TYPES.has(file.type) || ALLOWED_EXT.test(file.name);
      if (!validType) {
        errors.push(`${file.name}: Only PDF, JPG, or PNG files are allowed.`);
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        errors.push(`${file.name}: Exceeds 5 MB size limit.`);
        return;
      }
      accepted.push({
        id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        type: file.type || 'application/pdf',
        size: file.size,
        allowedDepartments: [],
      });
    });

    setError(errors.join(' '));
    if (accepted.length > 0) {
      onChange([...attachments, ...accepted]);
      onPrivacyAckChange('');
    }
  };

  const addDemoFile = (name: string) => {
    if (attachments.length >= MAX_FILES) {
      setError(`Maximum ${MAX_FILES} documents allowed.`);
      return;
    }
    if (attachments.some((a) => a.name === name)) return;
    setError('');
    onChange([
      ...attachments,
      {
        id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        type: 'application/pdf',
        size: 142_000,
        allowedDepartments: [],
      },
    ]);
    onPrivacyAckChange('');
  };

  const toggleDepartmentPermission = (attId: string, dept: string) => {
    onChange(
      attachments.map((att) => {
        if (att.id !== attId) return att;
        const exists = att.allowedDepartments.includes(dept);
        return {
          ...att,
          allowedDepartments: exists
            ? att.allowedDepartments.filter((d) => d !== dept)
            : [...att.allowedDepartments, dept],
        };
      })
    );
  };

  const removeAttachment = (attId: string) => {
    const next = attachments.filter((att) => att.id !== attId);
    onChange(next);
    setError('');
    if (next.length === 0) onPrivacyAckChange('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--cc-text)]">
          Supporting Documents &amp; Department Permissions
        </span>
        <span className="cc-caption">
          PDF, JPG or PNG · up to 5 MB · max {MAX_FILES} files
        </span>
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        onChange={handleFileSelect}
        className="sr-only"
      />

      <div className="rounded-[var(--cc-radius-md)] border border-dashed border-[var(--cc-border)] bg-[var(--cc-surface-subtle)]/70 p-4 text-center">
        <Upload className="mx-auto h-5 w-5 text-[var(--cc-primary)]" />
        <p className="mt-1.5 text-xs font-medium text-[var(--cc-text)]">
          Attach fee receipts, medical reports, or supporting screenshots
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={attachments.length >= MAX_FILES}
            onClick={() => inputRef.current?.click()}
          >
            Choose File(s)
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={attachments.length >= MAX_FILES}
            onClick={() => addDemoFile('scholarship_receipt.pdf')}
          >
            + scholarship_receipt.pdf
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={attachments.length >= MAX_FILES}
            onClick={() => addDemoFile('medical_report.pdf')}
          >
            + medical_report.pdf
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[var(--cc-radius-sm)] border border-[#E5B4B4] bg-[#FDF2F2] px-3 py-2 text-xs text-[#9B2C2C]"
        >
          {error}
        </p>
      )}

      {anonymousMode && attachments.length > 0 && (
        <div className="rounded-[var(--cc-radius-md)] border border-[#E6C98A] bg-[#FEF9EC] p-3.5 text-xs text-[var(--cc-text)] space-y-2">
          <p className="flex items-center gap-2 font-semibold text-[#8A5A10]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Check your document for personal information before sharing
          </p>
          <p className="text-[11px] leading-relaxed text-[var(--cc-text-muted)]">
            Uploaded files may contain your full name, student ID, phone number, email, or address even when Anonymous Support Mode is enabled. CampusConnect does not automatically redact file contents.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              {
                id: 'anonymised_copy',
                label: 'I reviewed & uploaded an anonymised copy',
              },
              {
                id: 'share_with_consent',
                label: 'Share with selected departments anyway',
              },
            ].map((opt) => {
              const active = privacyAck === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onPrivacyAckChange(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--cc-radius-sm)] border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                      : 'border-[var(--cc-border)] bg-[var(--cc-card-bg)] text-[var(--cc-text)] hover:border-[var(--cc-primary)]/40'
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {attachments.length > 0 && (
        <ul className="space-y-2.5">
          {attachments.map((att) => {
            const Icon = att.type === 'application/pdf' ? FileText : ImageIcon;
            return (
              <li
                key={att.id}
                className="rounded-[var(--cc-radius-md)] border border-[var(--cc-border)] bg-[var(--cc-card-bg)] p-3.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cc-radius-sm)] bg-[var(--cc-accent-bg)] text-[var(--cc-primary)]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--cc-text)]">
                      {att.name}
                    </p>
                    <p className="text-[11px] text-[var(--cc-text-muted)]">
                      {formatBytes(att.size)} ·{' '}
                      {att.allowedDepartments.length > 0
                        ? `Shared with: ${att.allowedDepartments.join(', ')}`
                        : 'Not shared with any department yet'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.id)}
                    aria-label={`Remove ${att.name}`}
                    className="rounded p-1.5 text-[var(--cc-text-muted)] hover:bg-[var(--cc-surface-subtle)] hover:text-[#B83B3B]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {departments.length > 0 && (
                  <div className="mt-3 border-t border-[var(--cc-border)] pt-2.5">
                    <p className="text-[11px] font-medium text-[var(--cc-text-muted)]">
                      Department access (default: Denied until you allow):
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {departments.map((dept) => {
                        const allowed = att.allowedDepartments.includes(dept);
                        return (
                          <button
                            key={dept}
                            type="button"
                            aria-pressed={allowed}
                            onClick={() => toggleDepartmentPermission(att.id, dept)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                              allowed
                                ? 'border-[var(--cc-primary)] bg-[var(--cc-primary)] text-white'
                                : 'border-[var(--cc-border)] bg-[var(--cc-surface-subtle)] text-[var(--cc-text-muted)] hover:text-[var(--cc-text)]'
                            }`}
                          >
                            <span>{dept}:</span>
                            <span>{allowed ? 'Allow' : 'Deny'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-[var(--cc-text-muted)]">
        <Paperclip className="h-3.5 w-3.5" />
        Documents are optional and restricted strictly to the departments you allow.
      </p>
    </div>
  );
};
