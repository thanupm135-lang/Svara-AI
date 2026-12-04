import { formatLanguageLabel } from '../utils/constants';

export function PriorityBadge({ priority }) {
  const key = (priority || '').toLowerCase();
  const classMap = {
    critical: 'badge badge-critical',
    high: 'badge badge-high',
    medium: 'badge badge-medium',
    low: 'badge badge-low',
  };
  return <span className={classMap[key] || 'badge badge-neutral'}>{priority || '—'}</span>;
}

export function StatusBadge({ status }) {
  const key = (status || '').toLowerCase();
  const classMap = {
    open: 'badge badge-status-open',
    'in progress': 'badge badge-status-progress',
    resolved: 'badge badge-status-resolved',
    rejected: 'badge badge-status-rejected',
  };
  return <span className={classMap[key] || 'badge badge-neutral'}>{status || '—'}</span>;
}

export function SentimentBadge({ sentiment }) {
  const key = (sentiment || '').toLowerCase();
  const classMap = {
    angry: 'badge badge-critical',
    frustrated: 'badge badge-high',
    anxious: 'badge badge-amber',
    neutral: 'badge badge-neutral',
    positive: 'badge badge-low',
  };
  return <span className={classMap[key] || 'badge badge-neutral'}>{sentiment || '—'}</span>;
}

export function LanguageBadge({ code }) {
  return <span className="badge badge-navy">{formatLanguageLabel(code)}</span>;
}
