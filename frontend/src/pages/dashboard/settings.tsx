import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import SettingsSection from '@/components/SettingsSection';
import LanguageSettings from '@/components/LanguageSettings';
import LoadingScreen from '@/components/LoadingScreen';
import { 
  Save, 
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { fetchGuildSettings, updateGuildSettings, fetchGuildChannels, fetchGuildRoles } from '@/utils/api';

export default function Settings() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);

  const loadSettings = useCallback(async (guildId: string) => {
    setLoading(true);
    try {
      const [settingsData, channelsData, rolesData] = await Promise.all([
        fetchGuildSettings(guildId),
        fetchGuildChannels(guildId),
        fetchGuildRoles(guildId)
      ]);
      setSettings(settingsData);
      setChannels(channelsData || []);
      setRoles(rolesData || []);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (savedGuildId) {
      setSelectedGuildId(savedGuildId);
      loadSettings(savedGuildId);
    }

    const handleGuildChange = (e: any) => {
      const guildId = e.detail?.guildId;
      if (guildId) {
        setSelectedGuildId(guildId);
        loadSettings(guildId);
      }
    };
    
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadSettings]);

  const handleUpdate = (updates: any) => {
    setSettings((prev: any) => ({ ...prev, ...updates }));
  };

  const handleSave = async () => {
    if (!selectedGuildId || !settings) return;

    setSaving(true);
    try {
      await updateGuildSettings(selectedGuildId, settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!selectedGuildId) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-96 text-center">
          <h2 className="text-2xl font-bold mb-3">Select a Server</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Select a server to configure settings.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <>
      <Head>
        <title>Settings - ONNE</title>
      </Head>

      <DashboardLayout>
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">Settings</h1>
              <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                Configure your bot and server preferences
              </p>
            </div>
            
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  <span>Saving...</span>
                </>
              ) : saved ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>

          {/* Alert */}
          <div className="p-3 sm:p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-indigo-900 dark:text-indigo-100">
              Changes will take effect immediately after saving. Make sure to test your configurations in a private channel first.
            </div>
          </div>

          {/* Settings Sections */}
          {loading ? (
            <LoadingScreen message="Loading settings..." />
          ) : (
            <div className="space-y-4 sm:space-y-8">
              <LanguageSettings />
              <SettingsSection 
                settings={settings || {}} 
                channels={channels}
                rolesList={roles}
                onUpdate={handleUpdate} 
              />
            </div>
          )}
        </div>
      </DashboardLayout>
    </>
  );
}
