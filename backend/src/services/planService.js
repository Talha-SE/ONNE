import {
  getAllowedPlans,
  getCurrentMonthKey,
  getPlanFromSettings,
  getPlanLimits,
  getRequiredPlanForFeature,
  normalizePlan,
  planSatisfies,
} from '../config/plans.js';

function ensureUsageShape(settings) {
  if (!settings.usage) settings.usage = {};
  if (!settings.usage.translation) settings.usage.translation = {};
  if (!settings.usage.backups) settings.usage.backups = {};
}

function ensureBillingShape(settings) {
  if (!settings.billing) settings.billing = {};
  if (!settings.billing.plan) settings.billing.plan = getPlanFromSettings(settings);
  if (!settings.billing.trials) settings.billing.trials = {};
}

function isMapLike(value) {
  return value && typeof value.get === 'function' && typeof value.set === 'function';
}

function readTrial(settings, featureKey) {
  const trials = settings?.billing?.trials;
  if (!trials) return null;
  if (isMapLike(trials)) return trials.get(featureKey) || null;
  return trials[featureKey] || null;
}

function writeTrial(settings, featureKey, trialValue) {
  const trials = settings?.billing?.trials;
  if (!trials) return trialValue;
  if (isMapLike(trials)) {
    trials.set(featureKey, trialValue);
    return trials.get(featureKey);
  }
  trials[featureKey] = trialValue;
  return trials[featureKey];
}

function resetMonthlyCounter(counter, monthKey) {
  if (counter.monthKey !== monthKey) {
    counter.monthKey = monthKey;
    counter.monthlyCount = 0;
  }
}

export function getPlanMeta(settings) {
  ensureBillingShape(settings);
  ensureUsageShape(settings);

  const plan = normalizePlan(settings.billing.plan);
  const limits = getPlanLimits(plan);
  const monthKey = getCurrentMonthKey();

  resetMonthlyCounter(settings.usage.translation, monthKey);
  resetMonthlyCounter(settings.usage.backups, monthKey);

  const translationUsed = settings.usage.translation.monthlyCount || 0;
  const backupUsed = settings.usage.backups.monthlyCount || 0;

  return {
    plan,
    planName: limits.name,
    limits: {
      translationMonthlyLimit: limits.translationMonthlyLimit,
      backupMonthlyLimit: limits.backupMonthlyLimit,
    },
    usage: {
      monthKey,
      translationMonthlyUsed: translationUsed,
      backupMonthlyUsed: backupUsed,
      translationRemaining:
        limits.translationMonthlyLimit == null
          ? null
          : Math.max(limits.translationMonthlyLimit - translationUsed, 0),
      backupRemaining:
        limits.backupMonthlyLimit == null
          ? null
          : Math.max(limits.backupMonthlyLimit - backupUsed, 0),
    },
  };
}

export function canConsumeTranslation(settings, count = 1) {
  const meta = getPlanMeta(settings);
  const limit = meta.limits.translationMonthlyLimit;
  const used = settings.usage.translation.monthlyCount || 0;

  if (limit == null) {
    return { allowed: true, limit: null, used, remaining: null, plan: meta.plan };
  }

  const nextUsed = used + count;
  const allowed = nextUsed <= limit;

  return {
    allowed,
    limit,
    used,
    remaining: Math.max(limit - used, 0),
    plan: meta.plan,
  };
}

export function consumeTranslation(settings, count = 1) {
  const quota = canConsumeTranslation(settings, count);
  if (!quota.allowed) return quota;

  settings.usage.translation.monthlyCount = (settings.usage.translation.monthlyCount || 0) + count;
  const limit = quota.limit;
  const used = settings.usage.translation.monthlyCount;

  return {
    ...quota,
    used,
    remaining: limit == null ? null : Math.max(limit - used, 0),
  };
}

export function canConsumeBackup(settings, count = 1) {
  const meta = getPlanMeta(settings);
  const limit = meta.limits.backupMonthlyLimit;
  const used = settings.usage.backups.monthlyCount || 0;

  if (limit == null) {
    return { allowed: true, limit: null, used, remaining: null, plan: meta.plan };
  }

  const nextUsed = used + count;
  const allowed = nextUsed <= limit;

  return {
    allowed,
    limit,
    used,
    remaining: Math.max(limit - used, 0),
    plan: meta.plan,
  };
}

