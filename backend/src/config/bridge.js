export const BRIDGE_CATEGORIES = [
  'Gaming',
  'Anime',
  'Technology',
  'Study',
  'Crypto',
  'Art',
  'Music',
  'General',
];

export const BRIDGE_CATEGORY_ALIASES = {
  'art & design': 'Art',
  education: 'Study',
  tech: 'Technology',
};

export const BRIDGE_AUDIENCE_SIZES = [
  'Small (< 100)',
  'Medium (100-1000)',
  'Large (1000-5000)',
  'Massive (5000+)',
];

export const BRIDGE_AUDIENCE_ALIASES = {
  'large (1000+)': 'Large (1000-5000)',
};

export const BRIDGE_EVENT_LIMITS = {
  minDurationMinutes: 15,
  maxDurationMinutes: 1440,
  minParticipants: 2,
  maxParticipants: 50,
  minStartBufferMinutes: 1,
};

export const BRIDGE_DEFAULT_SAFETY_SETTINGS = {
  minAccountAgeDays: 7,
  requireVerifiedPhone: false,
};

export function normalizeBridgeCategory(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;

  const exact = BRIDGE_CATEGORIES.find((item) => item.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;

  const alias = BRIDGE_CATEGORY_ALIASES[raw.toLowerCase()];
  if (alias) return alias;

  return null;
}

export function normalizeBridgeAudienceSize(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;

  const exact = BRIDGE_AUDIENCE_SIZES.find((item) => item.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;

  const alias = BRIDGE_AUDIENCE_ALIASES[raw.toLowerCase()];
  if (alias) return alias;

  return null;
}
