import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import DashboardLayout from '../../components/DashboardLayout';
import { 
  Database, 
  RotateCcw, 
  Trash2, 
  Clock, 
  ShieldCheck, 
  AlertTriangle,
  Server,
  Save,
  Settings,
  Plus,
  User,
  Lock,
  Layers,
  X,
  Calendar,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  getGuildBackups, 
  createBackup, 
  restoreBackup, 
  deleteBackup,
  getBackupSchedule,
  updateBackupSchedule,
  getBackupLimits
} from '../../utils/api';

interface Backup {
  _id: string;
  name: string;
  createdAt: string;
  createdBy: string;
  size: number;
  roleCount?: number;
  channelCount?: number;
}

export default function BackupsPage() {
  const router = useRouter();
  const [guildId, setGuildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('snapshots');
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // Schedule State
  const [schedule, setSchedule] = useState({
    enabled: false,
    frequency: 'weekly',
    autoOnBotUpdate: false
  });
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [backupMeta, setBackupMeta] = useState<{
    plan?: string;
    usage?: { backupMonthlyUsed?: number; backupRemaining?: number | null };
    limits?: { backupMonthlyLimit?: number | null };
    pricingPath?: string;
  } | null>(null);

  // Restore Modal State
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null);
  const [restoreOptions, setRestoreOptions] = useState({
    mode: 'full', // full, roles, channels, permissions, settings
    clear: false
  });

  useEffect(() => {
      // Initialize from router or localStorage
      if (router.query.guildId) {
        setGuildId(router.query.guildId as string);
      } else {
        const saved = localStorage.getItem('saya_selected_guild');
        if (saved) setGuildId(saved);
      }
  }, [router.query.guildId]);

  useEffect(() => {
      const handleGuildChange = (e: any) => {
        setGuildId(e.detail.guildId);
      };
      window.addEventListener('guildChanged', handleGuildChange);
      return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, []);

  useEffect(() => {
    if (guildId) {
      loadBackups();
      loadSchedule();
      loadBackupLimits();
    }
  }, [guildId]);

  const loadBackups = async () => {
    if (!guildId) return;
    setLoading(true);
    try {
      const data = await getGuildBackups(guildId);
      setBackups(data);
    } catch (error) {
      console.error('Failed to load backups', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSchedule = async () => {
    if (!guildId) return;
    setScheduleLoading(true);
    try {
      const data = await getBackupSchedule(guildId);
      if (data) setSchedule(data);
    } catch (error) {
      console.error('Failed to load schedule', error);
    } finally {
      setScheduleLoading(false);
    }
  };

  const loadBackupLimits = async () => {
    if (!guildId) return;
    try {
      const meta = await getBackupLimits(guildId);
      setBackupMeta(meta);
    } catch (error) {
      console.error('Failed to load backup limits', error);
    }
  };

  const handleSaveSchedule = async () => {
    if (!guildId) return;
    setSavingSchedule(true);
    try {
      const updated = await updateBackupSchedule(guildId, schedule);
      setSchedule(updated);
      alert('Backup schedule updated successfully!');
    } catch (error) {
      console.error('Failed to save schedule', error);
      alert('Failed to save schedule.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleCreateBackup = async () => {
    if (!guildId) return alert('No guild selected');
    setCreating(true);
    try {
      await createBackup(guildId, `Manual Backup ${new Date().toLocaleDateString()}`);
      await loadBackups();
      await loadBackupLimits();
      setActiveTab('snapshots');
    } catch (error: any) {
      console.error('Backup creation failed', error);
      const code = error.response?.data?.code;
      if (code === 'BACKUP_LIMIT_REACHED') {
        const shouldOpen = confirm('Backup limit reached for your current plan. Open pricing page to upgrade?');
        if (shouldOpen) {
          router.push(error.response?.data?.upgradePath || '/pricing');
        }
      } else {
        alert(`Failed to create backup: ${error.response?.data?.details || error.message || 'Unknown error'}`);
      }
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!guildId) return;
    if (!confirm('Are you sure you want to delete this backup?')) return;
    try {
      await deleteBackup(guildId, id);
      setBackups(backups.filter((b: any) => b._id !== id));
    } catch (error) {
      console.error('Delete failed', error);
    }
  };

  const openRestoreModal = (backup: any) => {
    setSelectedBackup(backup);
    setRestoreOptions({ mode: 'full', clear: false });
    setRestoreModalOpen(true);
  };

  const handleRestoreSubmit = async () => {
    if (!selectedBackup || !guildId) return;
    setRestoring(true);
    try {
      await restoreBackup(guildId, selectedBackup._id, restoreOptions);
      alert('Restore process started successfully.');
      setRestoreModalOpen(false);
    } catch (error) {
      console.error('Restore failed', error);
      alert('Restore failed. Check console for details.');
    } finally {
      setRestoring(false);
    }
  };

  const handleEmergencyRollback = () => {
    if (backups.length === 0) return alert('No backups available for rollback.');
    const latest = backups[0];
    if (confirm(`EMERGENCY ROLLBACK: Restore server to state from ${new Date(latest.createdAt).toLocaleString()}?`)) {
        openRestoreModal(latest);
        setRestoreOptions({ mode: 'full', clear: true }); 
    }
  };

  return (
    <DashboardLayout>
      <Head>
        <title>Backups & Restore | Saya</title>
      </Head>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 py-8">
        {backupMeta && (
          <div className="mb-6 p-4 rounded-xl border border-blue-200 dark:border-blue-500/20 bg-blue-50 dark:bg-blue-500/10">
            <p className="text-sm text-blue-700 dark:text-blue-200 font-medium">
              Plan: <strong className="uppercase">{backupMeta.plan || 'free'}</strong> | Backup usage:{' '}
              <strong>
                {backupMeta.usage?.backupMonthlyUsed ?? 0}
                {backupMeta.limits?.backupMonthlyLimit == null ? ' / unlimited' : ` / ${backupMeta.limits.backupMonthlyLimit}`}
              </strong>
            </p>
          </div>
        )}

        <div className="flex justify-between items-start mb-8">
            <div>
            <motion.h1 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-3xl font-black text-gray-900 dark:text-white mb-2"
            >
                Backup & Restore
            </motion.h1>
            <p className="text-gray-500 dark:text-gray-400">
                Securely backup your server configuration, roles, and channels.
            </p>
            </div>
            <button 
                onClick={handleEmergencyRollback}
                className="flex items-center gap-2 px-4 py-2 bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-xl font-bold border border-red-200 dark:border-red-500/20 hover:bg-red-200 dark:hover:bg-red-500/20 transition-colors"
            >
                <AlertTriangle className="w-4 h-4" />
                Emergency Rollback
            </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
          {[
            { id: 'snapshots', label: 'Snapshots', icon: Clock },
            { id: 'automation', label: 'Automation', icon: Calendar },
            { id: 'create', label: 'Create Backup', icon: Plus },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                  : 'bg-white dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'snapshots' && (
            <motion.div
              key="snapshots"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {loading ? (
                <div className="text-center py-12 text-gray-500">Loading backups...</div>
              ) : backups.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5 border-dashed">
                  <Database className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">No backups found</h3>
                  <p className="text-gray-500 mb-6">Create your first backup to secure your server.</p>
                  <button 
                    onClick={() => setActiveTab('create')}
                    className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors"
                  >
                    Create Backup
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {backups.map((backup: any) => (
                    <div key={backup._id} className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-2xl p-5 hover:border-blue-500/30 transition-colors group relative overflow-hidden">
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                          <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleDelete(backup._id)}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      <h3 className="font-bold text-gray-900 dark:text-white mb-1 truncate">
                        {backup.name}
                      </h3>
                      
                      <div className="flex flex-col gap-1 text-xs text-gray-500 mb-4">
                        <div className="flex items-center gap-2">
                            <Clock className="w-3 h-3" />
                            {new Date(backup.createdAt).toLocaleString()}
                        </div>
                        <div className="flex items-center gap-2">
                            <User className="w-3 h-3" />
                            {backup.createdBy || 'System'}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs text-gray-500 mb-6">
                        <div className="bg-gray-50 dark:bg-white/5 p-2 rounded-lg text-center">
                          <div className="font-bold text-gray-900 dark:text-white">{(backup.size / 1024).toFixed(1)}K</div>
                          <div>Size</div>
                        </div>
                        <div className="bg-gray-50 dark:bg-white/5 p-2 rounded-lg text-center">
                          <div className="font-bold text-gray-900 dark:text-white">{backup.roleCount || '-'}</div>
                          <div>Roles</div>
                        </div>
                         <div className="bg-gray-50 dark:bg-white/5 p-2 rounded-lg text-center">
                          <div className="font-bold text-gray-900 dark:text-white">{backup.channelCount || '-'}</div>
                          <div>Chans</div>
                        </div>
                      </div>

                      <button
                        onClick={() => openRestoreModal(backup)}
                        disabled={restoring}
                        className="w-full py-2.5 flex items-center justify-center gap-2 bg-gray-900 dark:bg-white text-white dark:text-black rounded-xl font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                      >
                        {restoring ? (
                          <span className="animate-spin">Ã¢Å’â€º</span>
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'automation' && (
            <motion.div
              key="automation"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-3xl mx-auto space-y-6"
            >
              {scheduleLoading ? (
                 <div className="text-center py-12 text-gray-500">Loading settings...</div>
              ) : (
                  <>
                  {/* Scheduled Backups Card */}
                  <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-2xl p-6">
                      <div className="flex items-start justify-between mb-6">
                          <div>
                              <h3 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                                  <Calendar className="w-6 h-6 text-blue-500" />
                                  Scheduled Backups
                              </h3>
                              <p className="text-gray-500 text-sm mt-1">Automatically take snapshots of your server.</p>
                          </div>
                          <div className="relative inline-block w-12 h-6 transition duration-200 ease-in-out rounded-full cursor-pointer">
                              <input 
                                  type="checkbox" 
                                  id="scheduleToggle" 
                                  className="absolute w-6 h-6 opacity-0 cursor-pointer"
                                  checked={schedule.enabled}
                                  onChange={(e) => setSchedule({...schedule, enabled: e.target.checked})}
                              />
                              <label 
                                  htmlFor="scheduleToggle" 
                                  className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors ${schedule.enabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'}`}
                              ></label>
                              <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transform transition-transform ${schedule.enabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                          </div>
                      </div>

                      <div className={`space-y-4 transition-opacity ${schedule.enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                          <div className="grid grid-cols-2 gap-4">
                              <button
                                  onClick={() => setSchedule({...schedule, frequency: 'daily'})}
                                  className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                                      schedule.frequency === 'daily'
                                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-blue-600'
                                      : 'border-gray-200 dark:border-white/10 hover:border-blue-300'
                                  }`}
                              >
                                  <div className="font-bold">Daily</div>
                                  <div className="text-xs opacity-70">Every 24 hours</div>
                              </button>
                              <button
                                  onClick={() => setSchedule({...schedule, frequency: 'weekly'})}
                                  className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                                      schedule.frequency === 'weekly'
                                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10 text-blue-600'
                                      : 'border-gray-200 dark:border-white/10 hover:border-blue-300'
                                  }`}
                              >
                                  <div className="font-bold">Weekly</div>
                                  <div className="text-xs opacity-70">Every 7 days</div>
                              </button>
                          </div>
                      </div>
                  </div>

                  {/* Triggers Card */}
                  <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-2xl p-6">
                      <div className="flex items-start justify-between mb-4">
                          <div>
                              <h3 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
                                  <Zap className="w-6 h-6 text-yellow-500" />
                                  Smart Triggers
                              </h3>
                              <p className="text-gray-500 text-sm mt-1">Create backups when important events happen.</p>
                          </div>
                      </div>

                      <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                              <div>
                                  <div className="font-bold text-gray-900 dark:text-white">Before Bot Updates</div>
                                  <div className="text-xs text-gray-500">Auto-backup when bot settings change</div>
                              </div>
                              <input 
                                  type="checkbox" 
                                  checked={schedule.autoOnBotUpdate}
                                  onChange={(e) => setSchedule({...schedule, autoOnBotUpdate: e.target.checked})}
                                  className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                              />
                          </div>
                      </div>
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end">
                      <button 
                          onClick={handleSaveSchedule}
                          disabled={savingSchedule}
                          className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-all flex items-center gap-2"
                      >
                          {savingSchedule ? <span className="animate-spin">Ã¢Å’â€º</span> : <Save className="w-5 h-5" />}
                          Save Automation Settings
                      </button>
                  </div>
                  </>
              )}
            </motion.div>
          )}

          {activeTab === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-2xl p-8 text-center">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Save className="w-10 h-10" />
                </div>
                
                <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2">Create New Snapshot</h2>
                <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
                  This will save all roles, channels, permissions, and server settings. 
                  You can restore to this point at any time.
                </p>

                <div className="bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 rounded-xl p-4 text-left mb-8 flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-500 flex-shrink-0" />
                  <div className="text-sm text-yellow-800 dark:text-yellow-200">
                    <span className="font-bold">Note:</span> Messages and member data (XP, warns) are backed up separately. This snapshot only includes server structure.
                  </div>
                </div>

                <button
                  onClick={handleCreateBackup}
                  disabled={creating}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold text-lg hover:shadow-lg hover:shadow-blue-500/25 transition-all active:scale-95 disabled:opacity-50 disabled:scale-100"
                >
                  {creating ? 'Creating Snapshot...' : 'Create Backup Now'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Restore Modal */}
        {restoreModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white dark:bg-[#1a1b1e] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
                >
                    <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
                        <h3 className="text-xl font-black text-gray-900 dark:text-white">Restore Options</h3>
                        <button onClick={() => setRestoreModalOpen(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    
                    <div className="p-6 space-y-4">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Choose what you want to restore from <strong>{selectedBackup?.name}</strong>.
                        </p>

                        <div className="space-y-2">
                            {[
                                { id: 'full', label: 'Full Server Restore', desc: 'Restores everything (Roles, Channels, Settings)', icon: Server },
                                { id: 'roles', label: 'Restore Roles Only', desc: 'Syncs roles and permissions', icon: ShieldCheck },
                                { id: 'channels', label: 'Restore Channels', desc: 'Recreates channels and categories', icon: Layers },
                                { id: 'permissions', label: 'Restore Permissions', desc: 'Updates channel overwrites', icon: Lock },
                                { id: 'settings', label: 'Restore Settings', desc: 'Server icon, name, verification level', icon: Settings },
                            ].map(option => (
                                <button
                                    key={option.id}
                                    onClick={() => setRestoreOptions({...restoreOptions, mode: option.id})}
                                    className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all ${
                                        restoreOptions.mode === option.id 
                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10' 
                                        : 'border-gray-200 dark:border-white/10 hover:border-blue-300'
                                    }`}
                                >
                                    <div className={`p-2 rounded-lg ${restoreOptions.mode === option.id ? 'bg-blue-500 text-white' : 'bg-gray-100 dark:bg-white/5 text-gray-500'}`}>
                                        <option.icon className="w-5 h-5" />
                                    </div>
                                    <div className="text-left">
                                        <div className={`font-bold ${restoreOptions.mode === option.id ? 'text-blue-700 dark:text-blue-300' : 'text-gray-900 dark:text-white'}`}>
                                            {option.label}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{option.desc}</div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Dangerous Toggle */}
                        {restoreOptions.mode === 'full' && (
                             <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-100 dark:border-red-500/20">
                                <input 
                                    type="checkbox" 
                                    id="clearToggle"
                                    checked={restoreOptions.clear}
                                    onChange={(e) => setRestoreOptions({...restoreOptions, clear: e.target.checked})}
                                    className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
                                />
                                <label htmlFor="clearToggle" className="text-sm text-red-800 dark:text-red-200">
                                    <strong>Clear existing items?</strong> (Dangerous: Deletes current channels/roles before restore)
                                </label>
                             </div>
                        )}
                    </div>

                    <div className="p-6 border-t border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-white/5 flex gap-3">
                        <button 
                            onClick={() => setRestoreModalOpen(false)}
                            className="flex-1 py-3 font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/10 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleRestoreSubmit}
                            disabled={restoring}
                            className="flex-1 py-3 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-lg shadow-blue-500/20 transition-all flex justify-center items-center gap-2"
                        >
                            {restoring ? 'Restoring...' : 'Confirm Restore'}
                        </button>
                    </div>
                </motion.div>
            </div>
        )}

      </div>
    </DashboardLayout>
  );
}
