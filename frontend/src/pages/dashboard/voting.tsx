import { useCallback, useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import {
  Clock3,
  Coins,
  Crown,
  Gift,
  RefreshCw,
  Send,
  Sparkles,
  Timer,
  Trophy,
  Vote,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import {
  fetchGuildChannels,
  fetchVotingDashboard,
  redeemVotingPoints,
  saveVotingCampaign,
  sendVotingCardNow,
} from '@/utils/api';

type ChannelItem = {
  id: string;
  name: string;
};

type VotingDashboardData = {
  campaign: {
    enabled: boolean;
    channelId: string | null;
    reminderIntervalHours: number;
    nextReminderAt: string | null;
    lastReminderAt: string | null;
    voteUrl: string;
  };
  fixedCardCopy: {
    title: string;
    body: string[];
    ctaLabel: string;
    footer: string;
  };
  strategy: {
    pointsPerVote: number;
    reminderOptionsHours: number[];
  };
  stats: {
    pointBalance: number;
    lifetimePoints: number;
    pointsRedeemed: number;
    lifetimeVotes: number;
    lastVoteAt: string | null;
  };
  voteBoost: {
    active: boolean;
    expiresAt: string | null;
    remainingHours: number;
  };
  redemptionOptions: {
    id: string;
    label: string;
    pointsCost: number;
    durationDays: number;
    summary: string;
    affordable: boolean;
  }[];
  topVoters: {
    userId: string;
    username: string | null;
    displayName: string | null;
    avatar: string | null;
    totalVotes: number;
    totalPoints: number;
    lastVoteAt: string | null;
  }[];
  recentVotes: {
    id: string;
    userId: string;
    username: string | null;
    displayName: string | null;
    avatar: string | null;
    pointsAwarded: number;
    weight: number;
    voteType: string;
    votedAt: string;
  }[];
  redemptions: {
    optionId: string;
    pointsSpent: number;
    durationDays: number;
    redeemedAt: string;
    grantedUntil: string | null;
  }[];
};

function formatDate(value: string | null | undefined) {
  if (!value) return 'Not yet';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Not yet';
  return date.toLocaleString();
}

export default function VotingDashboardPage() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [data, setData] = useState<VotingDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);

  const [channelId, setChannelId] = useState('');
  const [reminderIntervalHours, setReminderIntervalHours] = useState(24);

  const reminderOptions = useMemo(() => {
    return data?.strategy?.reminderOptionsHours?.length
      ? data.strategy.reminderOptionsHours
      : [12, 24, 48];
  }, [data?.strategy?.reminderOptionsHours]);

  const syncGuild = useCallback(() => {
    if (typeof window === 'undefined') return;
    setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
  }, []);

  const loadData = useCallback(async (silent = false) => {
    if (!selectedGuildId) {
      setLoading(false);
      return;
    }
    if (silent) setRefreshing(true);
    if (!silent) setLoading(true);

    try {
      const [dashboardData, channelsData] = await Promise.all([
        fetchVotingDashboard(selectedGuildId),
        fetchGuildChannels(selectedGuildId),
      ]);

      setData(dashboardData);
      setChannels(channelsData || []);
      setChannelId(dashboardData?.campaign?.channelId || '');
      setReminderIntervalHours(Number(dashboardData?.campaign?.reminderIntervalHours || 24));
    } catch (error: any) {
      console.error('Failed to load voting dashboard:', error);
      toast.error(error?.response?.data?.error || 'Failed to load voting dashboard');
    } finally {
      if (silent) setRefreshing(false);
      if (!silent) setLoading(false);
    }
  }, [selectedGuildId]);

  useEffect(() => {
    syncGuild();
    window.addEventListener('guildChanged', syncGuild);
    return () => window.removeEventListener('guildChanged', syncGuild);
  }, [syncGuild]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveAndSend = async () => {
    if (!selectedGuildId) return;
    if (!channelId) {
      toast.error('Select a channel first.');
      return;
    }

    setSaving(true);
    try {
      await saveVotingCampaign(selectedGuildId, {
        enabled: true,
        channelId,
        reminderIntervalHours,
        sendNow: true,
      });
      toast.success('Vote campaign saved and card sent.');
      await loadData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to save vote campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOnly = async () => {
    if (!selectedGuildId) return;
    if (!channelId) {
      toast.error('Select a channel first.');
      return;
    }

    setSaving(true);
    try {
      await saveVotingCampaign(selectedGuildId, {
        enabled: true,
        channelId,
        reminderIntervalHours,
        sendNow: false,
      });
      toast.success('Vote schedule updated.');
      await loadData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to update schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleDisableCampaign = async () => {
    if (!selectedGuildId) return;
    setSaving(true);
    try {
      await saveVotingCampaign(selectedGuildId, {
        enabled: false,
        sendNow: false,
      });
      toast.success('Vote campaign paused.');
      await loadData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to pause campaign');
    } finally {
      setSaving(false);
    }
  };

  const handleSendNow = async () => {
    if (!selectedGuildId) return;
    setSending(true);
    try {
      await sendVotingCardNow(selectedGuildId);
      toast.success('Vote card sent.');
      await loadData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to send vote card');
    } finally {
      setSending(false);
    }
  };

  const handleRedeem = async (optionId: string) => {
    if (!selectedGuildId) return;
    setRedeemingId(optionId);
    try {
      await redeemVotingPoints(selectedGuildId, optionId);
      toast.success('Redemption complete. Premium boost updated.');
      await loadData(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to redeem points');
    } finally {
      setRedeemingId(null);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading vote rewards..." />
      </DashboardLayout>
    );
  }

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="rounded-3xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-white/10 dark:text-gray-300">
          Select a server from the sidebar to configure vote rewards.
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Vote Rewards - Saya</title>
      </Head>

      <div className="space-y-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-cyan-500/10 p-6 sm:p-8"
        >
          <div className="absolute -right-14 -top-20 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="absolute -left-10 -bottom-24 h-52 w-52 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative">
            <h1 className="flex items-center gap-2 text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">
              <Vote className="h-8 w-8 text-emerald-500" />
              Community Vote Rewards
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-gray-700 dark:text-gray-300 sm:text-base">
              Members vote on Top.gg, webhook confirms each vote, points are pooled, and your server redeems free premium time.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {data?.strategy?.pointsPerVote || 20} points per confirmed vote
            </div>
          </div>
        </motion.section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Point Balance</p>
              <Coins className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-black text-gray-900 dark:text-white">{data?.stats?.pointBalance || 0}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Lifetime Votes</p>
              <Trophy className="h-4 w-4 text-sky-500" />
            </div>
            <p className="mt-2 text-2xl font-black text-gray-900 dark:text-white">{data?.stats?.lifetimeVotes || 0}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Points Redeemed</p>
              <Gift className="h-4 w-4 text-fuchsia-500" />
            </div>
            <p className="mt-2 text-2xl font-black text-gray-900 dark:text-white">{data?.stats?.pointsRedeemed || 0}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Boost Status</p>
              <Crown className={`h-4 w-4 ${data?.voteBoost?.active ? 'text-emerald-500' : 'text-gray-400'}`} />
            </div>
            <p className="mt-2 text-sm font-bold text-gray-900 dark:text-white">
              {data?.voteBoost?.active
                ? `Active Ã‚Â· ${data.voteBoost.remainingHours}h left`
                : 'Inactive'}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Expires: {formatDate(data?.voteBoost?.expiresAt)}
            </p>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2 rounded-3xl border border-gray-200 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-gray-900 dark:text-white">Vote Campaign Setup</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  Fixed message card, fixed CTA text. You only choose the channel and reminder cadence.
                </p>
              </div>
              <button
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-gray-300 dark:hover:bg-white/10"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500">Send vote card in channel</label>
                <select
                  value={channelId}
                  onChange={(e) => setChannelId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-800 outline-none transition focus:border-emerald-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                >
                  <option value="">Select channel</option>
                  {channels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      #{channel.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500">Reminder interval</label>
                <select
                  value={reminderIntervalHours}
                  onChange={(e) => setReminderIntervalHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-800 outline-none transition focus:border-emerald-400 dark:border-white/10 dark:bg-white/5 dark:text-white"
                >
                  {reminderOptions.map((hours) => (
                    <option key={hours} value={hours}>
                      Every {hours} hours
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={handleSaveAndSend}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save + Send Card'}
              </button>
              <button
                onClick={handleSaveOnly}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white/10"
              >
                <Timer className="h-4 w-4" />
                Save Schedule
              </button>
              <button
                onClick={handleSendNow}
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-60 dark:text-emerald-300"
              >
                <Vote className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send Card Now'}
              </button>
              <button
                onClick={handleDisableCampaign}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-500/20 disabled:opacity-60"
              >
                Pause Campaign
              </button>
            </div>

            <div className="mt-5 grid gap-3 rounded-2xl border border-emerald-300/30 bg-emerald-500/5 p-4 text-sm text-gray-700 dark:text-gray-300">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Clock3 className="h-3.5 w-3.5" />
                Campaign status
              </div>
              <p>Enabled: <span className="font-bold">{data?.campaign?.enabled ? 'Yes' : 'No'}</span></p>
              <p>Last reminder: <span className="font-semibold">{formatDate(data?.campaign?.lastReminderAt)}</span></p>
              <p>Next reminder: <span className="font-semibold">{formatDate(data?.campaign?.nextReminderAt)}</span></p>
              <p>Last vote: <span className="font-semibold">{formatDate(data?.stats?.lastVoteAt)}</span></p>
            </div>
          </div>

          <div className="rounded-3xl border border-gray-200 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h3 className="text-base font-black text-gray-900 dark:text-white">Fixed Vote Card Copy</h3>
            <p className="mt-1 text-xs text-gray-500">Members see this exact message in Discord.</p>
            <div className="mt-4 rounded-2xl border border-gray-200 bg-gradient-to-br from-slate-900 to-slate-800 p-4 text-white dark:border-white/10">
              <p className="text-sm font-black">{data?.fixedCardCopy?.title}</p>
              <div className="mt-3 space-y-2 text-xs text-slate-200">
                {(data?.fixedCardCopy?.body || []).map((line, index) => (
                  <p key={`${line}-${index}`}>{line}</p>
                ))}
              </div>
              <div className="mt-4 inline-flex rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold">
                {data?.fixedCardCopy?.ctaLabel || 'Vote Saya on Top.gg'}
              </div>
              <p className="mt-3 text-[11px] text-slate-300">{data?.fixedCardCopy?.footer}</p>
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-3xl border border-gray-200 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-lg font-black text-gray-900 dark:text-white">Redeem Community Points</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Redeeming extends Starter access for the full server.
            </p>

            <div className="mt-4 space-y-3">
              {(data?.redemptionOptions || []).map((option) => (
                <div
                  key={option.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{option.label}</p>
                      <p className="mt-1 text-xs text-gray-500">{option.summary}</p>
                    </div>
                    <div className="rounded-lg bg-amber-500/10 px-2 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                      {option.pointsCost} pts
                    </div>
                  </div>
                  <button
                    onClick={() => handleRedeem(option.id)}
                    disabled={!option.affordable || redeemingId === option.id}
                    className="mt-3 w-full rounded-xl bg-indigo-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {redeemingId === option.id ? 'Redeeming...' : option.affordable ? `Redeem ${option.durationDays} days` : 'Not enough points'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-gray-200 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-lg font-black text-gray-900 dark:text-white">Top Voters</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Members driving your premium unlocks.</p>
            <div className="mt-4 space-y-2">
              {(data?.topVoters || []).length === 0 && (
                <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-white/10">
                  No votes confirmed yet. Send your vote card to get started.
                </p>
              )}
              {(data?.topVoters || []).map((voter, index) => (
                <div key={voter.userId} className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                      {voter.avatar ? (
                        <img src={voter.avatar} alt={voter.username || voter.userId} className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        #{index + 1} {voter.displayName || voter.username || voter.userId}
                      </p>
                      <p className="text-xs text-gray-500">{voter.totalVotes} votes</p>
                    </div>
                  </div>
                  <div className="text-sm font-black text-emerald-600 dark:text-emerald-300">
                    {voter.totalPoints} pts
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-gray-200 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
          <h2 className="text-lg font-black text-gray-900 dark:text-white">Recent Confirmed Votes</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Only webhook-confirmed votes are counted.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500 dark:border-white/10">
                  <th className="pb-2 pr-3">Member</th>
                  <th className="pb-2 pr-3">Points</th>
                  <th className="pb-2 pr-3">Weight</th>
                  <th className="pb-2 pr-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentVotes || []).length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-4 text-gray-500">No confirmed votes yet.</td>
                  </tr>
                )}
                {(data?.recentVotes || []).map((vote) => (
                  <tr key={vote.id} className="border-b border-gray-100 dark:border-white/5">
                    <td className="py-2 pr-3 font-semibold text-gray-800 dark:text-gray-200">
                      {vote.displayName || vote.username || vote.userId}
                    </td>
                    <td className="py-2 pr-3 font-bold text-emerald-600 dark:text-emerald-300">{vote.pointsAwarded}</td>
                    <td className="py-2 pr-3">{vote.weight}</td>
                    <td className="py-2 pr-3 text-xs text-gray-500">{formatDate(vote.votedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
