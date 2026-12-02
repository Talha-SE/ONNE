import { useCallback, useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ExternalLink,
  LineChart,
  Link2,
  Lock,
  Plus,
  Receipt,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  UserPlus,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import {
  addBusinessLinkManualConversion,
  createBusinessCampaign,
  createBusinessLead,
  createBusinessLink,
  createBusinessPayout,
  createCampaignDeliverable,
  fetchBusinessCampaigns,
  fetchBusinessLeads,
  fetchBusinessLinks,
  fetchBusinessOverview,
  fetchBusinessPayouts,
  fetchBusinessReports,
  fetchCampaignDeliverables,
  sendBusinessReportNow,
  updateBusinessCampaign,
  updateBusinessLeadStage,
  updateBusinessLink,
  updateBusinessPayout,
  updateBusinessReportSettings,
  updateCampaignDeliverable,
} from '@/utils/api';

type TabKey = 'overview' | 'pipeline' | 'campaigns' | 'links' | 'payouts' | 'reports';

const TABS: { id: TabKey; label: string; icon: any }[] = [
  { id: 'overview', label: 'Overview', icon: LineChart },
  { id: 'pipeline', label: 'Pipeline', icon: UserPlus },
  { id: 'campaigns', label: 'Campaigns', icon: CalendarClock },
  { id: 'links', label: 'Links', icon: Link2 },
  { id: 'payouts', label: 'Payouts', icon: Receipt },
  { id: 'reports', label: 'Reports', icon: Send },
];

const GUIDED_TUTORIAL_STEPS: {
  tab: TabKey;
  title: string;
  summary: string;
  fields: { name: string; help: string }[];
  actionTip: string;
}[] = [
  {
    tab: 'overview',
    title: 'Step 1: Overview & KPIs',
    summary: 'Your live command center. It summarizes sponsor deal value, upcoming deliverables, tracked link performance, and your plan limits.',
    fields: [
      { name: 'Pipeline Value & Deals This Week', help: 'Total estimated USD value of open/active sponsor leads and deals with upcoming deadlines.' },
      { name: 'Attribution Snapshot', help: 'Real-time clicks, conversions, conversion rate, and estimated revenue from your tracked links.' },
      { name: 'Quota Usage', help: 'Shows how many leads, tracking links, and active campaigns you have used on your current plan.' },
    ],
    actionTip: 'Use Overview to check server sponsorship health at a glance, then jump to Pipeline to add your first brand.',
  },
  {
    tab: 'pipeline',
    title: 'Step 2: Sponsor Pipeline (CRM)',
    summary: 'Track brands and sponsors from first contact to signed deal and renewal.',
    fields: [
      { name: 'Brand Name', help: 'The company or sponsor name (e.g. "HyperX" or "NordVPN").' },
      { name: 'Source', help: 'Where the lead came from: Inbound (they messaged you), Outbound (you pitched them), Referral, or Repeat.' },
      { name: 'Est. Deal Value ($)', help: 'Expected sponsorship payout in USD—updates your Pipeline Value KPI automatically.' },
      { name: 'Next Action Date', help: 'Reminder date for your next follow-up or contract check-in.' },
    ],
    actionTip: 'Add a brand lead, then use the stage dropdown on the card (Lead -> Negotiating -> Active -> Renewal) as the deal progresses.',
  },
  {
    tab: 'campaigns',
    title: 'Step 3: Campaigns & Deliverables',
    summary: 'Once a sponsor deal is active, create a Campaign and attach the exact posts or announcements you promised to deliver.',
    fields: [
      { name: 'Campaign Name', help: 'Title of the sponsorship run (e.g. "May Discord Launch").' },
      { name: 'Sponsor Lead', help: 'Optionally link this campaign to a brand from your Pipeline.' },
      { name: 'Budget ($) & Goals', help: 'Agreed campaign budget and target outcome (e.g. "500 clicks, 20 signups").' },
      { name: 'Deliverables (Expandable)', help: 'Click a campaign to add tasks (Announcement, Event, Pin, Custom) with due dates and mark them Completed when posted.' },
    ],
    actionTip: 'Create a campaign, click "Manage Deliverables", and add each promised Discord post with its due date.',
  },
  {
    tab: 'links',
    title: 'Step 4: Attribution Links',
    summary: 'Generate tracked short links to prove to sponsors how many clicks and conversions your Discord community drove.',
    fields: [
      { name: 'Destination URL', help: 'The sponsor landing page URL where members will be redirected (must start with https://).' },
      { name: 'CTA Label', help: 'Friendly name for the link (e.g. "Try Sponsor Free").' },
      { name: 'Campaign (Optional)', help: 'Connects link clicks and conversions directly to a specific campaign.' },
      { name: 'Manual Conversion (+1)', help: 'Record a confirmed signup/sale if the sponsor reports conversions offline.' },
    ],
    actionTip: 'Create a link, copy the generated tracking URL, and paste it into your Discord announcement.',
  },
  {
    tab: 'payouts',
    title: 'Step 5: Payouts & Revenue Ops',
    summary: 'Track money owed to creators, moderators, or affiliates from sponsor revenue.',
    fields: [
      { name: 'Recipient Label', help: 'Name or Discord handle of the person getting paid (e.g. "Alex (Community Lead)").' },
      { name: 'Amount & Currency', help: 'Payout amount and currency (USD, EUR, etc.).' },
      { name: 'Payout Method', help: 'How you will pay them (PayPal, Stripe, Wise, Crypto, or Manual).' },
      { name: 'Period Month', help: 'Billing month in YYYY-MM format (e.g. "2026-12") for clean bookkeeping.' },
    ],
    actionTip: 'Log payouts as Pending, then mark them Approved and Paid once the transfer is sent.',
  },
  {
    tab: 'reports',
    title: 'Step 6: Weekly Reports',
    summary: 'Automatically DM a weekly business summary (pipeline, deliverables, clicks, and payouts) to yourself or a partner.',
    fields: [
      { name: 'Weekly Auto DM', help: 'Toggle automatic weekly DM delivery on or off for this server.' },
      { name: 'DM User ID (Optional)', help: 'Discord User ID to receive the report (leave blank to DM the server owner).' },
      { name: 'Day (UTC) & Hour (UTC)', help: 'Exact day of the week and UTC hour when Saya sends the weekly summary.' },
      { name: 'Send Now', help: 'Instantly test and deliver a business report DM right now.' },
    ],
    actionTip: 'Set your preferred UTC day/hour, click Save Schedule, and hit Send Now to preview the DM in Discord.',
  },
];

function formatDate(value?: string | null) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Not set';
  return date.toLocaleString();
}

