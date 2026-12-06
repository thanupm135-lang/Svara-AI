import React from 'react';
import {
  PRIORITY_COLORS,
  STATUS_COLORS,
  formatPriorityLabel,
  formatStatusLabel,
} from '../utils/constants';

export function PriorityBadge({ priority = 'medium', label, lang = 'en' }) {
  const p = (priority || 'medium').toLowerCase();
  const color = PRIORITY_COLORS[p] || PRIORITY_COLORS.medium;
  const displayText = label || formatPriorityLabel(p, lang);

  return (
    <span
      className={`badge badge-priority badge-${p}`}
      style={{
        backgroundColor: `${color}15`,
        color: color,
        borderColor: `${color}40`,
      }}
    >
      {displayText}
    </span>
  );
}

export function StatusBadge({ status = 'open', label, lang = 'en' }) {
  const s = (status || 'open').toLowerCase();
  const color = STATUS_COLORS[s] || STATUS_COLORS.open;
  const displayText = label || formatStatusLabel(s, lang);

  return (
    <span
      className={`badge badge-status badge-${s}`}
      style={{
        backgroundColor: `${color}15`,
        color: color,
        borderColor: `${color}40`,
      }}
    >
      {displayText}
    </span>
  );
}

export function SentimentBadge({ sentiment = 'concerned' }) {
  const s = (sentiment || 'concerned').toLowerCase();
  return <span className={`badge badge-sentiment badge-${s}`}>{s}</span>;
}
export function LanguageBadge({ code }) {
  const labels = {
    'kn-IN': 'Kannada (ಕನ್ನಡ)',
    'hi-IN': 'Hindi (हिन्दी)',
    'ta-IN': 'Tamil (தமிழ்)',
    'te-IN': 'Telugu (తెలుగు)',
    'ml-IN': 'Malayalam (മലയാളം)',
    'en': 'English',
  };
  return (
    <span className="badge badge-secondary">
      {labels[code] || code || 'kn-IN'}
    </span>
  );
}