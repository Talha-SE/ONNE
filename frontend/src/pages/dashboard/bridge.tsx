import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Medal,
  Plus,
  Rocket,
  Shield,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '@/components/DashboardLayout';
import FeatureGateOverlay from '@/components/FeatureGateOverlay';
import { useFeatureGate } from '@/hooks/useFeatureGate';
import {
  bridgeOptIn,
  createBridgeEvent,
  fetchBridgeEvents,
  fetchBridgeMatches,
  fetchBridgeOptions,
  fetchBridgeProfile,
  fetchBridgeReputation,
  fetchBridgeState,
  joinBridgeEvent,
} from '@/utils/api';

type BridgeOptions = {
  categories: string[];
  audienceSizes: string[];
  limits: {
    minDurationMinutes: number;
    maxDurationMinutes: number;
    minParticipants: number;
    maxParticipants: number;
    minStartBufferMinutes: number;
  };
};

function formatDateTime(value: string | Date) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function statusTone(phase?: string) {
  switch (phase) {
    case 'active':
      return 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10';
    case 'scheduled':
      return 'text-amber-300 border-amber-500/30 bg-amber-500/10';
    case 'completed':
      return 'text-blue-300 border-blue-500/30 bg-blue-500/10';
    case 'ready':
      return 'text-violet-300 border-violet-500/30 bg-violet-500/10';
    default:
      return 'text-gray-300 border-white/10 bg-white/5';
  }
}

