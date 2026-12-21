import { useState } from 'react';
import { CloudDownload, CloudUpload } from 'lucide-react';
import { AppleSwitch } from '@/components/ui/AppleControls';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from '@/components/ui/Toast';
import { useSettingsStore } from '@/stores/settingsStore';

type SyncAction = 'pull' | 'push';

export function SyncTab() {
  const {
    settings,
    updateSettings,
    pullCloudConfig,
    pushCloudConfig,
  } = useSettingsStore();

  const [syncing, setSyncing] = useState<SyncAction | null>(null);
  const [confirmAction, setConfirmAction] = useState<SyncAction | null>(null);

  const runSync = async (action: SyncAction) => {
    if (syncing) return;
    setSyncing(action);
    try {
      if (action === 'pull') {
        const found = await pullCloudConfig();
        if (found) {
          toast.success('已从服务端恢复阅读设置');
        } else {
          toast.show('服务端暂无已保存配置');
        }
      } else {
        await pushCloudConfig();
        toast.success('已上传阅读设置至服务端');
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : action === 'pull'
            ? '拉取配置失败'
            : '上传配置失败'
      );
    } finally {
      setSyncing(null);
      setConfirmAction(null);
    }
  };

  return (
    <div className="settings-panel">
      <div className="settings-card">
        <div className="settings-row">
          <div className="min-w-0">
            <div className="settings-row-title">自动同步阅读设置</div>
          </div>
          <AppleSwitch
            checked={settings.autoSyncReadConfig}
            onCheckedChange={(autoSyncReadConfig) =>
              updateSettings({ autoSyncReadConfig })
            }
            ariaLabel="自动同步阅读设置"
            surface="ui"
          />
        </div>

        <div className="settings-row settings-row--actions">
          <button
            type="button"
            disabled={syncing !== null}
            onClick={() => setConfirmAction('pull')}
            className="ui-button ui-button--secondary"
          >
            <CloudDownload size={15} />
            <span>{syncing === 'pull' ? '拉取中…' : '恢复设置'}</span>
          </button>
          <button
            type="button"
            disabled={syncing !== null}
            onClick={() => setConfirmAction('push')}
            className="ui-button ui-button--primary"
          >
            <CloudUpload size={15} />
            <span>{syncing === 'push' ? '上传中…' : '备份设置'}</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmAction === 'pull' ? '恢复云端设置' : '备份本地设置'}
        message={
          confirmAction === 'pull'
            ? '将从服务端恢复阅读设置并覆盖本地排版偏好，书架视图与自动同步设置保持不变。'
            : '将用本地阅读设置覆盖服务端已保存的配置。'
        }
        confirmLabel={confirmAction === 'pull' ? '恢复' : '备份'}
        destructive={confirmAction === 'pull'}
        busy={syncing !== null}
        onConfirm={() => {
          if (confirmAction) return runSync(confirmAction);
        }}
      />
    </div>
  );
}
