export const SUPPORTED_LANGUAGES = [
  {
    code: 'kn-IN',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    placeholder:
      'ಉದಾಹರಣೆ: ನನ್ನ ಪರೀಕ್ಷೆ ನಾಳೆ ಇದೆ ಆದರೆ ನನಗೆ ಇನ್ನೂ ಹಾಲ್ ಟಿಕೆಟ್ ಸಿಕ್ಕಿಲ್ಲ.',
    samples: [
      {
        label: 'Exam Hall Ticket (Urgent)',
        text: 'ನನ್ನ ಪರೀಕ್ಷೆ ನಾಳೆ ಇದೆ ಆದರೆ ನನಗೆ ಇನ್ನೂ ಹಾಲ್ ಟಿಕೆಟ್ ಸಿಕ್ಕಿಲ್ಲ.',
      },
      {
        label: 'Fee Payment Issue',
        text: 'ನಾನು ಕಾಲೇಜು ಶುಲ್ಕವನ್ನು ಪಾವತಿಸಿದ್ದೇನೆ ಆದರೆ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಇನ್ನೂ ತೋರಿಸುತ್ತಿಲ್ಲ.',
      },
    ],
  },
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    placeholder:
      'उदाहरण: मेरी परीक्षा कल है लेकिन मुझे अभी तक मेरा हॉल टिकट नहीं मिला है।',
    samples: [
      {
        label: 'Exam Hall Ticket (Urgent)',
        text: 'मेरी परीक्षा कल है लेकिन मुझे अभी तक मेरा हॉल टिकट नहीं मिला है।',
      },
      {
        label: 'Scholarship Delay',
        text: 'मेरी छात्रवृत्ति का पैसा कई हफ्तों से अटका हुआ है, कृपया मदद करें।',
      },
    ],
  },
];

export const CATEGORIES = [
  'Examination',
  'Accounts and Fees',
  'Technical Support',
  'Scholarship',
  'Transport',
  'General Administration',
];

export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Rejected'];

export const DEPARTMENTS = [
  'Examination Department',
  'Accounts Department',
  'Technical Support Department',
  'Scholarship Department',
  'Transport Department',
  'General Administration Department',
];

export const PRIORITY_COLORS = {
  Critical: '#DC2626',
  High: '#EA580C',
  Medium: '#2563EB',
  Low: '#16A34A',
};

export const STATUS_COLORS = {
  Open: '#2563EB',
  'In Progress': '#D97706',
  Resolved: '#16A34A',
  Rejected: '#DC2626',
};

export function formatLanguageLabel(code) {
  if (code === 'kn-IN') return 'Kannada (kn-IN)';
  if (code === 'hi-IN') return 'Hindi (hi-IN)';
  return code || 'Unknown';
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}
