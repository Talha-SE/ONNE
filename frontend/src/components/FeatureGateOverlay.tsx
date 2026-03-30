import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock3, Lock, Sparkles } from 'lucide-react';

type Props = {
  open: boolean;
  featureTitle: string;
  requiredPlan?: string;
  allowedPlans?: string[];
  trialStatus?: 'not_required' | 'active' | 'used' | 'available';
  trialExpiresAt?: string | null;
  pricingPath?: string;
  onStartTrial?: () => Promise<void> | void;
  trialLoading?: boolean;
};

function formatRemaining(expiresAt?: string | null, nowTs = Date.now()) {
  if (!expiresAt) return '';
  const leftMs = new Date(expiresAt).getTime() - nowTs;
  if (leftMs <= 0) return 'Expired';

  const hours = Math.floor(leftMs / (1000 * 60 * 60));
  const minutes = Math.floor((leftMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m left`;
}

export default function FeatureGateOverlay({
  open,
  featureTitle,
  requiredPlan,
  allowedPlans = [],
  trialStatus = 'available',
  trialExpiresAt,
  pricingPath = '/pricing',
  onStartTrial,
  trialLoading = false,
}: Props) {
  if (!open) return null;
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    if (trialStatus !== 'active') return;
    const interval = setInterval(() => {
      setNowTs(Date.now());
    }, 60000);
    return () => clearInterval(interval);
  }, [trialStatus]);

  const trialLabel =
    trialStatus === 'active'
      ? formatRemaining(trialExpiresAt, nowTs)
      : trialStatus === 'used'
        ? 'Already used'
        : 'Start 1-day trial';

  const canStartTrial = trialStatus === 'available' && !trialLoading;

  return (
    <div className="absolute inset-0 z-30">
      <div className="absolute inset-0 bg-[#050812]/65 backdrop-blur-sm" />
      <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-3xl max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl sm:rounded-3xl border border-white/10 bg-[#0b1120]/95 p-4 sm:p-6 md:p-8 shadow-2xl">
          <div className="text-center mb-5 sm:mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-200 text-xs font-bold uppercase tracking-widest mb-4">
              <Lock className="w-3.5 h-3.5" />
              Feature Locked
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-white">{featureTitle} requires an upgrade</h2>
            <p className="text-sm sm:text-base text-gray-300 mt-2">
              You can upgrade now or unlock this feature for 24 hours with a one-time server trial.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-5">
              <div className="flex items-center gap-2 text-indigo-200 font-bold mb-2">
                <Sparkles className="w-4 h-4" />
                Upgrade Plan
              </div>
              <p className="text-sm text-gray-300 mb-4">
                {requiredPlan
                  ? `Required plan: ${requiredPlan.toUpperCase()}`
                  : 'Upgrade to continue using this feature.'}
              </p>
              <div className="flex flex-wrap gap-2 mb-4">
                {allowedPlans.map((plan) => (
                  <span
                    key={plan}
                    className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/10 text-white border border-white/15"
                  >
                    {plan}
                  </span>
                ))}
              </div>
              <Link
                href={pricingPath}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black text-sm font-black uppercase tracking-widest hover:bg-gray-100 transition-colors"
              >
                Upgrade
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-5">
              <div className="flex items-center gap-2 text-cyan-200 font-bold mb-2">
                <Clock3 className="w-4 h-4" />
                1-Day Trial
              </div>
              <p className="text-sm text-gray-300 mb-4">
                One trial per server for this feature. After trial ends, upgrade is required.
              </p>
              <button
                onClick={() => canStartTrial && onStartTrial?.()}
                disabled={!canStartTrial}
                className={`px-4 py-2.5 rounded-xl text-sm font-black uppercase tracking-widest transition-colors ${
                  canStartTrial
                    ? 'bg-cyan-500 text-white hover:bg-cyan-400'
                    : 'bg-white/10 text-gray-300 cursor-not-allowed'
                }`}
              >
                {trialLoading ? 'Starting...' : trialLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
