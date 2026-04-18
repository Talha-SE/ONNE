export const VOTE_POINTS_PER_WEIGHT = 20;
export const VOTE_REMINDER_INTERVAL_OPTIONS = [12, 24, 48];

export const VOTE_REDEMPTION_OPTIONS = [
  {
    id: 'starter_7d',
    label: 'Starter Boost (7 days)',
    pointsCost: 1500,
    durationDays: 7,
    summary: 'Unlock Starter features for your server for 7 days.',
  },
  {
    id: 'starter_30d',
    label: 'Starter Boost (30 days)',
    pointsCost: 5000,
    durationDays: 30,
    summary: 'Unlock Starter features for your server for 30 days at a discount.',
  },
];

export function resolveReminderIntervalHours(input) {
  const parsed = Number(input);
  if (VOTE_REMINDER_INTERVAL_OPTIONS.includes(parsed)) {
    return parsed;
  }
  return 24;
}

export function getRedemptionOptionById(optionId) {
  return VOTE_REDEMPTION_OPTIONS.find((option) => option.id === optionId) || null;
}

export function calculateVotePoints(payload = {}) {
  const voteType = String(payload?.type || '').toLowerCase();
  if (voteType === 'test' || voteType === 'webhook.test') return 0;

  const providedWeight = Number(payload?.weight);
  const weekendBoost = payload?.isWeekend ? 2 : 1;
  const normalizedWeight = Number.isFinite(providedWeight) && providedWeight > 0
    ? Math.round(providedWeight)
    : weekendBoost;

  return Math.max(0, normalizedWeight) * VOTE_POINTS_PER_WEIGHT;
}
