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

  return {
    loading,
    access,
    refresh,
    startTrial,
  };
}
