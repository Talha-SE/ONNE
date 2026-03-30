import { useCallback, useEffect, useState } from 'react';
import { fetchEntitlements, startFeatureTrial } from '@/utils/api';

export type FeatureAccess = {
  featureKey: string;
  allowed: boolean;
  requiredPlan: string;
  allowedPlans: string[];
  trialStatus: 'not_required' | 'active' | 'used' | 'available';
  trialExpiresAt?: string | null;
  pricingPath?: string;
};

export function useFeatureGate(featureKey: string, guildId?: string | null) {
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState<FeatureAccess | null>(null);

  const refresh = useCallback(async () => {
    if (!guildId) {
      setLoading(false);
      setAccess(null);
      return null;
    }

    setLoading(true);
    try {
      const data = await fetchEntitlements(guildId, featureKey);
      setAccess(data?.feature || null);
      return data?.feature || null;
    } catch (error: any) {
      const fallback = error?.response?.data?.feature || null;
      setAccess(fallback);
      return fallback;
    } finally {
      setLoading(false);
    }
  }, [featureKey, guildId]);

  const startTrial = useCallback(async () => {
    if (!guildId) return null;
    const data = await startFeatureTrial(guildId, featureKey);
    const feature = data?.feature || null;
    setAccess(feature);
    return feature;
  }, [featureKey, guildId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!guildId || !access || access.trialStatus !== 'active' || !access.trialExpiresAt) return;

    const expiresAtTs = new Date(access.trialExpiresAt).getTime();
    if (!Number.isFinite(expiresAtTs)) return;

    const msUntilExpiry = expiresAtTs - Date.now();
    const refreshDelay = Math.max(msUntilExpiry + 1000, 1000);

    const timeout = setTimeout(() => {
      refresh();
    }, refreshDelay);

    return () => clearTimeout(timeout);
  }, [guildId, access?.trialStatus, access?.trialExpiresAt, refresh]);

  return {
    loading,
    access,
    refresh,
    startTrial,
  };
}
