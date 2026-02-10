import { MessageSquare } from 'lucide-react';
import LanguageSelector from './LanguageSelector';
import { languageOptions } from '../utils/languageUtils';

interface SettingsSectionProps {
  settings: any;
  channels?: any[];
  rolesList?: any[];
  onUpdate: (updates: any) => void;
}

export default function SettingsSection({ settings, onUpdate }: SettingsSectionProps) {
  return (
    <div className="space-y-6">
      {/* Bot Language Settings */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm transition-shadow hover:shadow-md p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-lg dark:text-white">Bot Language</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Set the language for bot messages in your server</p>
            </div>
          </div>
        </div>

        <div className="max-w-md">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Language
          </label>
          <LanguageSelector
            value={settings?.language || 'en'}
            onChange={(value) => onUpdate({ language: value })}
            options={languageOptions}
          />
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              This will affect all automated messages sent by the bot.
          </p>
        </div>
      </div>
    </div>
  );
}
