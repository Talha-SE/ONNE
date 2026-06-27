import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { 
  Languages, 
  Shield, 
  Check, 
  ChevronDown,
  Sparkles,
  Hash,
  Globe,
  AlertCircle,
  Plus,
  X,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchGuildChannels, fetchTranslationSettings, updateTranslationSettings } from '@/utils/api';
import { toast } from 'react-hot-toast';
import Link from 'next/link';

interface CustomSelectProps {
  label?: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  placeholder?: string;
  icon?: any;
}

const CustomSelect = ({ label, value, options, onChange, isOpen, onToggle, placeholder = "Select an option", icon: Icon }: CustomSelectProps) => {
  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className={`relative ${isOpen ? 'z-[1001]' : 'z-0'}`}>
      {label && <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 uppercase tracking-wider">{label}</label>}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={`w-full flex items-center justify-between px-5 py-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl transition-all duration-200 hover:bg-gray-50 dark:hover:bg-white/10 ${
          isOpen ? 'ring-4 ring-blue-500/10 border-blue-500/50' : ''
        }`}
      >
        <div className="flex items-center gap-3 truncate">
          {Icon && <Icon className="w-5 h-5 text-gray-400" />}
          <span className={`text-base truncate ${selectedOption ? 'text-gray-900 dark:text-white font-bold' : 'text-gray-500'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute z-[100] w-full mt-2 p-2 bg-card border border-border/50 dark:border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
          >
            <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1">
              {options.length > 0 ? (
                options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      onToggle();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-colors ${
                      value === opt.value 
                        ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold' 
                        : 'hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <span className="text-sm font-medium">{opt.label}</span>
                    {value === opt.value && <Check className="w-4 h-4" />}
                  </button>
                ))
              ) : (
                <div className="py-4 text-center text-xs text-gray-500">No options available</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function AITranslation() {
  const [settings, setSettings] = useState({
    enabled: false,
    targetLanguages: ['English'] as string[],
    model: 'small',
    channels: [] as string[],
    scope: 'selected'
  });
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [initialSettings, setInitialSettings] = useState<any>(null);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [customLang, setCustomLang] = useState('');
  const [meta, setMeta] = useState<{
    plan?: string;
    usage?: { translationMonthlyUsed?: number; translationRemaining?: number | null };
    limits?: { translationMonthlyLimit?: number | null };
    pricingPath?: string;
  } | null>(null);

  const hasChanges = initialSettings && (
    settings.enabled !== initialSettings.enabled ||
    settings.model !== initialSettings.model ||
    settings.scope !== initialSettings.scope ||
    JSON.stringify([...settings.targetLanguages].sort()) !== JSON.stringify([...initialSettings.targetLanguages].sort()) ||
    JSON.stringify([...settings.channels].sort()) !== JSON.stringify([...initialSettings.channels].sort())
  );

  const modelOptions = [
    { label: 'Small (Fast & Efficient)', value: 'small' },
    { label: 'Medium (Balanced)', value: 'medium' },
    { label: 'Large (Most Accurate)', value: 'large' }
  ];

  const languageOptions = [
    { label: 'English', value: 'English' },
    { label: 'Spanish', value: 'Spanish' },
    { label: 'French', value: 'French' },
    { label: 'German', value: 'German' },
    { label: 'Chinese', value: 'Chinese' },
    { label: 'Japanese', value: 'Japanese' },
    { label: 'Korean', value: 'Korean' },
    { label: 'Russian', value: 'Russian' },
    { label: 'Portuguese', value: 'Portuguese' },
    { label: 'Italian', value: 'Italian' }
  ];

  const loadData = useCallback(async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;

    setLoading(true);
    try {
      const [settingsData, channelsData] = await Promise.all([
        fetchTranslationSettings(savedGuildId),
        fetchGuildChannels(savedGuildId)
      ]);
      
      // Handle legacy targetLanguage or ensure targetLanguages exists
      const normalizedSettings = {
        ...settingsData,
        targetLanguages: settingsData.targetLanguages || (settingsData.targetLanguage ? [settingsData.targetLanguage] : ['English'])
      };
      
      setSettings(normalizedSettings);
      setInitialSettings(normalizedSettings);
      setMeta(settingsData._meta || null);
      setChannels((channelsData || []).filter((channel: any) => channel.type !== 4));
    } catch (error) {
      console.error('Error loading translation data:', error);
      toast.error('Failed to load translation settings');
    } finally {
      setLoading(false);
    }
  }, []);

  const addLanguage = (lang: string) => {
    if (!lang || settings.targetLanguages.includes(lang)) return;
    setSettings({
      ...settings,
      targetLanguages: [...settings.targetLanguages, lang]
    });
  };

  const removeLanguage = (lang: string) => {
    if (settings.targetLanguages.length <= 1) {
      toast.error('At least one target language is required');
      return;
    }
    setSettings({
      ...settings,
      targetLanguages: settings.targetLanguages.filter(l => l !== lang)
    });
  };

  useEffect(() => {
    loadData();
    const handleGuildChange = () => loadData();
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadData]);

  const handleSave = async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) return;

    setSaving(true);
    try {
      await updateTranslationSettings(savedGuildId, settings);
      setInitialSettings(settings);
      toast.success('Translation settings updated!');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleChannel = (channelId: string) => {
    const newChannels = settings.channels.includes(channelId)
      ? settings.channels.filter(id => id !== channelId)
      : [...settings.channels, channelId];
    setSettings({ ...settings, channels: newChannels });
  };

  const toggleAllChannels = () => {
    if (settings.channels.length === channels.length) {
      setSettings({ ...settings, channels: [] });
    } else {
      setSettings({ ...settings, channels: channels.map(c => c.id) });
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Loading translation settings..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Head>
        <title>AI Translation | Saya Dashboard</title>
      </Head>

      <div className="p-3 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-4 sm:space-y-8 pb-24 sm:pb-8">
        {meta && (
          <div className="rounded-2xl border border-indigo-200/40 dark:border-indigo-500/20 bg-indigo-50 dark:bg-indigo-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-sm text-indigo-700 dark:text-indigo-200 font-medium">
              Plan: <strong className="uppercase">{meta.plan || 'free'}</strong> | Translation usage:{' '}
              <strong>
                {meta.usage?.translationMonthlyUsed ?? 0}
                {meta.limits?.translationMonthlyLimit == null ? ' / unlimited' : ` / ${meta.limits.translationMonthlyLimit}`}
              </strong>
            </div>
            {meta.limits?.translationMonthlyLimit != null && (meta.usage?.translationRemaining ?? 0) <= 0 && (
              <Link
                href={meta.pricingPath || '/pricing'}
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors"
              >
                Upgrade Plan
              </Link>
            )}
          </div>
        )}

        {/* Header & Main Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2 sm:gap-3">
              <Languages className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 text-indigo-500" />
              AI Translation
            </h1>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mt-2 font-medium max-w-2xl">
              Automatically translate messages in your server using advanced AI models. Configure languages, channels, and model strength below.
            </p>
          </motion.div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className={`hidden md:flex items-center gap-2 px-8 py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl transition-all ${
              saving || !hasChanges
                ? 'bg-gray-100 dark:bg-white/5 text-gray-400 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/25'
            }`}
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
            {saving ? 'Saving...' : !hasChanges ? 'Saved' : 'Save Changes'}
          </motion.button>
        </div>

        {/* Status Card - The "Master Switch" */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`relative overflow-hidden rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border transition-all duration-300 ${
            settings.enabled 
              ? 'bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 border-indigo-500/20' 
              : 'bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/5'
          }`}
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-4 sm:gap-6">
              <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center transition-colors ${
                settings.enabled ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-gray-200 dark:bg-white/10 text-gray-400'
              }`}>
                <Sparkles className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">
                  Translation Status
                </h2>
                <p className="text-gray-500 dark:text-gray-400 font-medium">
                  {settings.enabled 
                    ? 'AI Translation is currently active and processing messages.' 
                    : 'Translation is disabled. Turn it on to configure settings.'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setSettings({ ...settings, enabled: !settings.enabled })}
              className={`relative inline-flex h-9 w-16 items-center rounded-full transition-colors focus:outline-none focus:ring-4 focus:ring-indigo-500/20 ${
                settings.enabled ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-white/10'
              }`}
            >
              <span className={`inline-block h-7 w-7 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                settings.enabled ? 'translate-x-8' : 'translate-x-1'
              }`} />
            </button>
          </div>
        </motion.div>

        {/* Main Configuration Grid */}
        <AnimatePresence>
          {settings.enabled && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8"
            >
              {/* Left Column: Configuration (Languages & Model) - Span 7 */}
              <div className="lg:col-span-7 space-y-4 sm:space-y-8">
                {/* Target Languages */}
                <div className="bg-white dark:bg-[#0B1120] rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border border-gray-100 dark:border-white/5 shadow-xl">
                  <div className="flex items-center gap-4 mb-6 sm:mb-8">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Globe className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Target Languages</h3>
                      <p className="text-sm text-gray-500 font-medium">Select languages to translate messages into</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex flex-wrap gap-3 min-h-[60px] p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-dashed border-gray-200 dark:border-white/10">
                      {settings.targetLanguages.length === 0 && (
                        <div className="w-full text-center text-gray-400 text-sm py-2">
                          No languages selected. Add one below!
                        </div>
                      )}
                      <AnimatePresence>
                        {settings.targetLanguages.map((lang) => (
                          <motion.div
                            key={lang}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/20"
                          >
                            {lang}
                            <button 
                              onClick={() => removeLanguage(lang)}
                              className="hover:bg-white/20 rounded-full p-0.5 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <CustomSelect
                        value=""
                        options={languageOptions.filter(opt => !settings.targetLanguages.includes(opt.value))}
                        onChange={(val) => addLanguage(val)}
                        isOpen={activeDropdown === 'language'}
                        onToggle={() => setActiveDropdown(activeDropdown === 'language' ? null : 'language')}
                        icon={Globe}
                        placeholder="Select language..."
                      />
                      
                      <div className="relative group">
                        <input
                          type="text"
                          value={customLang}
                          onChange={(e) => setCustomLang(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addLanguage(customLang);
                              setCustomLang('');
                            }
                          }}
                          placeholder="Type custom language..."
                          className="w-full px-5 py-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl text-base font-bold text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all pr-12 group-hover:border-indigo-500/30"
                        />
                        <button
                          onClick={() => {
                            addLanguage(customLang);
                            setCustomLang('');
                          }}
                          disabled={!customLang}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-indigo-500/10 text-indigo-500 rounded-xl hover:bg-indigo-500 hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Model */}
                <div className="bg-white dark:bg-[#0B1120] rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border border-gray-100 dark:border-white/5 shadow-xl">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-purple-100 dark:bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
                      <Shield className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">AI Model</h3>
                      <p className="text-sm text-gray-500 font-medium">Choose the intelligence level</p>
                    </div>
                  </div>
                  
                  <CustomSelect
                    value={settings.model}
                    options={modelOptions}
                    onChange={(val) => setSettings({ ...settings, model: val })}
                    isOpen={activeDropdown === 'model'}
                    onToggle={() => setActiveDropdown(activeDropdown === 'model' ? null : 'model')}
                    icon={Sparkles}
                    placeholder="Select model"
                  />
                  
                  <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-500/10 flex gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-sm text-blue-700 dark:text-blue-300 font-medium leading-relaxed">
                      Using <strong>{modelOptions.find(m => m.value === settings.model)?.label}</strong>. Larger models are more accurate but may be slower.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Channels - Span 5 */}
              <div className="lg:col-span-5 space-y-4 sm:space-y-8">
                <div className="bg-white dark:bg-[#0B1120] rounded-3xl sm:rounded-[2.5rem] p-4 sm:p-8 border border-gray-100 dark:border-white/5 shadow-xl h-full flex flex-col">
                  <div className="flex items-center justify-between mb-6 sm:mb-8">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-pink-100 dark:bg-pink-500/10 flex items-center justify-center text-pink-600 dark:text-pink-400">
                        <Hash className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">Channels</h3>
                        <p className="text-sm text-gray-500 font-medium">Where to translate?</p>
                      </div>
                    </div>
                  </div>

                  {/* Scope Toggles */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl mb-6">
                    <button
                      onClick={() => setSettings({ ...settings, scope: 'all' })}
                      className={`py-3 rounded-xl text-sm font-bold transition-all ${
                        settings.scope === 'all'
                          ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      All Channels
                    </button>
                    <button
                      onClick={() => setSettings({ ...settings, scope: 'selected' })}
                      className={`py-3 rounded-xl text-sm font-bold transition-all ${
                        settings.scope === 'selected'
                          ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-white shadow-sm'
                          : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      Specific
                    </button>
                  </div>

                  {/* Channel List */}
                  <div className="flex-1 overflow-y-auto custom-scrollbar min-h-[300px] max-h-[600px]">
                    {settings.scope === 'all' ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-3xl">
                        <div className="w-16 h-16 bg-green-100 dark:bg-green-500/10 rounded-full flex items-center justify-center text-green-500 mb-4">
                          <Globe className="w-8 h-8" />
                        </div>
                        <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Global Translation</h4>
                        <p className="text-gray-500 text-sm max-w-[200px]">
                          All current and future channels will be automatically translated.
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
                            className="text-xs font-bold text-indigo-500 hover:text-indigo-600 transition-colors"
                          >
                            {settings.channels.length === channels.length ? 'Deselect All' : 'Select All'}
                          </button>
                        </div>
                        {channels.map((channel) => (
                          <button
                            key={channel.id}
                            onClick={() => toggleChannel(channel.id)}
                            className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-200 group ${
                              settings.channels.includes(channel.id)
                                ? 'bg-indigo-50 dark:bg-indigo-500/10 border-indigo-500/50'
                                : 'bg-white dark:bg-white/5 border-gray-100 dark:border-white/5 hover:border-indigo-200 dark:hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Hash className={`w-4 h-4 ${
                                settings.channels.includes(channel.id) ? 'text-indigo-500' : 'text-gray-400'
                              }`} />
                              <span className={`text-sm font-bold ${
                                settings.channels.includes(channel.id) ? 'text-gray-900 dark:text-white' : 'text-gray-500'
                              }`}>
                                {channel.name}
                              </span>
                            </div>
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                              settings.channels.includes(channel.id)
                                ? 'bg-indigo-500 border-indigo-500'
                                : 'border-gray-300 dark:border-white/20 group-hover:border-indigo-400'
                            }`}>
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

        {/* Mobile Save Button (Sticky Bottom) */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-[#0B1120] border-t border-gray-200 dark:border-white/10 z-50">
          <button
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold uppercase tracking-widest transition-all shadow-lg ${
              saving || !hasChanges
                ? 'bg-gray-100 dark:bg-white/5 text-gray-400'
                : 'bg-indigo-600 text-white shadow-indigo-500/25'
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