export default function BridgePage() {
  const [guildId, setGuildId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [showTutorial, setShowTutorial] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);

  const [options, setOptions] = useState<BridgeOptions | null>(null);
  const [profilePayload, setProfilePayload] = useState<any>(null);
  const [bridgeState, setBridgeState] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [reputation, setReputation] = useState<any>(null);

  const [optInForm, setOptInForm] = useState({
    category: 'Gaming',
    audienceSize: 'Small (< 100)',
    minAccountAgeDays: 7,
    requireVerifiedPhone: false,
    agreed: false,
  });

  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    category: 'Gaming',
    startTime: '',
    durationMinutes: 60,
    maxParticipants: 8,
    createBridgeChannel: true,
    isPublic: true,
  });

  useEffect(() => {
    const selectedGuild = localStorage.getItem('saya_selected_guild') || '';
    setGuildId(selectedGuild);
  }, []);

  const { loading: gateLoading, access, startTrial, refresh: refreshGate } = useFeatureGate('bridge', guildId);
  const isLocked = !!access && !access.allowed;

  const canCreateEvent = useMemo(() => !!profilePayload?.optedIn, [profilePayload]);

  const loadBridgeData = async (id: string) => {
    setLoading(true);
    setError('');
    try {
      const [bridgeOptions, profile, state, eventList, reputationSnapshot] = await Promise.all([
        fetchBridgeOptions(),
        fetchBridgeProfile(id),
        fetchBridgeState(id),
        fetchBridgeEvents(id),
        fetchBridgeReputation(id).catch(() => null),
      ]);

      setOptions(bridgeOptions);
      setProfilePayload(profile);
      setBridgeState(state);
      setEvents(eventList || []);
      setReputation(reputationSnapshot || null);

      if (profile?.optedIn) {
        const smartMatches = await fetchBridgeMatches(id).catch(() => []);
        setMatches(Array.isArray(smartMatches) ? smartMatches : []);
      } else {
        setMatches([]);
        setReputation(null);
      }

      setOptInForm((prev) => ({
        ...prev,
        category: bridgeOptions?.categories?.[0] || prev.category,
        audienceSize: bridgeOptions?.audienceSizes?.[0] || prev.audienceSize,
      }));

      setEventForm((prev) => ({
        ...prev,
        category: bridgeOptions?.categories?.[0] || prev.category,
      }));
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to load bridge data.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!guildId) {
      setLoading(false);
      return;
    }
    if (access && !access.allowed) {
      setLoading(false);
      return;
    }
    loadBridgeData(guildId);
  }, [guildId, access?.allowed]);

  const handleStartTrial = async () => {
    if (!guildId) return;
    setTrialLoading(true);
    try {
      await startTrial();
      await refreshGate();
      await loadBridgeData(guildId);
      toast.success('1-day trial started');
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not start trial');
    } finally {
      setTrialLoading(false);
    }
  };

  const onOptIn = async () => {
    if (!guildId) return;
    if (!optInForm.agreed) {
      toast.error('Please accept the safety agreement first.');
      return;
    }

    setSubmitting(true);
    try {
      await bridgeOptIn(guildId, {
        category: optInForm.category,
        audienceSize: optInForm.audienceSize,
        safetySettings: {
          minAccountAgeDays: optInForm.minAccountAgeDays,
          requireVerifiedPhone: optInForm.requireVerifiedPhone,
        },
      });
      toast.success('Bridge profile is now active.');
      await loadBridgeData(guildId);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to opt in.');
    } finally {
      setSubmitting(false);
    }
  };

  const onCreateEvent = async () => {
    if (!guildId || !options) return;
    setSubmitting(true);
    try {
      await createBridgeEvent(guildId, {
        title: eventForm.title,
        description: eventForm.description,
        category: eventForm.category,
        startTime: eventForm.startTime,
        durationMinutes: Number(eventForm.durationMinutes),
        maxParticipants: Number(eventForm.maxParticipants),
        settings: {
          createBridgeChannel: eventForm.createBridgeChannel,
          isPublic: eventForm.isPublic,
        },
      });
      setShowCreateModal(false);
      toast.success('Bridge event created.');
      await loadBridgeData(guildId);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  };

  const onJoinEvent = async (eventId: string) => {
    if (!guildId) return;
    setSubmitting(true);
    try {
      const response = await joinBridgeEvent(guildId, eventId);
      if (response?.warning) {
        toast.error(response.warning);
      } else {
        toast.success('Server joined the event.');
      }
      await loadBridgeData(guildId);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not join event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <Head>
        <title>Bridge | Saya Dashboard</title>
      </Head>

      <div className="relative">
      {gateLoading ? (
        <div className="max-w-7xl mx-auto p-4 md:p-6 text-center text-gray-400">Checking feature access...</div>
      ) : (
      <div className={`max-w-7xl mx-auto p-4 md:p-6 space-y-6 relative ${isLocked ? 'pointer-events-none select-none opacity-90' : ''}`}>
        <div className="rounded-3xl border border-white/10 bg-[#0b1020]/80 p-5 md:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-black text-white flex items-center gap-3">
                <Globe className="w-8 h-8 text-blue-400" />
                Cross-Server Bridge
              </h1>
              <p className="text-gray-400 mt-2 max-w-3xl">
                Create temporary cross-server events where messages are relayed in real-time through Saya bridge channels.
                Both servers must have Saya and both server admins must opt in / join the same event.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowTutorial(true)}
                className="px-4 py-2.5 rounded-xl border border-blue-500/30 text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 transition-colors inline-flex items-center gap-2 font-semibold"
              >
                <HelpCircle className="w-4 h-4" />
                Tutorial
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                disabled={!canCreateEvent}
                className="px-4 py-2.5 rounded-xl border border-emerald-500/30 text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors inline-flex items-center gap-2 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                Create Event
              </button>
            </div>
          </div>
        </div>

        {!guildId && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-200">
            Select a server from the dashboard first to use Bridge.
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-gray-300">Loading bridge data...</div>
        ) : guildId ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs uppercase tracking-widest text-gray-500 mb-2">Bridge Status</div>
                <div className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold uppercase ${statusTone(bridgeState?.phase)}`}>
                  {bridgeState?.phase || 'unknown'}
                </div>
                <p className="text-gray-400 text-sm mt-3">{bridgeState?.message || 'No bridge status available yet.'}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs uppercase tracking-widest text-gray-500 mb-2">Trust Score</div>
                <div className="text-2xl font-black text-white">{reputation?.trustScore ?? profilePayload?.profile?.trustScore ?? '--'}%</div>
                <p className="text-gray-400 text-sm mt-1">Higher score helps with smarter match visibility.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs uppercase tracking-widest text-gray-500 mb-2">Bridge Health</div>
                <div className="text-white font-semibold">
                  {profilePayload?.optedIn ? 'Ready for events' : 'Not opted in'}
                </div>
                <p className="text-gray-400 text-sm mt-1">
                  {profilePayload?.optedIn
                    ? 'You can create or join events with servers in the same network.'
                    : 'Complete opt-in to activate bridging for this server.'}
                </p>
              </div>
            </div>

            {profilePayload?.optedIn && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-white/10 bg-[#0f152a]/80 p-4">
                  <div className="text-xs uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-2">
                    <Star className="w-3.5 h-3.5 text-blue-300" />
                    Overall Reputation
                  </div>
                  <div className="text-2xl font-black text-white">{reputation?.overallScore ?? '--'}%</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0f152a]/80 p-4">
                  <div className="text-xs uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    Safety Score
                  </div>
                  <div className="text-2xl font-black text-white">{reputation?.safetyScore ?? '--'}%</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0f152a]/80 p-4">
                  <div className="text-xs uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-2">
                    <Medal className="w-3.5 h-3.5 text-amber-300" />
                    Partner Quality
                  </div>
                  <div className="text-2xl font-black text-white">{reputation?.partnerQualityScore ?? '--'}%</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0f152a]/80 p-4">
                  <div className="text-xs uppercase tracking-widest text-gray-500 mb-2 flex items-center gap-2">
                    <Rocket className="w-3.5 h-3.5 text-violet-300" />
                    Reliability
                  </div>
                  <div className="text-2xl font-black text-white">{reputation?.reliabilityScore ?? '--'}%</div>
                </div>
              </div>
            )}

            {!profilePayload?.optedIn && (
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-7">
                <h2 className="text-xl md:text-2xl font-black text-white mb-2">Enable Bridge for This Server</h2>
                <p className="text-gray-400 mb-5">
                  Bridge only works when both server admins opt in and Saya is present in both servers.
                </p>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Category</label>
                    <select
                      value={optInForm.category}
                      onChange={(e) => setOptInForm((prev) => ({ ...prev, category: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
                    >
                      {(options?.categories || []).map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Audience Size</label>
                    <select
                      value={optInForm.audienceSize}
                      onChange={(e) => setOptInForm((prev) => ({ ...prev, audienceSize: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
                    >
                      {(options?.audienceSizes || []).map((size) => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Minimum Account Age (days)</label>
                    <input
                      type="number"
                      min={0}
                      max={3650}
                      value={optInForm.minAccountAgeDays}
                      onChange={(e) => setOptInForm((prev) => ({ ...prev, minAccountAgeDays: Number(e.target.value || 0) }))}
                      className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
                    />
                  </div>

                  <label className="rounded-xl border border-white/10 bg-[#0f152a] p-4 flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optInForm.requireVerifiedPhone}
                      onChange={(e) => setOptInForm((prev) => ({ ...prev, requireVerifiedPhone: e.target.checked }))}
                      className="mt-1"
                    />
                    <div>
                      <div className="text-white font-semibold text-sm">Prefer verified users</div>
                      <p className="text-gray-400 text-xs mt-1">
                        Keep this enabled for stricter events where trust is critical.
                      </p>
                    </div>
                  </label>
                </div>

                <label className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optInForm.agreed}
                    onChange={(e) => setOptInForm((prev) => ({ ...prev, agreed: e.target.checked }))}
                    className="mt-1"
                  />
                  <div className="text-amber-200 text-sm">
                    I understand Bridge creates temporary channels and relays messages across participating servers.
                  </div>
                </label>

                <button
                  onClick={onOptIn}
                  disabled={submitting}
                  className="mt-5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition-colors text-white font-bold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <Rocket className="w-4 h-4" />
                  {submitting ? 'Enabling...' : 'Enable Bridge'}
                </button>
              </div>
            )}

            {profilePayload?.optedIn && (
              <>
                <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <h2 className="text-xl font-black text-white">Live Events</h2>
                    <div className="text-sm text-gray-400">
                      {events.length} event{events.length === 1 ? '' : 's'} available
                    </div>
                  </div>

                  <div className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {events.map((event) => (
                      <div key={event._id} className="rounded-2xl border border-white/10 bg-[#0f152a]/80 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-white font-bold leading-tight">{event.title}</h3>
                          <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full border ${statusTone(event.status)}`}>
                            {event.status}
                          </span>
                        </div>
                        <p className="text-gray-400 text-sm mt-2 line-clamp-2">{event.description}</p>
                        <div className="mt-3 text-xs text-gray-400 space-y-1">
                          <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5" /> {formatDateTime(event.startTime)}</div>
                          <div className="flex items-center gap-2"><Users className="w-3.5 h-3.5" /> {event.participatingGuilds?.length || 0}/{event.maxParticipants} servers</div>
                          <div className="flex items-center gap-2"><Shield className="w-3.5 h-3.5" /> Host: {event.hostGuildName}</div>
                        </div>

                        <button
                          onClick={() => onJoinEvent(event._id)}
                          disabled={submitting || !event.canJoin}
                          className="mt-4 w-full py-2.5 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-blue-600/90 hover:bg-blue-500 text-white"
                        >
                          {event.isHost ? 'You are hosting' : event.joined ? 'Already joined' : 'Join event'}
                        </button>
                      </div>
                    ))}
                    {events.length === 0 && (
                      <div className="col-span-full rounded-2xl border border-white/10 bg-[#0f152a]/80 p-5 text-gray-400 text-sm">
                        No public bridge events right now. Create one to start bridging.
                      </div>
                    )}
                  </div>
                </div>


                <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
                  <h2 className="text-xl font-black text-white">Smart Matches</h2>
                  <p className="text-gray-400 text-sm mt-1">Safer matchmaking powered by trust, partner quality, reliability, and policy compatibility.</p>

                  <div className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {matches.map((match) => (
                      <div key={match.guildId} className="rounded-2xl border border-white/10 bg-[#0f152a]/80 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-white font-semibold">{match.guildName}</div>
                          <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full border ${
                            match.riskLevel === 'high'
                              ? 'text-red-300 border-red-500/40 bg-red-500/10'
                              : match.riskLevel === 'medium'
                                ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
                                : 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                          }`}>
                            {match.riskLevel || 'low'} risk
                          </span>
                        </div>
                        <div className="text-xs text-gray-400 mt-1">{match.category} â€¢ {match.audienceSize}</div>
                        <div className="mt-2 text-sm text-blue-300 font-bold">Match: {match.matchScore ?? '--'}%</div>
                        <div className="text-xs text-gray-300 mt-1">
                          Trust {match.trustScore}% | Partner {match.partnerQualityScore ?? '--'}% | Reliability {match.reliabilityScore ?? '--'}%
                        </div>
                        {Array.isArray(match.reasons) && match.reasons.length > 0 && (
                          <div className="mt-2 text-xs text-emerald-300">
                            {match.reasons.slice(0, 2).join(' â€¢ ')}
                          </div>
                        )}
                        {Array.isArray(match.riskFlags) && match.riskFlags.length > 0 && (
                          <div className="mt-1 text-xs text-amber-300">
                            {match.riskFlags.slice(0, 2).join(' â€¢ ')}
                          </div>
                        )}
                      </div>
                    ))}
                    {matches.length === 0 && (
                      <div className="col-span-full rounded-2xl border border-white/10 bg-[#0f152a]/80 p-5 text-gray-400 text-sm">
                        No smart matches yet. More matches appear as other servers opt in.
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
                  <h2 className="text-xl font-black text-white">Partner Reputation</h2>
                  <p className="text-gray-400 text-sm mt-1">Historical partner quality from completed bridge events.</p>

                  <div className="mt-4 space-y-3">
                    {(reputation?.topPartners || []).map((partner: any) => (
                      <div key={partner.guildId} className="rounded-xl border border-white/10 bg-[#0f152a]/80 p-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-white font-semibold text-sm">{partner.guildName || partner.guildId}</div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            {partner.successfulEvents}/{partner.eventsTogether} successful events
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-emerald-300 font-bold text-sm">{partner.avgQualityScore}% quality</div>
                          <div className="text-xs text-gray-400">{partner.successRatePct}% success</div>
                        </div>
                      </div>
                    ))}
                    {(!reputation?.topPartners || reputation.topPartners.length === 0) && (
                      <div className="rounded-xl border border-white/10 bg-[#0f152a]/80 p-4 text-sm text-gray-400">
                        No partner history yet. Complete bridge events to build reputation depth.
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        ) : null}
      </div>
      )}

      <TutorialModal open={showTutorial} onClose={() => setShowTutorial(false)} />

      <AnimatePresence>
        {showCreateModal && (
          <CreateEventModal
            submitting={submitting}
            options={options}
            value={eventForm}
            onChange={setEventForm}
            onClose={() => setShowCreateModal(false)}
            onSubmit={onCreateEvent}
          />
        )}
      </AnimatePresence>

      <FeatureGateOverlay
        open={!!guildId && !!isLocked}
        featureTitle="Cross-Server Bridge"
        requiredPlan={access?.requiredPlan}
        allowedPlans={access?.allowedPlans}
        trialStatus={access?.trialStatus}
        trialExpiresAt={access?.trialExpiresAt}
        pricingPath={access?.pricingPath || '/pricing'}
        onStartTrial={handleStartTrial}
        trialLoading={trialLoading}
      />
      </div>
    </DashboardLayout>
  );
}

function TutorialModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm p-4 flex items-center justify-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            className="w-full max-w-3xl rounded-3xl border border-white/10 bg-[#070d1c] p-6 md:p-7"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl md:text-2xl font-black text-white">Bridge Tutorial</h3>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-blue-300 font-bold mb-2">1. Prerequisites</div>
                <p className="text-gray-300 text-sm">
                  Saya must be invited in every server that wants to bridge. Server admin must have Manage Server permissions.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-blue-300 font-bold mb-2">2. Opt In</div>
                <p className="text-gray-300 text-sm">
                  Open Bridge tab in each server, choose category and audience size, then confirm the safety agreement.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-blue-300 font-bold mb-2">3. Create or Join Event</div>
                <p className="text-gray-300 text-sm">
                  One server creates an event. Other servers join the same event from the event list.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-blue-300 font-bold mb-2">4. Live Bridge</div>
                <p className="text-gray-300 text-sm">
                  At start time, Saya creates temporary bridge channels and relays messages safely between participant servers.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 md:col-span-2">
                <div className="text-blue-300 font-bold mb-2">5. Event End</div>
                <p className="text-gray-300 text-sm">
                  When the event ends, bridge channels are automatically cleaned up. If something fails, status/errors are shown in dashboard.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CreateEventModal({
  options,
  value,
  submitting,
  onClose,
  onSubmit,
  onChange,
}: {
  options: BridgeOptions | null;
  value: any;
  submitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
  onChange: (next: any) => void;
}) {
  const limits = options?.limits;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm p-4 flex items-center justify-center"
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#070d1c] p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-black text-white">Create Bridge Event</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Event Title</label>
            <input
              value={value.title}
              onChange={(e) => onChange({ ...value, title: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
              placeholder="Friday Community Night"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Description</label>
            <textarea
              rows={3}
              value={value.description}
              onChange={(e) => onChange({ ...value, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
              placeholder="What this event is about..."
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Category</label>
            <select
              value={value.category}
              onChange={(e) => onChange({ ...value, category: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
            >
              {(options?.categories || []).map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Start Time</label>
            <input
              type="datetime-local"
              value={value.startTime}
              onChange={(e) => onChange({ ...value, startTime: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Duration (minutes)</label>
            <input
              type="number"
              min={limits?.minDurationMinutes || 15}
              max={limits?.maxDurationMinutes || 1440}
              value={value.durationMinutes}
              onChange={(e) => onChange({ ...value, durationMinutes: Number(e.target.value || 0) })}
              className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-gray-400 mb-2 block">Max servers</label>
            <input
              type="number"
              min={limits?.minParticipants || 2}
              max={limits?.maxParticipants || 50}
              value={value.maxParticipants}
              onChange={(e) => onChange({ ...value, maxParticipants: Number(e.target.value || 0) })}
              className="w-full px-4 py-3 rounded-xl bg-[#0f152a] border border-white/10 text-white"
            />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <label className="flex items-center gap-3 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={value.createBridgeChannel}
              onChange={(e) => onChange({ ...value, createBridgeChannel: e.target.checked })}
            />
            Create temporary bridge channels automatically
          </label>
          <label className="flex items-center gap-3 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={value.isPublic}
              onChange={(e) => onChange({ ...value, isPublic: e.target.checked })}
            />
            Make event discoverable in public bridge list
          </label>
        </div>

        <div className="mt-5 p-3 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-200 text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          Both servers need Saya installed and admins must join the same event to bridge successfully.
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/10">Cancel</button>
          <button
            onClick={onSubmit}
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50 inline-flex items-center gap-2"
          >
            {submitting ? <Clock className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            {submitting ? 'Creating...' : 'Create Event'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

