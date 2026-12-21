import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IconButton } from '@/components/ui/IconButton';
import { toast } from '@/components/ui/Toast';
import type { StoredFontMeta } from '@/storage/fontDb';
import { BUILTIN_FONTS } from '@/storage/fontManager';
import { useFontStore } from '@/stores/fontStore';
import { useSettingsStore } from '@/stores/settingsStore';

const PREVIEW_SAMPLE = '天地玄黄，宇宙洪荒。0123';

function formatMb(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FontsTab() {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    fonts,
    totalBytes,
    importing,
    error,
    refreshList,
    ensureLoaded,
    importFile,
    deleteFont,
  } = useFontStore();
  const { settings, updateSettings } = useSettingsStore();

  const [deleteTarget, setDeleteTarget] = useState<StoredFontMeta | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  useEffect(() => {
    for (const f of fonts) {
      void ensureLoaded(f.id);
    }
  }, [fonts, ensureLoaded]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const meta = await importFile(file);
      updateSettings({ fontId: meta.id });
      toast.success(`已导入字体「${meta.name}」`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '导入字体失败');
    }
  };

  const handleSelectFont = async (fontId: string) => {
    const ok = await ensureLoaded(fontId);
    if (!ok) {
      toast.error('字体加载失败');
      return;
    }
    updateSettings({ fontId });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteFont(deleteTarget.id);
      toast.show(`已删除「${deleteTarget.name}」`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '删除字体失败');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="settings-panel">
      <div className="settings-group-head">
        <span className="settings-group-label tabular-nums">
          本地字体库 · {formatMb(totalBytes)}
        </span>
        <button
          type="button"
          disabled={importing}
          onClick={() => inputRef.current?.click()}
          className="ui-button ui-button--primary"
        >
          <Plus size={14} />
          <span>{importing ? '导入中…' : '导入字体'}</span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />
      </div>

      {error && (
        <div role="alert" className="settings-alert settings-alert--error">
          {error}
        </div>
      )}

      <section className="settings-group" aria-label="系统字体">
        <div className="settings-group-label">系统字体</div>
        <ul className="settings-list">
          {BUILTIN_FONTS.map((f) => {
            const active = settings.fontId === f.id;
            return (
              <li key={f.id} className={['font-row', active ? 'is-active' : ''].join(' ')}>
                <button
                  type="button"
                  onClick={() => void handleSelectFont(f.id)}
                  aria-pressed={active}
                  className="font-select"
                >
                  <span className="min-w-0 flex-1">
                    <span className="font-name">{f.name}</span>
                    <span
                      style={{ fontFamily: f.cssFamily }}
                      className="font-preview truncate"
                    >
                      {PREVIEW_SAMPLE}
                    </span>
                  </span>
                  {active && (
                    <span className="settings-selected">
                      <Check size={14} aria-hidden="true" />
                      <span className="sr-only">当前使用</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="settings-group" aria-label="已导入字体">
        <div className="settings-group-label">已导入字体 ({fonts.length})</div>
        {fonts.length === 0 ? (
          <div className="settings-empty">支持 TTF · OTF · WOFF · WOFF2</div>
        ) : (
          <ul className="settings-list">
            {fonts.map((f) => {
              const active = settings.fontId === f.id;
              return (
                <li key={f.id} className={['font-row', active ? 'is-active' : ''].join(' ')}>
                  <button
                    type="button"
                    onClick={() => void handleSelectFont(f.id)}
                    aria-pressed={active}
                    className="font-select"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="font-name truncate">{f.name}</span>
                        <span className="settings-badge">
                          {f.format} · {formatMb(f.size)}
                        </span>
                      </span>
                      <span
                        style={{ fontFamily: `"${f.family}", var(--font-serif)` }}
                        className="font-preview truncate"
                      >
                        {PREVIEW_SAMPLE}
                      </span>
                    </span>
                    {active && (
                      <span className="settings-selected">
                        <Check size={14} aria-hidden="true" />
                        <span className="sr-only">当前使用</span>
                      </span>
                    )}
                  </button>
                  <div className="endpoint-actions">
                    <IconButton
                      ariaLabel={`删除字体：${f.name}`}
                      tooltip="删除字体"
                      size="sm"
                      onClick={() => setDeleteTarget(f)}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="删除字体"
        message={
          deleteTarget
            ? `确认从本地字体库删除「${deleteTarget.name}」？`
            : ''
        }
        confirmLabel="删除"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
