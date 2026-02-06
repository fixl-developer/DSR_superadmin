import { cn } from '@/lib/utils';
import type { ReportStatus } from '@/types';

interface StatusBadgeProps {
  status: ReportStatus;
  className?: string;
}

const statusConfig: Record<ReportStatus, { label: string; className: string }> = {
  draft: {
    label: 'Draft',
    className: 'status-draft',
  },
  pending: {
    label: 'Pending',
    className: 'status-pending',
  },
  approved: {
    label: 'Approved',
    className: 'status-approved',
  },
  rejected: {
    label: 'Rejected',
    className: 'status-rejected',
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span className={cn('status-badge', config.className, className)}>
      {config.label}
    </span>
  );
}
