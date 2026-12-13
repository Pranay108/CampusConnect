import React from 'react';
import type { RequestStatus, UrgencyLevel } from '../types/navigation';
import { Badge, type BadgeVariant } from './common/Badge';

const URGENCY_VARIANT: Record<UrgencyLevel, BadgeVariant> = {
  Critical: 'danger',
  High: 'warning',
  Medium: 'info',
  Informational: 'success',
  Low: 'neutral',
};

const STATUS_VARIANT: Record<RequestStatus, BadgeVariant> = {
  Submitted: 'neutral',
  'AI Triaged': 'success',
  'Under Review': 'info',
  'In Progress': 'info',
  'Awaiting Student': 'warning',
  Resolved: 'success',
};

export const PriorityBadge: React.FC<{ urgency: UrgencyLevel }> = ({
  urgency,
}) => <Badge variant={URGENCY_VARIANT[urgency]}>{urgency}</Badge>;

export const UrgencyBadge = PriorityBadge;

export const StatusBadge: React.FC<{ status: RequestStatus }> = ({ status }) => (
  <Badge variant={STATUS_VARIANT[status]}>{status}</Badge>
);
