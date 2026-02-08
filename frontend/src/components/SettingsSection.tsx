
interface SettingsSectionProps {
  settings: any;
  channels?: any[];
  rolesList?: any[];
  onUpdate: (updates: any) => void;
}

export default function SettingsSection(_props: SettingsSectionProps) {
  return (
    <div className="space-y-4">
      <div className="text-center p-8 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
        <p className="text-gray-500 dark:text-gray-400">
          Role settings have been moved to the <span className="font-semibold text-indigo-600 dark:text-indigo-400">Roles</span> tab.
        </p>
      </div>
    </div>
  );
}
