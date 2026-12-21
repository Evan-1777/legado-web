import { useState } from 'react';
import { CloudDownload, CloudUpload } from 'lucide-react';
import { AppleSwitch } from '@/components/ui/AppleControls';
import { toast } from '@/components/ui/Toast';
import { useSettingsStore } from '@/stores/settingsStore';

export function SyncTab() {
  const {
    settings,
    updateSettings,
    pullCloudConfig,
    pushCloudConfig,
  } = useSettingsStore();

  const [syncing, setSyncing] = useState<'pull' | 'push' | null>(null);

  const handlePull = async () => {
    if (syncing) return;
    setSyncing('pull');
    try {
      const found = await pullCloudConfig();
      if (found) {
        toast.success('已从服务端恢复阅读设置');
      } else {
        toast.show('服务端暂无已保存配置');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '拉取配置失败');
    } finally {
      setSyncing(null);
    }
  };

  const handlePush = async () => {
    if (syncing) return;
    setSyncing('push');
    try {
      await pushCloudConfig();
      toast.success('已上传阅读设置至服务端');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '上传配置失败');
    } finally {
      setSyncing(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Cloud ReadConfig Sync */}
      <div className="overflow-hidden rounded-[var(--ui-radius-card)] bg-[var(--ui-surface-panel)]">
        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
          <span className="text-[14px] font-medium text-[var(--ui-text-primary)]">
            自动同步阅读设置
          </span>
          <AppleSwitch
            checked={settings.autoSyncReadConfig}
            onCheckedChange={(autoSyncReadConfig) =>
              updateSettings({ autoSyncReadConfig })
            }
            ariaLabel="自动同步阅读设置"
            surface="ui"
          />
        </div>

        <div
          className="flex items-center justify-end gap-2 px-4 py-3"
          style={{ borderTop: '1px solid var(--ui-border-subtle)' }}
        >
          <button
            type="button"
            disabled={syncing !== null}
            onClick={() => void handlePull()}
            className="touch-hit-target inline-flex h-8 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-3.5 text-[12.5px] font-medium text-[var(--ui-text-primary)] hover:bg-[var(--ui-surface-interactive-active)] disabled:opacity-50"
          >
            <CloudDownload size={14} strokeWidth={1.75} />
            <span>{syncing === 'pull' ? '拉取中…' : '恢复设置'}</span>
          </button>
          <button
            type="button"
            disabled={syncing !== null}
            onClick={() => void handlePush()}
            className="touch-hit-target inline-flex h-8 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-accent-solid)] px-3.5 text-[12.5px] font-medium text-[var(--ui-accent-contrast)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-50"
          >
            <CloudUpload size={14} strokeWidth={1.75} />
            <span>{syncing === 'push' ? '上传中…' : '备份设置'}</span>
          </button>
        </div>
      </div>

    </div>
  );
}
