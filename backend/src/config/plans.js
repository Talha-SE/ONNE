export const PLAN_IDS = ['free', 'starter', 'growth', 'pro'];
export const PLAN_ORDER = {
  free: 0,
  starter: 1,
  growth: 2,
  pro: 3,
};

export const PLAN_CONFIG = {
  free: {
    id: 'free',
    name: 'Free',
    translationMonthlyLimit: 50,
    backupMonthlyLimit: 2,
    businessLeadsPerMonth: 1,
    businessActiveCampaignLimit: 0,
    businessActiveLinkLimit: 1,
    aiMessageMonthlyLimit: 50,
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    translationMonthlyLimit: 2000,
    backupMonthlyLimit: 10,
    businessLeadsPerMonth: 10,
    businessActiveCampaignLimit: 3,
    businessActiveLinkLimit: 20,
    aiMessageMonthlyLimit: 500,
  },
  growth: {
    id: 'growth',
    name: 'Growth',
    translationMonthlyLimit: null,
    backupMonthlyLimit: null,
    businessLeadsPerMonth: 100,
    businessActiveCampaignLimit: 20,
    businessActiveLinkLimit: 200,
    aiMessageMonthlyLimit: 2000,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    translationMonthlyLimit: null,
    backupMonthlyLimit: null,
    businessLeadsPerMonth: null,
    businessActiveCampaignLimit: null,
    businessActiveLinkLimit: null,
    aiMessageMonthlyLimit: null,
  },
};

export const FEATURE_ACCESS = {
  birthdays: 'starter',
  levels: 'starter',
  tickets: 'starter',
  polls: 'starter',
  announcements: 'starter',
  automation: 'starter',
  bridge: 'growth',
  branding: 'pro',
  moderation_ai: 'growth',
  roles_advanced: 'growth',
  cleanup: 'free',
  creator_business: 'starter',
  ai_character: 'free',
};

export function normalizePlan(plan) {
  const normalized = String(plan || '').toLowerCase().trim();
  if (PLAN_IDS.includes(normalized)) return normalized;
  return 'free';
}

export function getCurrentMonthKey(date = new Date()) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function getPlanFromSettings(settings) {
  const explicitPlan = settings?.billing?.plan;
  if (explicitPlan) return normalizePlan(explicitPlan);

  // Backward compatibility with old premium boolean
  if (settings?.premium === true) return 'starter';

  return 'free';
}

export function getPlanLimits(plan) {
  const resolvedPlan = normalizePlan(plan);
  return PLAN_CONFIG[resolvedPlan];
}

export function getRequiredPlanForFeature(featureKey) {
  return FEATURE_ACCESS[featureKey] || 'free';
}

export function planSatisfies(requiredPlan, currentPlan) {
  const required = PLAN_ORDER[normalizePlan(requiredPlan)] ?? 0;
  const current = PLAN_ORDER[normalizePlan(currentPlan)] ?? 0;
  return current >= required;
}

export function getAllowedPlans(requiredPlan) {
  const required = normalizePlan(requiredPlan);
  return PLAN_IDS.filter((plan) => planSatisfies(required, plan));
}
