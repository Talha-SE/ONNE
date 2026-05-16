export type PlanId = 'free' | 'starter' | 'growth' | 'pro';

export const PATREON_MEMBERSHIP_URL = 'https://www.patreon.com/c/TSIO_ONNE/membership';

export const PRICING_PLANS = [
  {
    id: 'free' as PlanId,
    name: 'Free',
    monthly: 0,
    yearly: 0,
    description: 'Best for testing and small communities getting started.',
    translationLimit: 50,
    backupLimit: 2,
    aiMessageLimit: 50,
    popular: false,
    patreonUrl: process.env.NEXT_PUBLIC_PATREON_FREE_URL || process.env.NEXT_PUBLIC_PATREON_URL || PATREON_MEMBERSHIP_URL,
    features: ['Core moderation', 'Welcome/Goodbye', 'Basic analytics', '50 translations/month', '2 backups/month', '50 AI chat messages/month'],
  },
  {
    id: 'starter' as PlanId,
    name: 'Starter',
    monthly: 3.99,
    yearly: 29,
    description: 'For active servers that need higher limits and reliability.',
    translationLimit: 2000,
    backupLimit: 10,
    aiMessageLimit: 500,
    popular: true,
    patreonUrl: process.env.NEXT_PUBLIC_PATREON_STARTER_URL || process.env.NEXT_PUBLIC_PATREON_URL || PATREON_MEMBERSHIP_URL,
    features: ['Advanced moderation', 'Tickets/Polls/Announcements', '2,000 translations/month', '10 backups/month', '500 AI chat messages/month'],
  },
  {
    id: 'growth' as PlanId,
    name: 'Growth',
    monthly: 5.99,
    yearly: 59,
    description: 'For serious communities scaling moderation and AI workflows.',
    translationLimit: null,
    backupLimit: null,
    aiMessageLimit: 2000,
    popular: false,
    patreonUrl: process.env.NEXT_PUBLIC_PATREON_GROWTH_URL || process.env.NEXT_PUBLIC_PATREON_URL || PATREON_MEMBERSHIP_URL,
    features: ['AI moderation', 'Unlimited translations', 'Deep analytics', 'Bridge and automations', 'High backup capacity', '2,000 AI chat messages/month'],
  },
  {
    id: 'pro' as PlanId,
    name: 'Pro',
    monthly: 9.99,
    yearly: 99,
    description: 'For large or multi-team operations that need premium support.',
    translationLimit: null,
    backupLimit: null,
    aiMessageLimit: null,
    popular: false,
    patreonUrl: process.env.NEXT_PUBLIC_PATREON_PRO_URL || process.env.NEXT_PUBLIC_PATREON_URL || PATREON_MEMBERSHIP_URL,
    features: ['Everything in Growth', 'Unlimited translations', 'Unlimited AI chat', 'Highest operational limits', 'Branding options', 'Priority support'],
  },
];

export function getPlanById(planId?: string) {
  return PRICING_PLANS.find((p) => p.id === planId) || PRICING_PLANS[0];
}
