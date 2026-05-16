import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { fetchAdminPricingServers, resetAdminFeatureTrial, updateAdminServerPlan } from '../../utils/api';
import { Search, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { PRICING_PLANS } from '../../utils/pricing';

type PlanId = 'free' | 'starter' | 'growth' | 'pro';

export default function AdminPricingPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [savingGuildId, setSavingGuildId] = useState<string | null>(null);
  const [reasonByGuild, setReasonByGuild] = useState<Record<string, string>>({});
  const trialFeatures = ['birthdays', 'levels', 'bridge'];

  useEffect(() => {
    loadRows();
  }, []);

  const loadRows = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminPricingServers();
      setRows(data || []);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load pricing servers');
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return rows;
    return rows.filter((r) => r.guildId?.toLowerCase().includes(q) || r.name?.toLowerCase().includes(q));
  }, [rows, query]);

  const setPlan = async (guildId: string, plan: PlanId) => {
    setSavingGuildId(guildId);
    try {
      const reason = reasonByGuild[guildId] || 'Manual admin update';
      const result = await updateAdminServerPlan(guildId, {
        plan,
        provider: 'manual',
        status: plan === 'free' ? 'inactive' : 'active',
        overrideReason: reason
      });

      setRows((prev) =>
        prev.map((row) =>
          row.guildId === guildId
            ? { ...row, billing: result.billing, planMeta: result.planMeta }
            : row
        )
      );
      toast.success(`Plan updated to ${plan.toUpperCase()}`);
    } catch (error) {
      console.error(error);
      toast.error('Failed to update plan');
    } finally {
      setSavingGuildId(null);
    }
  };

  const resetTrial = async (guildId: string, featureKey: string) => {
    setSavingGuildId(guildId);
    try {
      const result = await resetAdminFeatureTrial(guildId, featureKey);
      setRows((prev) =>
        prev.map((row) =>
          row.guildId === guildId
            ? { ...row, billing: result.billing, planMeta: result.planMeta }
            : row
        )
      );
      toast.success(`Trial reset for ${featureKey}`);
    } catch (error) {
      console.error(error);
      toast.error('Failed to reset trial');
    } finally {
      setSavingGuildId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-foreground">Pricing Management</h1>
            <p className="text-sm text-muted-foreground mt-1">Approve and override server plans with persistent MongoDB billing state.</p>
          </div>
          <div className="relative w-full md:w-[360px]">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by server name or ID..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-border/50 bg-card/60"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px]">
              <thead className="bg-muted/30 border-b border-border/50">
                <tr>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Server</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Current Plan</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Translation Usage</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Backup Usage</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">AI Messages</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Override Reason</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Trials</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">Loading servers...</td>
                    </tr>
                  ) : filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">No servers found.</td>
                    </tr>
                  ) : (
                  filteredRows.map((row) => {
                    const plan = row.planMeta?.plan || 'free';
                    const translationLimit = row.planMeta?.limits?.translationMonthlyLimit;
                    const translationUsed = row.planMeta?.usage?.translationMonthlyUsed ?? 0;
                    const backupLimit = row.planMeta?.limits?.backupMonthlyLimit;
                    const backupUsed = row.planMeta?.usage?.backupMonthlyUsed ?? 0;
                    const aiMessageLimit = row.planMeta?.limits?.aiMessageMonthlyLimit;
                    const aiMessageUsed = row.planMeta?.usage?.aiMessagesMonthlyUsed ?? 0;

                    return (
                      <tr key={row.guildId} className="border-b border-border/30 last:border-none">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            {row.icon ? (
                              <img src={row.icon} alt="" className="w-10 h-10 rounded-lg object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                                {(row.name || '?')[0]}
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-foreground">{row.name || 'Unknown Server'}</div>
                              <div className="text-xs text-muted-foreground font-mono">{row.guildId}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-primary/10 text-primary">
                            {plan}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-foreground">
                          {translationLimit == null ? `${translationUsed} / unlimited` : `${translationUsed} / ${translationLimit}`}
                        </td>
                        <td className="px-4 py-4 text-sm text-foreground">
                          {backupLimit == null ? `${backupUsed} / unlimited` : `${backupUsed} / ${backupLimit}`}
                        </td>
                        <td className="px-4 py-4 text-sm text-foreground">
                          {aiMessageLimit == null ? `${aiMessageUsed} / unlimited` : `${aiMessageUsed} / ${aiMessageLimit}`}
                        </td>
                        <td className="px-4 py-4">
                          <input
                            value={reasonByGuild[row.guildId] ?? ''}
                            onChange={(e) => setReasonByGuild((prev) => ({ ...prev, [row.guildId]: e.target.value }))}
                            placeholder="Reason for override..."
                            className="w-full min-w-[180px] px-3 py-2 rounded-lg bg-muted/40 border border-border/40 text-sm"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            {trialFeatures.map((featureKey) => {
                              const trial = row.billing?.trials?.[featureKey];
                              const expiresAt = trial?.expiresAt ? new Date(trial.expiresAt).getTime() : 0;
                              const isActive = expiresAt > Date.now();
                              const isUsed = !!trial?.usedAt;

                              return (
                                <button
                                  key={featureKey}
                                  onClick={() => resetTrial(row.guildId, featureKey)}
                                  disabled={savingGuildId === row.guildId}
                                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border transition-colors ${
                                    isActive
                                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                      : isUsed
                                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                        : 'bg-muted/20 text-muted-foreground border-border/30'
                                  }`}
                                  title="Click to reset trial"
                                >
                                  {featureKey} {isActive ? 'active' : isUsed ? 'used' : 'new'}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            {PRICING_PLANS.map((p) => (
                              <button
                                key={p.id}
                                onClick={() => setPlan(row.guildId, p.id as PlanId)}
                                disabled={savingGuildId === row.guildId}
                                className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border transition-colors ${
                                  plan === p.id
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-transparent text-foreground border-border/50 hover:bg-muted'
                                }`}
                              >
                                {p.name}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-blue-400 mt-0.5" />
          <p className="text-sm text-blue-200">
            Plan changes are saved per guild in MongoDB and applied immediately to translation/backups limits.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}
