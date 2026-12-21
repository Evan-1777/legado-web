import * as Tabs from '@radix-ui/react-tabs';
import { GlassModal } from '@/components/ui/GlassModal';
import { ConnectionTab } from './ConnectionTab';
import { FontsTab } from './FontsTab';
import { PreferencesTab } from './PreferencesTab';
import { SyncTab } from './SyncTab';

export type SettingsTabId = 'preferences' | 'connection' | 'fonts' | 'sync';

export interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: SettingsTabId;
  onTabChange: (tab: SettingsTabId) => void;
}

export function SettingsModal({
  open,
  onOpenChange,
  activeTab,
  onTabChange,
}: SettingsModalProps) {
  return (
    <GlassModal open={open} onOpenChange={onOpenChange} title="设置" size="md">
      <Tabs.Root
        value={activeTab}
        onValueChange={(val) => onTabChange(val as SettingsTabId)}
        className="flex flex-col gap-4 p-5"
      >
        <Tabs.List className="settings-tabs">
          <Tabs.Trigger value="preferences">通用</Tabs.Trigger>
          <Tabs.Trigger value="fonts">字体库</Tabs.Trigger>
          <Tabs.Trigger value="sync">同步</Tabs.Trigger>
          <Tabs.Trigger value="connection">连接</Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="preferences">
          <PreferencesTab />
        </Tabs.Content>
        <Tabs.Content value="connection" className="outline-none">
          <ConnectionTab />
        </Tabs.Content>
        <Tabs.Content value="fonts" className="outline-none">
          <FontsTab />
        </Tabs.Content>
        <Tabs.Content value="sync" className="outline-none">
          <SyncTab />
        </Tabs.Content>
      </Tabs.Root>
    </GlassModal>
  );
}
