import { useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from '@/components/ui/Toast';
import { useSettingsStore, type UiTheme } from '@/stores/settingsStore';

const UI_THEMES: { value: UiTheme; label: string; Icon: typeof Sun }[] = [
  { value: 'system', label: '跟随系统', Icon: Monitor },
  { value: 'light', label: '浅色', Icon: Sun },
  { value: 'dark', label: '深色', Icon: Moon },
];

export function PreferencesTab() {
  const { settings, updateSettings, resetAllSettings } = useSettingsStore();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="preferences">
      <fieldset>
        <legend>界面外观</legend>
        <div className="appearance-options">
          {UI_THEMES.map(({value, label, Icon}) => (
            <label key={value}>
              <input type="radio" name="ui-theme" value={value} checked={settings.uiTheme === value}
                onChange={() => updateSettings({ uiTheme: value })} />
              <Icon size={20} aria-hidden="true" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="reset-preferences" onClick={() => setConfirmReset(true)}>重置全部偏好</button>
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="重置本地偏好"
        message="确认将外观、排版、边距及书架视图恢复为默认设置？已导入的本地字体与服务端点将保留。"
        confirmLabel="重置"
        destructive
        onConfirm={() => {
          resetAllSettings();
          setConfirmReset(false);
          toast.show('已恢复全部默认偏好');
        }}
      />
    </div>
  );
}
