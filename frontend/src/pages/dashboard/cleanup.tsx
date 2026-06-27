import { useEffect, useMemo, useState, useCallback } from 'react';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import {
  Check,
  Loader2,
  Trash2,
  Hash,
  Bot,
  User,
  Clock3,
  ShieldCheck,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import {
  createGuildRole,
  fetchGuildChannels,
  fetchGuildRoles,
  fetchCleanupSettings,
  updateCleanupSettings,
} from '@/utils/api';

type CleanupUnit = 'minutes' | 'hours' | 'days';

interface CleanupState {
  enabled: boolean;
  scope: 'all' | 'selected';
  channels: string[];
  targets: {
    userMessages: boolean;
    botMessages: boolean;
  };
  contentTypes: {
    text: boolean;
    images: boolean;
    polls: boolean;
    other: boolean;
  };
  excludedRoleIds: string[];
  age: {
    value: number;
    unit: CleanupUnit;
  };
  lastRunAt?: string | null;
  lastDeletedCount?: number;
  lastError?: string | null;
}

const DEFAULT_STATE: CleanupState = {
  enabled: false,
  scope: 'selected',
  channels: [],
  targets: {
    userMessages: true,
    botMessages: false,
  },
  contentTypes: {
    text: true,
    images: true,
    polls: true,
    other: true,
  },
  excludedRoleIds: [],
  age: {
    value: 15,
    unit: 'minutes',
  },
  lastRunAt: null,
  lastDeletedCount: 0,
  lastError: null,
};

const UNIT_HINTS: Record<CleanupUnit, string> = {
  minutes: 'Fast cleanup for active chat servers',
  hours: 'Balanced mode for regular communities',
  days: 'Light cleanup for long-term history control',
};

interface GuildRole {
  id: string;
  name: string;
  managed?: boolean;
  position?: number;
}

export default function MessageCleanupPage() {
  const [settings, setSettings] = useState<CleanupState>(DEFAULT_STATE);
  const [initialSettings, setInitialSettings] = useState<CleanupState | null>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<GuildRole[]>([]);
  const [creatingRole, setCreatingRole] = useState(false);
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const hasChanges = useMemo(() => {
    if (!initialSettings) return false;
    return JSON.stringify(settings) !== JSON.stringify(initialSettings);
  }, [settings, initialSettings]);

  const selectedGuildId = typeof window !== 'undefined' ? localStorage.getItem('saya_selected_guild') : null;

  const loadData = useCallback(async () => {
    const guildId = localStorage.getItem('saya_selected_guild');
    if (!guildId) return;

    setLoading(true);
    try {
      const [cleanupData, channelData, roleData] = await Promise.all([
        fetchCleanupSettings(guildId),
        fetchGuildChannels(guildId),
        fetchGuildRoles(guildId),
      ]);

      const normalized: CleanupState = {
        ...DEFAULT_STATE,
        ...cleanupData,
        targets: {
          ...DEFAULT_STATE.targets,
          ...(cleanupData?.targets || {}),
        },
        contentTypes: {
          ...DEFAULT_STATE.contentTypes,
          ...(cleanupData?.contentTypes || {}),
        },
        excludedRoleIds: Array.isArray(cleanupData?.excludedRoleIds) ? cleanupData.excludedRoleIds : [],
        age: {
          ...DEFAULT_STATE.age,
          ...(cleanupData?.age || {}),
        },
      };

      setSettings(normalized);
      setInitialSettings(normalized);
      setChannels((channelData || []).filter((channel: any) => channel.type !== 4));
      setRoles(
        (roleData || [])
          .filter((role: GuildRole) => role.name !== '@everyone' && !role.managed)
          .sort((a: GuildRole, b: GuildRole) => (b.position || 0) - (a.position || 0))
      );
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to load cleanup settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handleGuildChange = () => loadData();
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadData]);

  const toggleChannel = (channelId: string) => {
    setSettings((prev) => ({
      ...prev,
      channels: prev.channels.includes(channelId)
        ? prev.channels.filter((id) => id !== channelId)
        : [...prev.channels, channelId],
    }));
  };

  const toggleAllChannels = () => {
    setSettings((prev) => ({
      ...prev,
      channels:
        prev.channels.length === channels.length ? [] : channels.map((channel: any) => channel.id),
    }));
  };

  const updateAgeValue = (value: string) => {
    const next = Number(value);
    setSettings((prev) => ({
      ...prev,
      age: {
        ...prev.age,
        value: Number.isFinite(next) ? next : prev.age.value,
      },
    }));
  };

  const toggleContentType = (key: keyof CleanupState['contentTypes']) => {
    setSettings((prev) => {
      const nextValue = !prev.contentTypes[key];
      const nextContentTypes = {
        ...prev.contentTypes,
        [key]: nextValue,
      };
      const anyEnabled = Object.values(nextContentTypes).some(Boolean);
      if (!anyEnabled) return prev;
      return {
        ...prev,
        contentTypes: nextContentTypes,
      };
    });
  };

  const setAllContentTypes = (enabled: boolean) => {
    setSettings((prev) => ({
      ...prev,
      contentTypes: {
        text: enabled,
        images: enabled,
        polls: enabled,
        other: enabled,
      },
    }));
  };

  const toggleExcludedRole = (roleId: string) => {
    setSettings((prev) => ({
      ...prev,
      excludedRoleIds: prev.excludedRoleIds.includes(roleId)
        ? prev.excludedRoleIds.filter((id) => id !== roleId)
        : [...prev.excludedRoleIds, roleId],
    }));
  };

  const validate = () => {
    if (!settings.targets.userMessages && !settings.targets.botMessages) {
      toast.error('Select at least one message type');
      return false;
    }

    const anyContentTypeEnabled = Object.values(settings.contentTypes).some(Boolean);
    if (!anyContentTypeEnabled) {
      toast.error('Select at least one content type');
      return false;
    }

    const ageInMinutes =
      settings.age.unit === 'minutes'
        ? settings.age.value
        : settings.age.unit === 'hours'
          ? settings.age.value * 60
          : settings.age.value * 24 * 60;

    if (!Number.isFinite(settings.age.value) || ageInMinutes < 15) {
      toast.error('Minimum age is 15 minutes');
      return false;
    }

    if (settings.scope === 'selected' && settings.channels.length === 0) {
      toast.error('Select at least one channel or switch to all channels');
      return false;
    }

    return true;
  };

  const onCreateRole = async () => {
    if (!selectedGuildId) return;
    const trimmed = newRoleName.trim();
    if (!trimmed) {
      toast.error('Role name is required');
      return;
    }

    setCreatingRole(true);
    try {
      const created = await createGuildRole(selectedGuildId, { name: trimmed });
      const nextRoles = [...roles, created]
        .filter((role: GuildRole) => role.name !== '@everyone' && !role.managed)
        .sort((a: GuildRole, b: GuildRole) => (b.position || 0) - (a.position || 0));
      setRoles(nextRoles);
      setSettings((prev) => ({
        ...prev,
        excludedRoleIds: prev.excludedRoleIds.includes(created.id) ? prev.excludedRoleIds : [...prev.excludedRoleIds, created.id],
      }));
      setShowCreateRoleModal(false);
      setNewRoleName('');
      toast.success('Role created successfully');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to create role');
    } finally {
      setCreatingRole(false);
    }
  };

  const onSave = async () => {
    if (!selectedGuildId) return;
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        enabled: settings.enabled,
        scope: settings.scope,
        channels: settings.channels,
        targets: settings.targets,
        contentTypes: settings.contentTypes,
        excludedRoleIds: settings.excludedRoleIds,
        age: settings.age,
      };

      const updated = await updateCleanupSettings(selectedGuildId, payload);
      const normalized = {
        ...settings,
        ...updated,
      };
      setSettings(normalized);
      setInitialSettings(normalized);
      toast.success('Message cleanup settings saved');
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to save cleanup settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading cleanup settings..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Message Cleanup | Saya Dashboard</title>
      </Head>

      <div className="p-3 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 sm:space-y-8 pb-24 sm:pb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
              <Trash2 className="w-7 h-7 sm:w-9 sm:h-9 text-cyan-500" />
              Message Cleanup
            </h1>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mt-2 font-medium max-w-3xl">
              Automatically remove old messages based on time, channel scope, and message type.
            </p>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onSave}
            disabled={saving || !hasChanges}
            className={`hidden md:flex items-center gap-2 px-8 py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl transition-all ${
              saving || !hasChanges
                ? 'bg-gray-100 dark:bg-white/5 text-gray-400 cursor-not-allowed'
                : 'bg-cyan-600 hover:bg-cyan-700 text-white shadow-cyan-500/25'
            }`}
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            {saving ? 'Saving...' : !hasChanges ? 'Saved' : 'Save Changes'}
          </motion.button>
        </div>

        <div className="rounded-3xl p-4 sm:p-6 border border-cyan-200/40 dark:border-cyan-500/20 bg-cyan-50 dark:bg-cyan-500/10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-sm text-cyan-800 dark:text-cyan-100 font-bold">Automation Status</div>
              <div className="text-xs text-cyan-700/80 dark:text-cyan-200/80 mt-1">
                Last run: {settings.lastRunAt ? new Date(settings.lastRunAt).toLocaleString() : 'Not run yet'} | Last deleted:{' '}
                {settings.lastDeletedCount || 0}
              </div>
              {settings.lastError && (
                <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-200 text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {settings.lastError}
                </div>
              )}
            </div>
            <button
              onClick={() => setSettings((prev) => ({ ...prev, enabled: !prev.enabled }))}
              className={`relative inline-flex h-9 w-16 items-center rounded-full transition-colors focus:outline-none focus:ring-4 focus:ring-cyan-500/20 ${
                settings.enabled ? 'bg-cyan-600' : 'bg-gray-300 dark:bg-white/10'
              }`}
            >
              <span
                className={`inline-block h-7 w-7 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                  settings.enabled ? 'translate-x-8' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {settings.enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8"
            >
              <div className="lg:col-span-7 space-y-4 sm:space-y-8">
                <div className="bg-white dark:bg-[#0B1120] rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border border-gray-100 dark:border-white/5 shadow-xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-cyan-100 dark:bg-cyan-500/10 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                      <Clock3 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Cleanup Timer</h3>
                      <p className="text-sm text-gray-500 font-medium">Delete messages older than this age</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      type="number"
                      min={settings.age.unit === 'minutes' ? 15 : 1}
                      value={settings.age.value}
                      onChange={(e) => updateAgeValue(e.target.value)}
                      className="w-full px-5 py-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-base font-bold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-cyan-500/10 focus:border-cyan-500/50 transition-all"
                    />
                    <div className="grid grid-cols-3 gap-2 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl">
                      {(['minutes', 'hours', 'days'] as CleanupUnit[]).map((unit) => (
                        <button
                          key={unit}
                          onClick={() => setSettings((prev) => ({ ...prev, age: { ...prev.age, unit } }))}
                          className={`py-3 rounded-xl text-sm font-bold transition-all capitalize ${
                            settings.age.unit === unit
                              ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-white shadow-sm'
                              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-900/10 border border-cyan-100 dark:border-cyan-500/20 text-sm text-cyan-700 dark:text-cyan-200 font-medium">
                    {UNIT_HINTS[settings.age.unit]} | Minimum allowed: 15 minutes
                  </div>
                </div>

                <div className="bg-white dark:bg-[#0B1120] rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border border-gray-100 dark:border-white/5 shadow-xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Cleanup Filters</h3>
                      <p className="text-sm text-gray-500 font-medium">Choose what to clean and what to protect</p>
                    </div>
                  </div>

                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-gray-500 font-semibold">Sender Type</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        onClick={() =>
                          setSettings((prev) => {
                            const next = !prev.targets.userMessages;
                            if (!next && !prev.targets.botMessages) return prev;
                            return {
                              ...prev,
                              targets: { ...prev.targets, userMessages: next },
                            };
                          })
                        }
                        className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                          settings.targets.userMessages
                            ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-400/50'
                            : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                          <User className="w-4 h-4" /> User Messages
                        </span>
                        <span className="text-xs font-bold text-cyan-600">{settings.targets.userMessages ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        onClick={() =>
                          setSettings((prev) => {
                            const next = !prev.targets.botMessages;
                            if (!next && !prev.targets.userMessages) return prev;
                            return {
                              ...prev,
                              targets: { ...prev.targets, botMessages: next },
                            };
                          })
                        }
                        className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                          settings.targets.botMessages
                            ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-400/50'
                            : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm font-bold text-gray-900 dark:text-white">
                          <Bot className="w-4 h-4" /> Bot Messages
                        </span>
                        <span className="text-xs font-bold text-cyan-600">{settings.targets.botMessages ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-gray-500 font-semibold">Content Type</p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setAllContentTypes(true)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold bg-cyan-100 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
                        >
                          All
                        </button>
                        <button
                          onClick={() => setAllContentTypes(false)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300"
                        >
                          None
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { key: 'text', label: 'Text' },
                        { key: 'images', label: 'Images' },
                        { key: 'polls', label: 'Polls' },
                        { key: 'other', label: 'Other' },
                      ].map((item) => (
                        <button
                          key={item.key}
                          onClick={() => toggleContentType(item.key as keyof CleanupState['contentTypes'])}
                          className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                            settings.contentTypes[item.key as keyof CleanupState['contentTypes']]
                              ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-400/50'
                              : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10'
                          }`}
                        >
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{item.label}</span>
                          <span className="text-xs font-bold text-cyan-600">
                            {settings.contentTypes[item.key as keyof CleanupState['contentTypes']] ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm text-gray-500 font-semibold">Protected Roles</p>
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                        {settings.excludedRoleIds.length} Excluded
                      </span>
                    </div>

                    {roles.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-gray-300 dark:border-white/15 p-4">
                        <p className="text-sm text-gray-500 dark:text-gray-300 mb-3">
                          No roles available yet. Create one role to use role-based exclusion.
                        </p>
                        <button
                          onClick={() => setShowCreateRoleModal(true)}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 text-white text-sm font-bold"
                        >
                          <Plus className="w-4 h-4" />
                          Add New Role
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {roles.map((role) => {
                          const selected = settings.excludedRoleIds.includes(role.id);
                          return (
                            <button
                              key={role.id}
                              onClick={() => toggleExcludedRole(role.id)}
                              className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                                selected
                                  ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-400/50'
                                  : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10'
                              }`}
                            >
                              <span className="text-sm font-bold text-gray-900 dark:text-white truncate pr-3">{role.name}</span>
                              <span className="text-xs font-bold text-cyan-600">{selected ? 'KEEP' : 'DELETE'}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                    Protected roles are never deleted, regardless of selected message/content filters.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-white dark:bg-[#0B1120] rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border border-gray-100 dark:border-white/5 shadow-xl h-full flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Channels</h3>
                      <p className="text-sm text-gray-500 font-medium">Where should cleanup run?</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl mb-6">
                    <button
                      onClick={() => setSettings((prev) => ({ ...prev, scope: 'all' }))}
                      className={`py-3 rounded-xl text-sm font-bold transition-all ${
                        settings.scope === 'all'
                          ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      All Channels
                    </button>
                    <button
                      onClick={() => setSettings((prev) => ({ ...prev, scope: 'selected' }))}
                      className={`py-3 rounded-xl text-sm font-bold transition-all ${
                        settings.scope === 'selected'
                          ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      Selected
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto custom-scrollbar min-h-[320px] max-h-[620px]">
                    {settings.scope === 'all' ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-3xl">
                        <div className="w-16 h-16 bg-cyan-100 dark:bg-cyan-500/10 rounded-full flex items-center justify-center text-cyan-500 mb-4">
                          <Trash2 className="w-8 h-8" />
                        </div>
                        <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Global Cleanup</h4>
                        <p className="text-gray-500 text-sm max-w-[220px]">
                          Cleanup runs in all current and future text channels where the bot has permission.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center px-2 mb-2">
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                            {settings.channels.length} Selected
                          </span>
                          <button
                            onClick={toggleAllChannels}
                            className="text-xs font-bold text-cyan-500 hover:text-cyan-600 transition-colors"
                          >
                            {settings.channels.length === channels.length ? 'Deselect All' : 'Select All'}
                          </button>
                        </div>

                        {channels.map((channel: any) => (
                          <button
                            key={channel.id}
                            onClick={() => toggleChannel(channel.id)}
                            className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-200 group ${
                              settings.channels.includes(channel.id)
                                ? 'bg-cyan-50 dark:bg-cyan-500/10 border-cyan-500/50'
                                : 'bg-white dark:bg-white/5 border-gray-100 dark:border-white/5 hover:border-cyan-200 dark:hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Hash className={`w-4 h-4 ${settings.channels.includes(channel.id) ? 'text-cyan-500' : 'text-gray-400'}`} />
                              <span
                                className={`text-sm font-bold ${
                                  settings.channels.includes(channel.id)
                                    ? 'text-gray-900 dark:text-white'
                                    : 'text-gray-500'
                                }`}
                              >
                                {channel.name}
                              </span>
                            </div>
                            <div
                              className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                                settings.channels.includes(channel.id)
                                  ? 'bg-cyan-500 border-cyan-500'
                                  : 'border-gray-300 dark:border-white/20 group-hover:border-cyan-400'
                              }`}
                            >
                              {settings.channels.includes(channel.id) && <Check className="w-3 h-3 text-white" />}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0B1120] p-4 text-sm text-gray-600 dark:text-gray-300">
          Want to increase automation limits and advanced tools?{' '}
          <Link href="/pricing" className="font-bold text-cyan-600 hover:text-cyan-500 transition-colors">
            View plans
          </Link>
        </div>

        <AnimatePresence>
          {showCreateRoleModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm p-4 flex items-center justify-center"
              onClick={() => !creatingRole && setShowCreateRoleModal(false)}
            >
              <motion.div
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 16, opacity: 0 }}
                className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0B1120] p-6 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <h3 className="text-xl font-black text-white">Create Role</h3>
                <p className="text-sm text-gray-400 mt-1">
                  This creates a default role in Discord. Permissions can be edited later in your server settings.
                </p>

                <div className="mt-5">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Role Name</label>
                  <input
                    value={newRoleName}
                    onChange={(event) => setNewRoleName(event.target.value)}
                    placeholder="Example: Protected Team"
                    maxLength={100}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  />
                </div>

                <div className="mt-5 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setShowCreateRoleModal(false)}
                    disabled={creatingRole}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-gray-300 bg-white/5 border border-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={onCreateRole}
                    disabled={creatingRole}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-cyan-600 hover:bg-cyan-700 disabled:opacity-60"
                  >
                    {creatingRole ? 'Creating...' : 'Create Role'}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="md:hidden fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-[#0B1120] border-t border-gray-200 dark:border-white/10 z-50">
          <button
            onClick={onSave}
            disabled={saving || !hasChanges}
            className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg ${
              saving || !hasChanges
                ? 'bg-gray-100 dark:bg-white/5 text-gray-400'
                : 'bg-cyan-600 text-white shadow-cyan-500/25'
            }`}
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