export function consumeBackup(settings, count = 1) {
  const quota = canConsumeBackup(settings, count);
  if (!quota.allowed) return quota;

  settings.usage.backups.monthlyCount = (settings.usage.backups.monthlyCount || 0) + count;
  const limit = quota.limit;
  const used = settings.usage.backups.monthlyCount;

  return {
    ...quota,
    used,
    remaining: limit == null ? null : Math.max(limit - used, 0),
  };
}

export function shouldSendTranslationLimitNotice(settings, cooldownHours = 12) {
  ensureUsageShape(settings);
  const now = Date.now();
  const lastNoticeAt = settings.usage.translation.limitNoticeAt
    ? new Date(settings.usage.translation.limitNoticeAt).getTime()
    : 0;
  const threshold = cooldownHours * 60 * 60 * 1000;

  if (!lastNoticeAt || now - lastNoticeAt >= threshold) {
    settings.usage.translation.limitNoticeAt = new Date();
    return true;
  }

  return false;
}

function ensureTrialFeatureEntry(settings, featureKey) {
  ensureBillingShape(settings);
  const existing = readTrial(settings, featureKey);
  if (!existing) {
    return writeTrial(settings, featureKey, {
      usedAt: null,
      expiresAt: null,
      usedByUserId: null,
    });
  }
  return existing;
}

export function getFeatureAccess(settings, featureKey, now = new Date()) {
  ensureBillingShape(settings);

  const plan = normalizePlan(settings.billing.plan);
  const requiredPlan = getRequiredPlanForFeature(featureKey);
  const allowedPlans = getAllowedPlans(requiredPlan);
  const includesByPlan = planSatisfies(requiredPlan, plan);
  const trial = ensureTrialFeatureEntry(settings, featureKey);

  if (includesByPlan) {
    return {
      featureKey,
      allowed: true,
      plan,
      requiredPlan,
      allowedPlans,
      trialStatus: 'not_required',
      trialExpiresAt: trial.expiresAt || null,
      pricingPath: '/pricing',
    };
  }

  const nowTs = now.getTime();
  const expiresAtTs = trial.expiresAt ? new Date(trial.expiresAt).getTime() : 0;
  const hasUsed = !!trial.usedAt;

  if (expiresAtTs && expiresAtTs > nowTs) {
    return {
      featureKey,
      allowed: true,
      plan,
      requiredPlan,
      allowedPlans,
      trialStatus: 'active',
      trialExpiresAt: trial.expiresAt,
      pricingPath: '/pricing',
    };
  }

  return {
    featureKey,
    allowed: false,
    plan,
    requiredPlan,
    allowedPlans,
    trialStatus: hasUsed ? 'used' : 'available',
    trialExpiresAt: trial.expiresAt || null,
    pricingPath: '/pricing',
  };
}

export function startFeatureTrial(settings, featureKey, userId, now = new Date()) {
  const access = getFeatureAccess(settings, featureKey, now);
  let trial = ensureTrialFeatureEntry(settings, featureKey);

  if (access.trialStatus === 'not_required') {
    return {
      ...access,
      started: false,
      reason: 'FEATURE_ALREADY_INCLUDED',
    };
  }

  if (access.trialStatus === 'active') {
    return {
      ...access,
      started: false,
      reason: 'TRIAL_ALREADY_ACTIVE',
    };
  }

  if (access.trialStatus === 'used') {
    return {
      ...access,
      started: false,
      reason: 'TRIAL_ALREADY_USED',
    };
  }

  const startAt = now.getTime();
  const expiresAt = new Date(startAt + (24 * 60 * 60 * 1000));

  trial.usedAt = new Date(startAt);
  trial.expiresAt = expiresAt;
  trial.usedByUserId = userId || null;
  trial = writeTrial(settings, featureKey, trial);

  const updatedAccess = getFeatureAccess(settings, featureKey, now);
  return {
    ...updatedAccess,
    started: true,
    reason: null,
  };
}

export function getEntitlementsSnapshot(settings, featureKeys = []) {
  const meta = getPlanMeta(settings);
  const keys = featureKeys.length > 0 ? featureKeys : [
    'birthdays',
    'levels',
    'bridge',
    'tickets',
    'polls',
    'announcements',
    'moderation_ai',
    'roles_advanced',
    'cleanup',
  ];

  const features = {};
  keys.forEach((key) => {
    features[key] = getFeatureAccess(settings, key);
  });

  return {
    plan: meta.plan,
    planName: meta.planName,
    features,
  };
}