function stageTone(stage: string) {
  switch (String(stage || '').toLowerCase()) {
    case 'active':
      return 'bg-emerald-500/10 border-emerald-400/30 text-emerald-700 dark:text-emerald-300';
    case 'negotiating':
    case 'renewal':
      return 'bg-blue-500/10 border-blue-400/30 text-blue-700 dark:text-blue-300';
    case 'lost':
    case 'cancelled':
      return 'bg-red-500/10 border-red-400/30 text-red-700 dark:text-red-300';
    case 'delivered':
    case 'approved':
    case 'completed':
      return 'bg-violet-500/10 border-violet-400/30 text-violet-700 dark:text-violet-300';
    default:
      return 'bg-slate-500/10 border-slate-400/30 text-slate-700 dark:text-slate-300';
  }
}

export default function BusinessPage() {
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [submitting, setSubmitting] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [tutorialEnabled, setTutorialEnabled] = useState(false);
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);

  const [overviewPayload, setOverviewPayload] = useState<any>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [payoutRows, setPayoutRows] = useState<any[]>([]);
  const [payoutSummary, setPayoutSummary] = useState<any>(null);
  const [payoutLocked, setPayoutLocked] = useState(false);
  const [reports, setReports] = useState<any[]>([]);
  const [deliverablesByCampaign, setDeliverablesByCampaign] = useState<Record<string, any[]>>({});
  const [openCampaignId, setOpenCampaignId] = useState<string | null>(null);

  const [leadForm, setLeadForm] = useState({
    brandName: '',
    source: 'inbound',
    dealValueEstimate: '',
    nextActionAt: '',
  });
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    sponsorLeadId: '',
    status: 'planning',
    budget: '',
    goals: '',
  });
  const [deliverableForm, setDeliverableForm] = useState({
    title: '',
    type: 'announcement',
    dueAt: '',
    description: '',
  });
  const [linkForm, setLinkForm] = useState({
    destinationUrl: '',
    ctaLabel: '',
    campaignId: '',
    channelId: '',
  });
  const [payoutForm, setPayoutForm] = useState({
    recipientLabel: '',
    amount: '',
    currency: 'USD',
    payoutMethod: 'paypal',
    periodMonth: '',
  });
  const [reportSettings, setReportSettings] = useState({
    weeklyReportEnabled: true,
    weeklyReportDmUserId: '',
    weeklyReportDayOfWeek: 1,
    weeklyReportHourUtc: 15,
  });

  const { access, startTrial, refresh: refreshGate } = useFeatureGate('creator_business', selectedGuildId);

  const syncGuild = useCallback(() => {
    if (typeof window === 'undefined') return;
    setSelectedGuildId(localStorage.getItem('saya_selected_guild'));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncTutorial = () => {
      setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') === 'true');
    };
    syncTutorial();
    window.addEventListener('tutorialModeChanged', syncTutorial);
    return () => window.removeEventListener('tutorialModeChanged', syncTutorial);
  }, []);

  const toggleTutorial = () => {
    const next = !tutorialEnabled;
    setTutorialEnabled(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('saya_tutorial_enabled', String(next));
      window.dispatchEvent(new Event('tutorialModeChanged'));
    }
  };

  const goToTutorialStep = (index: number) => {
    const bounded = Math.max(0, Math.min(GUIDED_TUTORIAL_STEPS.length - 1, index));
    setTutorialStepIndex(bounded);
    setActiveTab(GUIDED_TUTORIAL_STEPS[bounded].tab);
  };

  const loadOverviewAndCore = useCallback(async (guildId: string, silent = false) => {
    if (silent) setRefreshing(true);
    if (!silent) setLoading(true);
    try {
      const [overview, leadsData, campaignsData, linksData, reportsData] = await Promise.all([
        fetchBusinessOverview(guildId),
        fetchBusinessLeads(guildId),
        fetchBusinessCampaigns(guildId),
        fetchBusinessLinks(guildId),
        fetchBusinessReports(guildId).catch(() => ({ rows: [] })),
      ]);

      setOverviewPayload(overview);
      setLeads(leadsData?.rows || []);
      setCampaigns(campaignsData?.rows || []);
      setLinks(linksData?.rows || []);
      setReports(reportsData?.rows || []);
      setReportSettings({
        weeklyReportEnabled: !!overview?.reportSettings?.weeklyReportEnabled,
        weeklyReportDmUserId: overview?.reportSettings?.weeklyReportDmUserId || '',
        weeklyReportDayOfWeek: Number(overview?.reportSettings?.weeklyReportDayOfWeek ?? 1),
        weeklyReportHourUtc: Number(overview?.reportSettings?.weeklyReportHourUtc ?? 15),
      });

      try {
        const payoutsData = await fetchBusinessPayouts(guildId);
        setPayoutRows(payoutsData?.rows || []);
        setPayoutSummary(payoutsData?.summary || null);
        setPayoutLocked(false);
      } catch (error: any) {
        if (error?.response?.data?.code === 'PAYOUTS_LOCKED') {
          setPayoutRows([]);
          setPayoutSummary(null);
          setPayoutLocked(true);
        } else {
          throw error;
        }
      }
    } catch (error: any) {
      console.error('Failed to load business hub:', error);
      toast.error(error?.response?.data?.error || 'Failed to load creator business hub');
    } finally {
      if (silent) setRefreshing(false);
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncGuild();
    window.addEventListener('guildChanged', syncGuild);
    return () => window.removeEventListener('guildChanged', syncGuild);
  }, [syncGuild]);

  useEffect(() => {
    if (!selectedGuildId) {
      setLoading(false);
      return;
    }
    loadOverviewAndCore(selectedGuildId);
  }, [selectedGuildId, loadOverviewAndCore]);

  const kpis = overviewPayload?.overview?.kpis || {};
  const usage = overviewPayload?.overview?.usage || {};
  const limits = usage?.limits || {};
  const reportHistory = overviewPayload?.overview?.reportHistory || reports;
  const topLinks = overviewPayload?.overview?.topLinks || [];
  const isFeatureLocked = access && !access.allowed;

  const shortBaseUrl = useMemo(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
    return apiUrl.replace(/\/$/, '');
  }, []);

  const refreshAll = async () => {
    if (!selectedGuildId) return;
    await loadOverviewAndCore(selectedGuildId, true);
  };

  const handleStartTrial = async () => {
    if (!selectedGuildId) return;
    try {
      await startTrial();
      await refreshGate();
      await refreshAll();
      toast.success('Creator Business trial started');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not start trial');
    }
  };

  const handleCreateLead = async () => {
    if (!selectedGuildId) return;
    if (!leadForm.brandName.trim()) {
      toast.error('Brand name is required');
      return;
    }
    setSubmitting(true);
    try {
      await createBusinessLead(selectedGuildId, {
        brandName: leadForm.brandName,
        source: leadForm.source,
        dealValueEstimate: Number(leadForm.dealValueEstimate || 0),
        nextActionAt: leadForm.nextActionAt || null,
      });
      setLeadForm({ brandName: '', source: 'inbound', dealValueEstimate: '', nextActionAt: '' });
      toast.success('Lead added');
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not create lead');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeadStageChange = async (leadId: string, stage: string) => {
    if (!selectedGuildId) return;
    try {
      await updateBusinessLeadStage(selectedGuildId, leadId, stage);
      setLeads((prev) => prev.map((lead) => (lead._id === leadId ? { ...lead, stage } : lead)));
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not update stage');
    }
  };

  const handleCreateCampaign = async () => {
    if (!selectedGuildId) return;
    if (!campaignForm.name.trim()) {
      toast.error('Campaign name is required');
      return;
    }
    setSubmitting(true);
    try {
      await createBusinessCampaign(selectedGuildId, {
        name: campaignForm.name,
        sponsorLeadId: campaignForm.sponsorLeadId || null,
        status: campaignForm.status,
        budget: Number(campaignForm.budget || 0),
        goals: campaignForm.goals || '',
      });
      setCampaignForm({ name: '', sponsorLeadId: '', status: 'planning', budget: '', goals: '' });
      toast.success('Campaign created');
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not create campaign');
    } finally {
      setSubmitting(false);
    }
  };

  const loadDeliverables = async (campaignId: string) => {
    if (!selectedGuildId) return;
    try {
      const data = await fetchCampaignDeliverables(selectedGuildId, campaignId);
      setDeliverablesByCampaign((prev) => ({ ...prev, [campaignId]: data?.rows || [] }));
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to load deliverables');
    }
  };

  const handleOpenCampaign = async (campaignId: string) => {
    const nextId = openCampaignId === campaignId ? null : campaignId;
    setOpenCampaignId(nextId);
    if (nextId && !deliverablesByCampaign[nextId]) {
      await loadDeliverables(nextId);
    }
  };

  const handleCreateDeliverable = async () => {
    if (!selectedGuildId || !openCampaignId) return;
    if (!deliverableForm.title.trim() || !deliverableForm.dueAt) {
      toast.error('Deliverable title and due date are required');
      return;
    }

    setSubmitting(true);
    try {
      await createCampaignDeliverable(selectedGuildId, openCampaignId, {
        title: deliverableForm.title,
        type: deliverableForm.type,
        dueAt: deliverableForm.dueAt,
        description: deliverableForm.description,
      });
      setDeliverableForm({ title: '', type: 'announcement', dueAt: '', description: '' });
      toast.success('Deliverable added');
      await loadDeliverables(openCampaignId);
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to add deliverable');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliverableStatus = async (deliverableId: string, status: string) => {
    if (!selectedGuildId || !openCampaignId) return;
    try {
      await updateCampaignDeliverable(selectedGuildId, deliverableId, { status });
      await loadDeliverables(openCampaignId);
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not update deliverable');
    }
  };

  const handleCreateLink = async () => {
    if (!selectedGuildId) return;
    if (!linkForm.destinationUrl.trim()) {
      toast.error('Destination URL is required');
      return;
    }
    setSubmitting(true);
    try {
      await createBusinessLink(selectedGuildId, {
        destinationUrl: linkForm.destinationUrl,
        ctaLabel: linkForm.ctaLabel,
        campaignId: linkForm.campaignId || null,
        channelId: linkForm.channelId || null,
      });
      setLinkForm({ destinationUrl: '', ctaLabel: '', campaignId: '', channelId: '' });
      toast.success('Business link created');
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not create business link');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLinkToggle = async (link: any) => {
    if (!selectedGuildId) return;
    try {
      await updateBusinessLink(selectedGuildId, link._id, { isActive: !link.isActive });
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not update link');
    }
  };

  const handleAddQuickConversion = async (linkId: string) => {
    if (!selectedGuildId) return;
    try {
      await addBusinessLinkManualConversion(selectedGuildId, linkId, { conversions: 1 });
      toast.success('Manual conversion added');
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to add conversion');
    }
  };

  const handleCreatePayout = async () => {
    if (!selectedGuildId) return;
    if (!payoutForm.recipientLabel.trim() || !payoutForm.amount) {
      toast.error('Recipient and amount are required');
      return;
    }
    setSubmitting(true);
    try {
      await createBusinessPayout(selectedGuildId, {
        recipientLabel: payoutForm.recipientLabel,
        amount: Number(payoutForm.amount || 0),
        currency: payoutForm.currency || 'USD',
        payoutMethod: payoutForm.payoutMethod,
        periodMonth: payoutForm.periodMonth || undefined,
      });
      setPayoutForm({
        recipientLabel: '',
        amount: '',
        currency: 'USD',
        payoutMethod: 'paypal',
        periodMonth: '',
      });
      toast.success('Payout entry added');
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not create payout entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayoutStatus = async (entryId: string, status: string) => {
    if (!selectedGuildId) return;
    try {
      await updateBusinessPayout(selectedGuildId, entryId, { status });
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not update payout');
    }
  };

  const handleSaveReportSettings = async () => {
    if (!selectedGuildId) return;
    setSavingSettings(true);
    try {
      await updateBusinessReportSettings(selectedGuildId, {
        weeklyReportEnabled: !!reportSettings.weeklyReportEnabled,
        weeklyReportDmUserId: reportSettings.weeklyReportDmUserId || null,
        weeklyReportDayOfWeek: Number(reportSettings.weeklyReportDayOfWeek),
        weeklyReportHourUtc: Number(reportSettings.weeklyReportHourUtc),
      });
      toast.success('Report settings updated');
      await refreshAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Could not save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSendReportNow = async () => {
    if (!selectedGuildId) return;
    setSendingReport(true);
    try {
      await sendBusinessReportNow(selectedGuildId);
      toast.success('Business report sent via DM');
      await refreshAll();
    } catch (error: any) {
      const nextAt = error?.response?.data?.details?.nextAllowedAt;
      toast.error(nextAt ? `Report cadence limit. Next send at ${formatDate(nextAt)}.` : (error?.response?.data?.error || 'Could not send report'));
    } finally {
      setSendingReport(false);
    }
  };

  const tierLabel = overviewPayload?.access?.tier || overviewPayload?.access?.plan || 'free';

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading creator business hub..." />
      </DashboardLayout>
    );
  }

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="rounded-3xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-600 dark:border-white/10 dark:text-gray-300">
          Select a server from the sidebar to open Creator Business Hub.
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Creator Business - Saya</title>
      </Head>
      <div className="space-y-5">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/20 via-cyan-500/15 to-blue-500/20 p-5 sm:p-7"
        >
          <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="absolute -left-14 -bottom-20 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="flex items-center gap-2 text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">
                <Briefcase className="h-8 w-8 text-emerald-500" />
                Creator Business Hub
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={toggleTutorial}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    tutorialEnabled
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                      : 'border-white/20 bg-white/50 text-gray-700 hover:bg-white/80 dark:bg-white/10 dark:text-gray-200 dark:hover:bg-white/20'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {tutorialEnabled ? 'Tutorial: On' : 'Guided Tutorial'}
                </button>
                <button
                  onClick={refreshAll}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/50 px-3 py-2 text-xs font-bold text-gray-700 transition hover:bg-white/80 dark:bg-white/10 dark:text-gray-200 dark:hover:bg-white/20"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>
            <p className="mt-2 max-w-3xl text-sm text-gray-700 dark:text-gray-300 sm:text-base">
              Manage sponsors, campaign delivery, attribution links, and payout ops in one mobile-first workspace.
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Tier: {String(tierLabel).toUpperCase()}
            </div>
          </div>
        </motion.section>

        {isFeatureLocked && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-200">
                  <Lock className="h-4 w-4" />
                  Starter unlock gives full Creator Business workflow
                </p>
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  You can still use limited free mode in this view. Start trial to unlock starter limits now.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleStartTrial}
                  className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
                >
                  Start 24h Trial
                </button>
                <Link href={access?.pricingPath || '/pricing'} className="rounded-xl border border-amber-500/40 bg-white/70 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-white dark:bg-white/10 dark:text-amber-200">
                  View Pricing
                </Link>
              </div>
            </div>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Pipeline Value</p>
            <p className="mt-2 text-xl font-black text-gray-900 dark:text-white">${Number(kpis.pipelineValueEstimate || 0).toFixed(2)}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Deals This Week</p>
            <p className="mt-2 text-xl font-black text-gray-900 dark:text-white">{kpis.dealsClosingThisWeek || 0}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Deliverables Due</p>
            <p className="mt-2 text-xl font-black text-gray-900 dark:text-white">{kpis.deliverablesDue || 0}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Renewal Risk</p>
            <p className="mt-2 text-xl font-black text-gray-900 dark:text-white">{kpis.renewalRiskCount || 0}</p>
          </div>
        </section>

        <section className="sticky top-20 z-10 -mx-3 overflow-x-auto px-3 pb-1">
          <div className="inline-flex min-w-full gap-2 rounded-2xl border border-gray-200 bg-white/80 p-1 dark:border-white/10 dark:bg-[#091224]/80">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    const matchedIdx = GUIDED_TUTORIAL_STEPS.findIndex((s) => s.tab === tab.id);
                    if (matchedIdx !== -1) setTutorialStepIndex(matchedIdx);
                  }}
                  className={`inline-flex min-w-[120px] flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold uppercase tracking-wide transition ${
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {tutorialEnabled && (() => {
          const step = GUIDED_TUTORIAL_STEPS[tutorialStepIndex] || GUIDED_TUTORIAL_STEPS[0];
          return (
            <section className="rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <BookOpen className="h-4 w-4" />
                    Guided Walkthrough ({tutorialStepIndex + 1} / {GUIDED_TUTORIAL_STEPS.length})
                  </div>
                  <h2 className="mt-1 text-lg font-black text-gray-900 dark:text-white">{step.title}</h2>
                  <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{step.summary}</p>
                </div>
                <button
                  onClick={toggleTutorial}
                  title="Turn off tutorial"
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-white/60 px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-white dark:bg-white/10 dark:text-gray-200"
                >
                  <X className="h-3.5 w-3.5" />
                  Hide Tutorial
                </button>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {step.fields.map((field) => (
                  <div
                    key={field.name}
                    className="rounded-2xl border border-emerald-500/20 bg-white/75 p-3 dark:bg-[#0b1526]/70"
                  >
                    <p className="text-xs font-black text-emerald-700 dark:text-emerald-300">{field.name}</p>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{field.help}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-500/20 pt-3">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                  <span className="font-black text-emerald-700 dark:text-emerald-300">Try next: </span>
                  {step.actionTip}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => goToTutorialStep(tutorialStepIndex - 1)}
                    disabled={tutorialStepIndex === 0}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-white/70 px-3 py-1.5 text-xs font-bold text-gray-700 disabled:opacity-40 dark:bg-white/10 dark:text-gray-200"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    onClick={() => goToTutorialStep(tutorialStepIndex + 1)}
                    disabled={tutorialStepIndex === GUIDED_TUTORIAL_STEPS.length - 1}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
                  >
                    Next Step
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>
          );
        })()}

        {activeTab === 'overview' && (
          <section className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
                <h2 className="text-lg font-black text-gray-900 dark:text-white">Attribution Snapshot</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-[11px] uppercase text-gray-500">Clicks</p>
                    <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">{kpis.totalClicks || 0}</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-[11px] uppercase text-gray-500">Conversions</p>
                    <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">{kpis.totalConversions || 0}</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-[11px] uppercase text-gray-500">Conversion Rate</p>
                    <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">{kpis.linkConversionRatePct || 0}%</p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-[11px] uppercase text-gray-500">Est. Revenue</p>
                    <p className="mt-1 text-lg font-black text-gray-900 dark:text-white">${Number(kpis.estimatedRevenue || 0).toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
                <h2 className="text-lg font-black text-gray-900 dark:text-white">Quota Usage</h2>
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Leads this month</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {usage.leadsUsedThisMonth || 0} / {limits.leadsPerMonth == null ? 'Unlimited' : limits.leadsPerMonth}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Active links</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {usage.linksUsed || 0} / {limits.links == null ? 'Unlimited' : limits.links}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-xs font-bold text-gray-600 dark:text-gray-300">Active campaigns</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {usage.activeCampaignsUsed || 0} / {limits.activeCampaigns == null ? 'Unlimited' : limits.activeCampaigns}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">Top Converting Links</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {(topLinks || []).map((link: any) => (
                  <div key={link.id || link._id} className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{link.ctaLabel || link.code}</p>
                    <p className="mt-1 text-xs text-gray-500">{shortBaseUrl ? `${shortBaseUrl}/go/${link.code}` : `/go/${link.code}`}</p>
                    <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                      {link.clicksTotal || 0} clicks | {link.manualConversions || 0} conversions | ${Number(link.estimatedRevenue || 0).toFixed(2)}
                    </p>
                  </div>
                ))}
                {(!topLinks || topLinks.length === 0) && (
                  <p className="text-sm text-gray-500">No link data yet. Create campaign links in the Links tab.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'pipeline' && (
          <section className="space-y-4">
            <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">Add Sponsor Lead</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={leadForm.brandName}
                  onChange={(e) => setLeadForm((prev) => ({ ...prev, brandName: e.target.value }))}
                  placeholder="Brand name"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
                <select
                  value={leadForm.source}
                  onChange={(e) => setLeadForm((prev) => ({ ...prev, source: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <option value="inbound">Inbound</option>
                  <option value="outbound">Outbound</option>
                  <option value="referral">Referral</option>
                  <option value="discord">Discord</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="number"
                  value={leadForm.dealValueEstimate}
                  onChange={(e) => setLeadForm((prev) => ({ ...prev, dealValueEstimate: e.target.value }))}
                  placeholder="Deal estimate (USD)"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
                <input
                  type="datetime-local"
                  value={leadForm.nextActionAt}
                  onChange={(e) => setLeadForm((prev) => ({ ...prev, nextActionAt: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
              </div>
              <button
                onClick={handleCreateLead}
                disabled={submitting}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Add Lead
              </button>
            </div>

            <div className="grid gap-3">
              {leads.map((lead) => (
                <div key={lead._id} className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-gray-900 dark:text-white">{lead.brandName}</p>
                      <p className="text-xs text-gray-500">{lead.source} | ${Number(lead.dealValueEstimate || 0).toFixed(2)}</p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${stageTone(lead.stage)}`}>
                      {lead.stage}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <select
                      value={lead.stage}
                      onChange={(e) => handleLeadStageChange(lead._id, e.target.value)}
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold dark:border-white/10 dark:bg-white/5"
                    >
                      <option value="new">new</option>
                      <option value="contacted">contacted</option>
                      <option value="negotiating">negotiating</option>
                      <option value="active">active</option>
                      <option value="delivered">delivered</option>
                      <option value="renewal">renewal</option>
                      <option value="lost">lost</option>
                    </select>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 dark:border-white/10 dark:bg-white/5 dark:text-gray-300">
                      <Clock3 className="h-3.5 w-3.5" />
                      Next action: {formatDate(lead.nextActionAt)}
                    </span>
                  </div>
                </div>
              ))}
              {leads.length === 0 && <p className="text-sm text-gray-500">No leads yet. Add your first sponsor lead above.</p>}
            </div>
          </section>
        )}

        {activeTab === 'campaigns' && (
          <section className="space-y-4">
            <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">Create Campaign</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={campaignForm.name}
                  onChange={(e) => setCampaignForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Campaign name"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
                <select
                  value={campaignForm.sponsorLeadId}
                  onChange={(e) => setCampaignForm((prev) => ({ ...prev, sponsorLeadId: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <option value="">No linked lead</option>
                  {leads.map((lead) => (
                    <option key={lead._id} value={lead._id}>{lead.brandName}</option>
                  ))}
                </select>
                <select
                  value={campaignForm.status}
                  onChange={(e) => setCampaignForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <option value="planning">planning</option>
                  <option value="active">active</option>
                  <option value="delivered">delivered</option>
                  <option value="cancelled">cancelled</option>
                </select>
                <input
                  type="number"
                  value={campaignForm.budget}
                  onChange={(e) => setCampaignForm((prev) => ({ ...prev, budget: e.target.value }))}
                  placeholder="Budget (USD)"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
              </div>
              <textarea
                value={campaignForm.goals}
                onChange={(e) => setCampaignForm((prev) => ({ ...prev, goals: e.target.value }))}
                placeholder="Campaign goals"
                className="mt-3 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                rows={3}
              />
              <button
                onClick={handleCreateCampaign}
                disabled={submitting}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Create Campaign
              </button>
            </div>

            <div className="space-y-3">
              {campaigns.map((campaign) => (
                <div key={campaign._id} className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-gray-900 dark:text-white">{campaign.name}</p>
                      <p className="text-xs text-gray-500">Renewal {campaign.renewalProbability || 0}% | Quality {campaign.qualityScore || 0}%</p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${stageTone(campaign.status)}`}>
                      {campaign.status}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleOpenCampaign(campaign._id)}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-white/5 dark:text-gray-200"
                    >
                      {openCampaignId === campaign._id ? 'Hide Deliverables' : 'Manage Deliverables'}
                    </button>
                    <select
                      value={campaign.status}
                      onChange={async (e) => {
                        if (!selectedGuildId) return;
                        try {
                          await updateBusinessCampaign(selectedGuildId, campaign._id, { status: e.target.value });
                          await refreshAll();
                        } catch (error: any) {
                          toast.error(error?.response?.data?.error || 'Could not update campaign');
                        }
                      }}
                      className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold dark:border-white/10 dark:bg-white/5"
                    >
                      <option value="planning">planning</option>
                      <option value="active">active</option>
                      <option value="delivered">delivered</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <span className="text-xs text-gray-500">
                      Deliverables: {campaign.deliverablesSummary?.completed || 0}/{campaign.deliverablesSummary?.total || 0} complete
                    </span>
                  </div>

                  {openCampaignId === campaign._id && (
                    <div className="mt-4 space-y-3 rounded-xl border border-dashed border-gray-300 p-3 dark:border-white/10">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          value={deliverableForm.title}
                          onChange={(e) => setDeliverableForm((prev) => ({ ...prev, title: e.target.value }))}
                          placeholder="Deliverable title"
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                        />
                        <input
                          type="datetime-local"
                          value={deliverableForm.dueAt}
                          onChange={(e) => setDeliverableForm((prev) => ({ ...prev, dueAt: e.target.value }))}
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                        />
                        <select
                          value={deliverableForm.type}
                          onChange={(e) => setDeliverableForm((prev) => ({ ...prev, type: e.target.value }))}
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                        >
                          <option value="announcement">announcement</option>
                          <option value="event">event</option>
                          <option value="pinned_post">pinned_post</option>
                          <option value="recap">recap</option>
                          <option value="video">video</option>
                          <option value="custom">custom</option>
                        </select>
                        <input
                          value={deliverableForm.description}
                          onChange={(e) => setDeliverableForm((prev) => ({ ...prev, description: e.target.value }))}
                          placeholder="Short description"
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                        />
                      </div>
                      <button
                        onClick={handleCreateDeliverable}
                        disabled={submitting}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Deliverable
                      </button>

                      <div className="space-y-2">
                        {(deliverablesByCampaign[campaign._id] || []).map((item) => (
                          <div key={item._id} className="rounded-lg border border-gray-200 bg-white p-2.5 dark:border-white/10 dark:bg-white/5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-gray-900 dark:text-white">{item.title}</p>
                                <p className="text-[11px] text-gray-500">Due {formatDate(item.dueAt)}</p>
                              </div>
                              <select
                                value={item.status}
                                onChange={(e) => handleDeliverableStatus(item._id, e.target.value)}
                                className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] font-semibold dark:border-white/10 dark:bg-white/5"
                              >
                                <option value="pending">pending</option>
                                <option value="in_progress">in_progress</option>
                                <option value="completed">completed</option>
                                <option value="approved">approved</option>
                                <option value="missed">missed</option>
                              </select>
                            </div>
                          </div>
                        ))}
                        {(deliverablesByCampaign[campaign._id] || []).length === 0 && (
                          <p className="text-xs text-gray-500">No deliverables yet for this campaign.</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {campaigns.length === 0 && <p className="text-sm text-gray-500">No campaigns yet. Create your first campaign above.</p>}
            </div>
          </section>
        )}

        {activeTab === 'links' && (
          <section className="space-y-4">
            <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">Create Business Link</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={linkForm.destinationUrl}
                  onChange={(e) => setLinkForm((prev) => ({ ...prev, destinationUrl: e.target.value }))}
                  placeholder="https://example.com/offer"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5 sm:col-span-2"
                />
                <input
                  value={linkForm.ctaLabel}
                  onChange={(e) => setLinkForm((prev) => ({ ...prev, ctaLabel: e.target.value }))}
                  placeholder="CTA label"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
                <select
                  value={linkForm.campaignId}
                  onChange={(e) => setLinkForm((prev) => ({ ...prev, campaignId: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <option value="">No campaign</option>
                  {campaigns.map((campaign) => (
                    <option key={campaign._id} value={campaign._id}>{campaign.name}</option>
                  ))}
                </select>
                <input
                  value={linkForm.channelId}
                  onChange={(e) => setLinkForm((prev) => ({ ...prev, channelId: e.target.value }))}
                  placeholder="Discord channel ID (optional)"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
              </div>
              <button
                onClick={handleCreateLink}
                disabled={submitting}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Create Link
              </button>
            </div>

            <div className="space-y-3">
              {links.map((link) => (
                <div key={link._id} className="rounded-2xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-gray-900 dark:text-white">{link.ctaLabel || link.code}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {shortBaseUrl ? `${shortBaseUrl}/go/${link.code}` : `/go/${link.code}`}
                      </p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase ${link.isActive ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-700 dark:text-emerald-300' : 'bg-slate-500/10 border-slate-400/30 text-slate-700 dark:text-slate-300'}`}>
                      {link.isActive ? 'active' : 'paused'}
                    </span>
                  </div>
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                    {link.clicksTotal || 0} clicks | {link.manualConversions || 0} conversions | ${Number(link.estimatedRevenue || 0).toFixed(2)} revenue
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleLinkToggle(link)}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-white/5 dark:text-gray-200"
                    >
                      {link.isActive ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      onClick={() => handleAddQuickConversion(link._id)}
                      className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      +1 conversion
                    </button>
                    <a
                      href={link.destinationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-400/30 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
                    >
                      Destination <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              ))}
              {links.length === 0 && <p className="text-sm text-gray-500">No links yet. Create your first tracked business link.</p>}
            </div>
          </section>
        )}

        {activeTab === 'payouts' && (
          <section className="space-y-4">
            {payoutLocked ? (
              <div className="rounded-3xl border border-indigo-400/30 bg-indigo-500/10 p-5">
                <p className="text-sm font-bold text-indigo-800 dark:text-indigo-200">Payout ledger is available on Growth and Pro plans.</p>
                <p className="mt-1 text-xs text-indigo-700 dark:text-indigo-300">Upgrade to manage payout approvals and paid-history in Saya.</p>
              </div>
            ) : (
              <>
                <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">Add Payout Entry</h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      value={payoutForm.recipientLabel}
                      onChange={(e) => setPayoutForm((prev) => ({ ...prev, recipientLabel: e.target.value }))}
                      placeholder="Recipient"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                    />
                    <input
                      type="number"
                      value={payoutForm.amount}
                      onChange={(e) => setPayoutForm((prev) => ({ ...prev, amount: e.target.value }))}
                      placeholder="Amount"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                    />
                    <input
                      value={payoutForm.currency}
                      onChange={(e) => setPayoutForm((prev) => ({ ...prev, currency: e.target.value.toUpperCase() }))}
                      placeholder="USD"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                    />
                    <select
                      value={payoutForm.payoutMethod}
                      onChange={(e) => setPayoutForm((prev) => ({ ...prev, payoutMethod: e.target.value }))}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                    >
                      <option value="paypal">paypal</option>
                      <option value="manual_bank">manual_bank</option>
                      <option value="crypto">crypto</option>
                      <option value="other">other</option>
                    </select>
                    <input
                      value={payoutForm.periodMonth}
                      onChange={(e) => setPayoutForm((prev) => ({ ...prev, periodMonth: e.target.value }))}
                      placeholder="YYYY-MM (optional)"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5 sm:col-span-2"
                    />
                  </div>
                  <button
                    onClick={handleCreatePayout}
                    disabled={submitting}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Plus className="h-4 w-4" />
                    Add Entry
                  </button>
                </div>

                <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">Ledger</h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {['draft', 'approved', 'paid', 'cancelled'].map((status) => (
                      <div key={status} className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                        <p className="text-[11px] uppercase text-gray-500">{status}</p>
                        <p className="mt-1 text-sm font-black text-gray-900 dark:text-white">
                          ${Number(payoutSummary?.[status]?.totalAmount || 0).toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-500">{payoutSummary?.[status]?.count || 0} entries</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2">
                    {payoutRows.map((entry) => (
                      <div key={entry._id} className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{entry.recipientLabel}</p>
                            <p className="text-xs text-gray-500">{entry.periodMonth} | {entry.payoutMethod}</p>
                          </div>
                          <p className="text-sm font-black text-gray-900 dark:text-white">
                            {entry.currency} {Number(entry.amount || 0).toFixed(2)}
                          </p>
                        </div>
                        <div className="mt-2">
                          <select
                            value={entry.status}
                            onChange={(e) => handlePayoutStatus(entry._id, e.target.value)}
                            className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold dark:border-white/10 dark:bg-white/5"
                          >
                            <option value="draft">draft</option>
                            <option value="approved">approved</option>
                            <option value="paid">paid</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </div>
                      </div>
                    ))}
                    {payoutRows.length === 0 && <p className="text-sm text-gray-500">No payout entries yet.</p>}
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {activeTab === 'reports' && (
          <section className="space-y-4">
            <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">Report Delivery Settings</h2>
              <p className="mt-1 text-xs text-gray-500">Starter sends monthly cadence. Growth/Pro send weekly cadence.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5">
                  <input
                    type="checkbox"
                    checked={!!reportSettings.weeklyReportEnabled}
                    onChange={(e) => setReportSettings((prev) => ({ ...prev, weeklyReportEnabled: e.target.checked }))}
                  />
                  Enable scheduled report DM
                </label>
                <input
                  value={reportSettings.weeklyReportDmUserId}
                  onChange={(e) => setReportSettings((prev) => ({ ...prev, weeklyReportDmUserId: e.target.value }))}
                  placeholder="DM user ID (optional)"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
                <select
                  value={reportSettings.weeklyReportDayOfWeek}
                  onChange={(e) => setReportSettings((prev) => ({ ...prev, weeklyReportDayOfWeek: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                >
                  <option value={0}>Sunday</option>
                  <option value={1}>Monday</option>
                  <option value={2}>Tuesday</option>
                  <option value={3}>Wednesday</option>
                  <option value={4}>Thursday</option>
                  <option value={5}>Friday</option>
                  <option value={6}>Saturday</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={reportSettings.weeklyReportHourUtc}
                  onChange={(e) => setReportSettings((prev) => ({ ...prev, weeklyReportHourUtc: Number(e.target.value || 0) }))}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={handleSaveReportSettings}
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {savingSettings ? 'Saving...' : 'Save Settings'}
                </button>
                <button
                  onClick={handleSendReportNow}
                  disabled={sendingReport}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {sendingReport ? 'Sending...' : 'Send Report Now'}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Last sent: {formatDate(overviewPayload?.reportSettings?.lastWeeklyReportSentAt)}
              </p>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5">
              <h2 className="text-lg font-black text-gray-900 dark:text-white">Report History</h2>
              <div className="mt-3 space-y-2">
                {(reportHistory || []).map((row: any) => (
                  <div key={row.id || row._id} className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white/5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {String(row.cadence || 'weekly').toUpperCase()} report
                      </p>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase ${stageTone(row.cadence)}`}>
                        {row.cadence}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      Generated: {formatDate(row.generatedAt)} | Pipeline ${Number(row.metrics?.pipelineValueEstimate || 0).toFixed(2)}
                    </p>
                  </div>
                ))}
                {(!reportHistory || reportHistory.length === 0) && (
                  <p className="text-sm text-gray-500">No reports yet. Send one from this tab.</p>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-gray-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <span>Business loop: Lead to Campaign to Deliverables to Links to Payouts to Reports.</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-2 py-0.5 dark:border-white/20">
              <CalendarClock className="h-3.5 w-3.5" />
              Mobile-first
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-2 py-0.5 dark:border-white/20">
              <Send className="h-3.5 w-3.5" />
              DM reporting
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-2 py-0.5 dark:border-white/20">
              <Link2 className="h-3.5 w-3.5" />
              Attribution links
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-2 py-0.5 dark:border-white/20">
              <Receipt className="h-3.5 w-3.5" />
              Manual payout ledger
            </span>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
