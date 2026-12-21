import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2, Wifi } from 'lucide-react';
import { isLikelyMixedContent, resolveWsUrl } from '@/api/endpoint';
import type { EndpointConfig, EndpointMode } from '@/api/types';
import { CapsuleTabs } from '@/components/ui/AppleControls';
import { IconButton } from '@/components/ui/IconButton';
import { toast } from '@/components/ui/Toast';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';

export function ConnectionTab() {
  const {
    endpoints,
    activeEndpointId,
    status,
    lastResult,
    selectEndpoint,
    upsertEndpoint,
    removeEndpoint,
    probe,
  } = useConnectionStore();
  const refreshBookshelf = useBookshelfStore((s) => s.refresh);

  const active = endpoints.find((e) => e.id === activeEndpointId) ?? endpoints[0];

  const [editingId, setEditingId] = useState<string | undefined>(active.id);
  const [name, setName] = useState(active.name);
  const [mode, setMode] = useState<EndpointMode>(active.mode);
  const [baseUrl, setBaseUrl] = useState(active.baseUrl);
  const [wsUrl, setWsUrl] = useState(active.wsUrl ?? '');
  const [wsPortOffset, setWsPortOffset] = useState(
    String(active.wsPortOffset ?? 1)
  );
  const [baseUrlError, setBaseUrlError] = useState<string | null>(null);
  const baseUrlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const target = endpoints.find((e) => e.id === activeEndpointId) ?? endpoints[0];
    if (!target) return;
    setEditingId(target.id);
    setName(target.name);
    setMode(target.mode);
    setBaseUrl(target.baseUrl);
    setWsUrl(target.wsUrl ?? '');
    setWsPortOffset(String(target.wsPortOffset ?? 1));
    setBaseUrlError(null);
  }, [activeEndpointId, endpoints]);

  const draftEndpoint: EndpointConfig = {
    id: editingId || 'draft',
    name: name.trim() || (mode === 'proxy' ? '同源反代' : '局域网直连'),
    mode,
    baseUrl: baseUrl.trim(),
    wsUrl: wsUrl.trim() || undefined,
    wsPortOffset: mode === 'direct' ? Number(wsPortOffset) || 1 : undefined,
  };

  const mixedWarning = isLikelyMixedContent(draftEndpoint);

  let derivedWsPreview = '';
  try {
    if (draftEndpoint.baseUrl) {
      derivedWsPreview = resolveWsUrl(draftEndpoint, '/searchBook');
    }
  } catch {
    derivedWsPreview = '';
  }

  const validateBaseUrl = (): boolean => {
    if (!baseUrl.trim()) {
      setBaseUrlError('请填写服务地址');
      baseUrlInputRef.current?.focus();
      return false;
    }
    setBaseUrlError(null);
    return true;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBaseUrl()) return;
    const saved = upsertEndpoint({
      id: editingId,
      name: draftEndpoint.name,
      mode: draftEndpoint.mode,
      baseUrl: draftEndpoint.baseUrl,
      wsUrl: draftEndpoint.wsUrl,
      wsPortOffset: draftEndpoint.wsPortOffset,
    });
    selectEndpoint(saved.id);
    toast.success('已保存服务连接');
    void refreshBookshelf();
  };

  const handleNew = () => {
    setEditingId(undefined);
    setName('');
    setMode('direct');
    setBaseUrl('http://192.168.1.24:1122');
    setWsUrl('');
    setWsPortOffset('1');
    setBaseUrlError(null);
  };

  const handleTest = async () => {
    if (!validateBaseUrl()) return;
    const res = await probe(draftEndpoint);
    if (res.ok) {
      toast.success(`连接正常 · ${res.latencyMs}ms`);
    } else if (res.error) {
      toast.error(res.error);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Saved Endpoints */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-medium text-[var(--ui-text-secondary)]">
            已保存端点
          </span>
          <button
            type="button"
            onClick={handleNew}
            className="touch-hit-target inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--ui-accent-text)] hover:opacity-80"
          >
            <Plus size={14} strokeWidth={1.75} />
            <span>新增</span>
          </button>
        </div>

        <div className="overflow-hidden rounded-[var(--ui-radius-card)] bg-[var(--ui-surface-panel)]">
          {endpoints.map((ep, idx) => {
            const isSelected = ep.id === activeEndpointId;
            return (
              <article
                key={ep.id}
                style={idx > 0 ? { borderTop: '1px solid var(--ui-border-subtle)' } : undefined}
                className="flex items-center justify-between gap-2 px-2 py-1.5 transition-colors hover:bg-[var(--ui-surface-interactive-hover)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    selectEndpoint(ep.id);
                    void refreshBookshelf();
                  }}
                  aria-pressed={isSelected}
                  className="min-w-0 flex-1 rounded-[var(--ui-radius-ctrl)] px-1.5 py-1 text-left"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-medium text-[var(--ui-text-primary)]">
                      {ep.name}
                    </span>
                    <span className="rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ui-text-secondary)]">
                      {ep.mode === 'proxy' ? '反代' : '直连'}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[12px] text-[var(--ui-text-secondary)]">
                    {ep.baseUrl}
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  {isSelected && (
                    <span
                      aria-label="当前端点"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)]"
                    >
                      <Check size={14} strokeWidth={1.75} />
                    </span>
                  )}
                  {endpoints.length > 1 && (
                    <IconButton
                      ariaLabel={`删除端点：${ep.name}`}
                      size="sm"
                      onClick={() => {
                        const wasActive = ep.id === activeEndpointId;
                        removeEndpoint(ep.id);
                        if (wasActive) void refreshBookshelf();
                      }}
                    >
                      <Trash2 size={14} strokeWidth={1.75} className="text-[var(--ui-text-secondary)]" />
                    </IconButton>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Edit / Create Endpoint Form */}
      <form onSubmit={handleSave} noValidate className="flex flex-col gap-3">
        <CapsuleTabs<EndpointMode>
          role="group"
          ariaLabel="连接模式"
          value={mode}
          fullWidth={false}
          options={[
            { value: 'direct', label: '局域网直连' },
            { value: 'proxy', label: '反代路径' },
          ]}
          onChange={setMode}
          className="self-start"
        />

        <div className="grid grid-cols-1 gap-3 min-[600px]:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ui-text-secondary)]">
              名称
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'proxy' ? 'VPS 反代' : '客厅手机'}
              style={{ borderColor: 'var(--ui-border-default)' }}
              className="h-[38px] rounded-[var(--ui-radius-ctrl)] border bg-[var(--ui-surface-panel)] px-3 text-[13.5px] focus:border-[var(--ui-border-focus)] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[var(--ui-text-secondary)]">
              {mode === 'proxy' ? 'HTTP 反代路径' : 'HTTP 服务地址'}
            </span>
            <input
              ref={baseUrlInputRef}
              type="text"
              value={baseUrl}
              aria-invalid={Boolean(baseUrlError)}
              aria-describedby={baseUrlError ? 'connection-base-url-error' : undefined}
              onChange={(e) => {
                setBaseUrl(e.target.value);
                if (baseUrlError && e.target.value.trim()) setBaseUrlError(null);
              }}
              placeholder={
                mode === 'proxy' ? '/api/legado' : 'http://192.168.1.24:1122'
              }
              style={{
                borderColor: baseUrlError
                  ? 'var(--ui-status-danger-border)'
                  : 'var(--ui-border-default)',
              }}
              className="h-[38px] rounded-[var(--ui-radius-ctrl)] border bg-[var(--ui-surface-panel)] px-3 text-[13.5px] focus:border-[var(--ui-border-focus)] focus:outline-none"
            />
            {baseUrlError && (
              <span
                id="connection-base-url-error"
                role="alert"
                className="text-[12px] text-[var(--ui-status-danger-fg)]"
              >
                {baseUrlError}
              </span>
            )}
          </label>
        </div>

        <details
          open={mode === 'proxy' || Boolean(wsUrl.trim()) || (mode === 'direct' && Number(wsPortOffset) !== 1)}
          className="rounded-[var(--ui-radius-ctrl)] bg-[var(--ui-surface-subtle)] px-3 py-2"
        >
          <summary className="cursor-pointer select-none text-[12px] font-medium text-[var(--ui-text-secondary)]">
            WebSocket 参数
          </summary>
          <div className="mt-2.5 grid grid-cols-1 gap-3 min-[600px]:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[var(--ui-text-secondary)]">
                {mode === 'proxy' ? 'WebSocket 反代路径' : '自定义 WS 地址'}
              </span>
              <input
                type="text"
                value={wsUrl}
                onChange={(e) => setWsUrl(e.target.value)}
                placeholder={mode === 'proxy' ? '/ws/legado' : '留空默认端口 +1'}
                style={{ borderColor: 'var(--ui-border-default)' }}
                className="h-[38px] rounded-[var(--ui-radius-ctrl)] border bg-[var(--ui-surface-panel)] px-3 text-[13.5px] focus:border-[var(--ui-border-focus)] focus:outline-none"
              />
            </label>

            {mode === 'direct' && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[var(--ui-text-secondary)]">
                  WS 端口偏移
                </span>
                <input
                  type="number"
                  value={wsPortOffset}
                  onChange={(e) => setWsPortOffset(e.target.value)}
                  style={{ borderColor: 'var(--ui-border-default)' }}
                  className="h-[38px] rounded-[var(--ui-radius-ctrl)] border bg-[var(--ui-surface-panel)] px-3 text-[13.5px] tabular-nums focus:border-[var(--ui-border-focus)] focus:outline-none"
                />
              </label>
            )}
          </div>
          {derivedWsPreview && (
            <div className="mt-2 truncate font-[var(--ui-font-mono)] text-[11.5px] text-[var(--ui-text-muted)]">
              {derivedWsPreview}
            </div>
          )}
        </details>

        {mixedWarning && (
          <div className="rounded-[var(--ui-radius-card)] bg-[var(--ui-status-danger-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--ui-status-danger-fg)]">
            当前页面为 HTTPS，直连 HTTP 局域网地址会被浏览器 Mixed Content 拦截。
          </div>
        )}

        {lastResult && (
          <div
            className={[
              'rounded-[var(--ui-radius-card)] px-3.5 py-2.5 text-[12.5px] tabular-nums',
              lastResult.ok
                ? 'bg-[var(--ui-status-success-bg)] text-[var(--ui-status-success-fg)]'
                : 'bg-[var(--ui-status-danger-bg)] text-[var(--ui-status-danger-fg)]',
            ].join(' ')}
          >
            {lastResult.ok
              ? `连接正常 · ${lastResult.latencyMs} ms · ${lastResult.bookCount ?? 0} 本书`
              : lastResult.error || '连接失败'}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={status === 'checking'}
            onClick={() => void handleTest()}
            className="touch-hit-target inline-flex h-9 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-4 text-[13px] font-medium text-[var(--ui-text-primary)] hover:bg-[var(--ui-surface-interactive-active)] disabled:opacity-50"
          >
            <Wifi size={15} strokeWidth={1.75} />
            <span>{status === 'checking' ? '探测中…' : '测试连接'}</span>
          </button>
          <button
            type="submit"
            className="touch-hit-target h-9 rounded-[var(--ui-radius-pill)] bg-[var(--ui-accent-solid)] px-4 text-[13px] font-medium text-[var(--ui-accent-contrast)] hover:bg-[var(--ui-accent-hover)]"
          >
            保存并启用
          </button>
        </div>
      </form>
    </div>
  );
}
