import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import StatsCard from '@/components/StatsCard';
import ActivityChart from '@/components/ActivityChart';
import TopUsers from '@/components/TopUsers';
import ChannelActivity from '@/components/ChannelActivity';
import LoadingScreen from '@/components/LoadingScreen';
import { 
  Users, 
  MessageSquare, 
  Clock,
  Hash,
  BarChart3,
  TrendingUp,
  UserMinus,
  Send,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchHealthReport, sendHealthReportNow, updateHealthReportSettings } from '@/utils/api';

export default function Analytics() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState('7d');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [healthReport, setHealthReport] = useState<any>(null);
  const [healthSettings, setHealthSettings] = useState<any>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [sendingReport, setSendingReport] = useState(false);
  const [savingHealthSettings, setSavingHealthSettings] = useState(false);

  const loadAnalytics = useCallback(async (guildId: string) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('saya_token');
      const daysMap: any = { '24h': 1, '7d': 7, '30d': 30, '90d': 90 };
      const days = daysMap[timeRange] || 7;
      
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${API_URL}/api/guilds/${guildId}/stats?days=${days}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        let channelMap = new Map<string, string>();

        try {
          const channelsRes = await fetch(`${API_URL}/api/guilds/${guildId}/channels`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (channelsRes.ok) {
            const channels = await channelsRes.json();
            channelMap = new Map((channels || []).map((c: any) => [c.id, c.name]));
          }
        } catch {
          // Keep fallback channel names
        }
        
        // Transform data for charts
        const transformedData = {
          totalMessages: data.totalMessages || 0,
          activeUsers: data.activeUsers?.map((u: any) => ({
            _id: u._id,
            username: u.username,
            messageCount: u.messageCount,
            avatar: u.avatar
          })) || [],
          channelActivity: (data.channelActivity || []).map((ch: any) => ({
            id: ch.id || ch._id,
            name: channelMap.get(ch.id || ch._id) || ch.name || `channel-${(ch.id || ch._id || '').slice(0, 6)}`,
            messageCount: ch.messageCount || 0,
            lastActivity: 'Active',
          })),
          messagesPerDay: data.messagesPerDay || [],
          peakHours: data.peakHours || [],
          retention: data.retention || { day1: 0, day7: 0, day30: 0 },
          lurkers: data.lurkers || 0,
          activeCount: data.activeCount || 0,
          totalMembers: data.totalMembers || 0,
          deadChannels: [] as any[]
        };

        // Post-processing for dead channels with names
        transformedData.deadChannels = transformedData.channelActivity.filter((ch: any) => ch.messageCount < 5);
        
        setStats(transformedData);
      }
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  const loadHealthReport = useCallback(async (guildId: string) => {
    setHealthLoading(true);
    try {
      const data = await fetchHealthReport(guildId, 7);
      setHealthReport(data?.report || null);
      setHealthSettings(data?.settings || {
        weeklyHealthReportEnabled: false,
        weeklyReportDmUserId: '',
        weeklyReportDayOfWeek: 1,
        weeklyReportHourUtc: 15,
        lastWeeklyReportSentAt: null,
      });
    } catch (error) {
      console.error('Failed to load health report:', error);
      setHealthReport(null);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  const handleSendHealthReport = async () => {
    if (!selectedGuildId) return;
    setSendingReport(true);
    try {
      await sendHealthReportNow(selectedGuildId, { days: 7 });
      toast.success('Weekly health report sent via DM');
      await loadHealthReport(selectedGuildId);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to send health report');
    } finally {
      setSendingReport(false);
    }
  };

  const handleToggleAutoDm = async (enabled: boolean) => {
    if (!selectedGuildId) return;
    const prev = healthSettings;
    setHealthSettings((current: any) => ({ ...(current || {}), weeklyHealthReportEnabled: enabled }));
    setSavingHealthSettings(true);
    try {
      const updated = await updateHealthReportSettings(selectedGuildId, {
        weeklyHealthReportEnabled: enabled,
        weeklyReportDmUserId: (prev?.weeklyReportDmUserId || '').trim() || null,
        weeklyReportDayOfWeek: Number(prev?.weeklyReportDayOfWeek ?? 1),
        weeklyReportHourUtc: Number(prev?.weeklyReportHourUtc ?? 15),
      });
      setHealthSettings(updated);
      toast.success(enabled ? 'Weekly Auto DM enabled' : 'Weekly Auto DM disabled');
    } catch (error: any) {
      setHealthSettings(prev);
      toast.error(error?.response?.data?.error || 'Could not update Weekly Auto DM');
    } finally {
      setSavingHealthSettings(false);
    }
  };

  const handleSaveHealthSettings = async () => {
    if (!selectedGuildId || !healthSettings) return;
    setSavingHealthSettings(true);
    try {
      const updated = await updateHealthReportSettings(selectedGuildId, {
        weeklyHealthReportEnabled: !!healthSettings.weeklyHealthReportEnabled,
        weeklyReportDmUserId: healthSettings.weeklyReportDmUserId || null,
        weeklyReportDayOfWeek: Number(healthSettings.weeklyReportDayOfWeek),
        weeklyReportHourUtc: Number(healthSettings.weeklyReportHourUtc),
      });
      setHealthSettings(updated);
      toast.success('Health report schedule updated');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not update health report settings');
    } finally {
      setSavingHealthSettings(false);
    }
  };

  useEffect(() => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (savedGuildId) {
      setSelectedGuildId(savedGuildId);
      loadAnalytics(savedGuildId);
      loadHealthReport(savedGuildId);
    } else {
      setLoading(false);
      setHealthLoading(false);
    }
    
    // Listen for guild changes
    const handleGuildChange = (e: any) => {
      const guildId = e.detail?.guildId;
      if (guildId) {
        setSelectedGuildId(guildId);
        loadAnalytics(guildId);
        loadHealthReport(guildId);
      }
    };
    
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadAnalytics, loadHealthReport]);

  useEffect(() => {
    if (selectedGuildId) {
      loadAnalytics(selectedGuildId);
    }
  }, [timeRange, selectedGuildId, loadAnalytics]);

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Analyzing server data..." />
      </DashboardLayout>
    );
  }

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-96 text-center">
          <BarChart3 className="w-20 h-20 text-indigo-500 mb-6" />
          <h2 className="text-2xl font-bold mb-3">Select a Server</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Select a server to view analytics.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  const churnRisk = healthReport?.churnRisk;
  const churnRiskTone =
    churnRisk?.level === 'high'
      ? 'text-red-300 border-red-500/30 bg-red-500/10'
      : churnRisk?.level === 'medium'
        ? 'text-amber-300 border-amber-500/30 bg-amber-500/10'
        : 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10';

  return (
    <DashboardLayout>
      <Head>
        <title>Analytics - Saya</title>
      </Head>

      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2 dark:text-white">Server Analytics</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
              Deep insights into your community health and engagement.
            </p>
          </div>
          <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700 shadow-sm overflow-x-auto">
            {['24h', '7d', '30d', '90d'].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  timeRange === range
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
          <div className="xl:col-span-2 bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-lg sm:text-xl font-bold dark:text-white">Weekly Server Health Report</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Churn risk, dead channels, top contributors, and action recommendations.
                </p>
              </div>
              {healthLoading ? (
                <div className="text-xs text-gray-500 dark:text-gray-400">Loading report...</div>
              ) : (
                <span className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold uppercase ${churnRiskTone}`}>
                  {churnRisk?.level || 'low'} risk • {churnRisk?.score ?? 0}/100
                </span>
              )}
            </div>

            {!healthLoading && healthReport && (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Risk Drivers</div>
                  <div className="space-y-2">
                    {(healthReport?.churnRisk?.drivers || []).length > 0 ? (
                      (healthReport?.churnRisk?.drivers || []).map((driver: string, idx: number) => (
                        <div key={idx} className="text-sm text-gray-700 dark:text-gray-200 flex items-start gap-2">
                          <ShieldAlert className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                          <span>{driver}</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-emerald-600 dark:text-emerald-400 flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>No major risk drivers detected.</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Suggested Actions</div>
                  <div className="space-y-2">
                    {(healthReport?.suggestions || []).slice(0, 4).map((action: string, idx: number) => (
                      <div key={idx} className="text-sm text-gray-700 dark:text-gray-200 flex items-start gap-2">
                        <TrendingUp className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                        <span>{action}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">Top Contributors (Weekly)</div>
                    <div className="space-y-1.5">
                      {(healthReport?.topContributors || []).slice(0, 3).map((user: any) => (
                        <div key={user.userId} className="text-sm text-gray-700 dark:text-gray-200 flex items-center justify-between gap-3">
                          <span>{user.username}</span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700">
                            {user.messages} msgs
                          </span>
                        </div>
                      ))}
                      {(!healthReport?.topContributors || healthReport.topContributors.length === 0) && (
                        <div className="text-sm text-gray-500 dark:text-gray-400">No contributor data for this week.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold dark:text-white">Report Delivery</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Schedule weekly DMs and trigger an instant report.
              </p>
            </div>

            <label className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm cursor-pointer">
              <span className="text-gray-700 dark:text-gray-200">Weekly Auto DM</span>
              <input
                type="checkbox"
                checked={!!healthSettings?.weeklyHealthReportEnabled}
                disabled={savingHealthSettings}
                onChange={(e) => handleToggleAutoDm(e.target.checked)}
              />
            </label>

            <div>
              <label className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">DM User ID (optional)</label>
              <input
                value={healthSettings?.weeklyReportDmUserId || ''}
                onChange={(e) => setHealthSettings((prev: any) => ({ ...(prev || {}), weeklyReportDmUserId: e.target.value }))}
                placeholder="Default: server owner"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Day (UTC)</label>
                <select
                  value={healthSettings?.weeklyReportDayOfWeek ?? 1}
                  onChange={(e) => setHealthSettings((prev: any) => ({ ...(prev || {}), weeklyReportDayOfWeek: Number(e.target.value) }))}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm dark:text-white"
                >
                  <option value={0}>Sunday</option>
                  <option value={1}>Monday</option>
                  <option value={2}>Tuesday</option>
                  <option value={3}>Wednesday</option>
                  <option value={4}>Thursday</option>
                  <option value={5}>Friday</option>
                  <option value={6}>Saturday</option>
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Hour (UTC)</label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={healthSettings?.weeklyReportHourUtc ?? 15}
                  onChange={(e) => setHealthSettings((prev: any) => ({ ...(prev || {}), weeklyReportHourUtc: Number(e.target.value || 0) }))}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm dark:text-white"
                />
              </div>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-400">
              Last sent: {healthSettings?.lastWeeklyReportSentAt ? new Date(healthSettings.lastWeeklyReportSentAt).toLocaleString() : 'Never'}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleSaveHealthSettings}
                disabled={savingHealthSettings}
                className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold disabled:opacity-50"
              >
                {savingHealthSettings ? 'Saving...' : 'Save Schedule'}
              </button>
              <button
                onClick={handleSendHealthReport}
                disabled={sendingReport}
                className="px-3 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {sendingReport ? 'Sending...' : 'Send Now'}
              </button>
            </div>
          </div>
        </div>

        {/* Retention & Health */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
           <StatsCard
            title="Day 1 Retention"
            value={`${Math.round(stats?.retention?.day1 || 0)}%`}
            icon={Users}
            color="blue"
          />
           <StatsCard
            title="Day 7 Retention"
            value={`${Math.round(stats?.retention?.day7 || 0)}%`}
            icon={TrendingUp}
            color="purple"
          />
           <StatsCard
            title="Active Members"
            value={stats?.activeCount?.toLocaleString() || '0'}
            icon={MessageSquare}
            trend={stats?.totalMembers ? `${Math.round(((stats?.activeCount || 0) / stats.totalMembers) * 100)}% of total` : undefined}
            trendUp={true}
            color="green"
          />
           <StatsCard
            title="Lurkers"
            value={stats?.lurkers?.toLocaleString() || '0'}
            icon={UserMinus}
            color="orange"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2">
            <ActivityChart data={stats?.messagesPerDay || []} />
          </div>
          <div>
            <TopUsers users={stats?.activeUsers || []} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <ChannelActivity channels={stats?.channelActivity || []} />
          
          {/* Peak Hours & Dead Channels */}
          <div className="space-y-4 sm:space-y-6">
             <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-lg font-bold mb-4 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-500" />
                  Peak Activity Hours
                </h3>
                <div className="h-48 flex items-end gap-1 pb-2">
                  {Array.from({ length: 24 }).map((_, i) => {
                    const hourData = stats?.peakHours?.find((h: any) => h.hour === i);
                    const count = hourData ? hourData.count : 0;
                    const max = Math.max(...(stats?.peakHours?.map((h: any) => h.count) || [1]));
                    const height = max > 0 ? (count / max) * 100 : 0;
                    
                    return (
                      <div key={i} className="flex-1 flex flex-col justify-end group relative h-full">
                        <div 
                          className="bg-indigo-200 dark:bg-indigo-900/50 hover:bg-indigo-500 transition-all rounded-t-sm"
                          style={{ height: `${height}%` }}
                        ></div>
                        <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded pointer-events-none z-10 whitespace-nowrap">
                          {i}:00 - {count} msgs
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs text-gray-400 border-t border-gray-100 dark:border-gray-700 pt-2">
                  <span>00:00</span>
                  <span>06:00</span>
                  <span>12:00</span>
                  <span>18:00</span>
                  <span>23:00</span>
                </div>
             </div>

             <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-lg font-bold mb-4 dark:text-white flex items-center gap-2">
                  <Hash className="w-5 h-5 text-red-500" />
                  Dead Channels (Bottom 5)
                </h3>
                <div className="space-y-3">
                  {stats?.deadChannels?.slice(0, 5).map((ch: any) => (
                    <div key={ch.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors">
                      <span className="font-medium text-gray-700 dark:text-gray-300">#{ch.name}</span>
                      <span className="text-xs font-semibold bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-full">
                        {ch.messageCount} msgs
                      </span>
                    </div>
                  ))}
                  {(!stats?.deadChannels || stats.deadChannels.length === 0) && (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <Hash className="w-8 h-8 mx-auto mb-2 opacity-20" />
                      <p>No dead channels detected!</p>
                    </div>
                  )}
                </div>
             </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
