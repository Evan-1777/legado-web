import { useEffect, useRef, useState } from 'react';
import { SegmentedControl } from '@radix-ui/themes';
import { AlertCircle, Check, Plus, RefreshCw, Trash2, Wifi } from 'lucide-react';
import { isLikelyMixedContent, resolveWsUrl } from '@/api/endpoint';
import type { EndpointConfig, EndpointMode } from '@/api/types';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IconButton } from '@/components/ui/IconButton';
import { toast } from '@/components/ui/Toast';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';

interface FormErrors {
  baseUrl?: string;
  wsUrl?: string;
  wsPortOffset?: string;
}

function validateEndpoint(
  mode: EndpointMode,
  baseUrl: string,
  wsUrl: string,
  wsPortOffset: string
): FormErrors {
  const errors: FormErrors = {};
  const base = baseUrl.trim();

  if (!base) {
    errors.baseUrl = '请填写服务地址';
  } else if (mode === 'proxy') {
    if (!base.startsWith('/')) {
      errors.baseUrl = '反代路径需以 / 开头';
    }
  } else {
    try {
      const parsed = new URL(base);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.baseUrl = '服务地址需使用 http:// 或 https://';
      }
    } catch {
      errors.baseUrl = '请输入有效的服务地址，如 http://192.168.1.24:1122';
    }
  }

  const ws = wsUrl.trim();
  if (ws) {
    if (mode === 'proxy') {
      if (!ws.startsWith('/') && !/^wss?:\/\//i.test(ws)) {
        errors.wsUrl = 'WebSocket 路径需以 / 开头或使用 ws(s):// 地址';
      }
    } else if (!/^wss?:\/\//i.test(ws)) {
      errors.wsUrl = 'WebSocket 地址需使用 ws:// 或 wss://';
    }
  }

  if (mode === 'direct' && wsPortOffset.trim()) {
    const offset = Number(wsPortOffset);
    if (!Number.isInteger(offset) || offset < 0 || offset > 65535) {
      errors.wsPortOffset = '端口偏移需为 0–65535 的整数';
    }
  }

  return errors;
}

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
  const {
    refresh: refreshBookshelf,
    error: bookshelfError,
    loading: bookshelfLoading,
  } = useBookshelfStore();

  const active = endpoints.find((e) => e.id === activeEndpointId) ?? endpoints[0];

  const [editingId, setEditingId] = useState<string | undefined>(active.id);
  const [name, setName] = useState(active.name);
  const [mode, setMode] = useState<EndpointMode>(active.mode);
  const [baseUrl, setBaseUrl] = useState(active.baseUrl);
  const [wsUrl, setWsUrl] = useState(active.wsUrl ?? '');
  const [wsPortOffset, setWsPortOffset] = useState(
    String(active.wsPortOffset ?? 1)
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [deleteTarget, setDeleteTarget] = useState<EndpointConfig | null>(null);

  const baseUrlRef = useRef<HTMLInputElement>(null);
  const wsUrlRef = useRef<HTMLInputElement>(null);
  const wsPortOffsetRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const target = endpoints.find((e) => e.id === activeEndpointId) ?? endpoints[0];
    if (!target) return;
    setEditingId(target.id);
    setName(target.name);
    setMode(target.mode);
    setBaseUrl(target.baseUrl);
    setWsUrl(target.wsUrl ?? '');
    setWsPortOffset(String(target.wsPortOffset ?? 1));
    setErrors({});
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

  const focusFirstError = (nextErrors: FormErrors) => {
    requestAnimationFrame(() => {
      if (nextErrors.baseUrl) baseUrlRef.current?.focus();
      else if (nextErrors.wsUrl) wsUrlRef.current?.focus();
      else if (nextErrors.wsPortOffset) wsPortOffsetRef.current?.focus();
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validateEndpoint(mode, baseUrl, wsUrl, wsPortOffset);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }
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
    setErrors({});
  };

  const handleTest = async () => {
    const nextErrors = validateEndpoint(mode, baseUrl, wsUrl, wsPortOffset);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }
    const res = await probe(draftEndpoint);
    if (res.ok) {
      toast.success(`连接正常 · ${res.latencyMs}ms`);
    } else if (res.error) {
      toast.error(res.error);
    }
  };

  const handleSelectEndpoint = (id: string) => {
    if (id === activeEndpointId) return;
    selectEndpoint(id);
    void refreshBookshelf();
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetName = deleteTarget.name;
    removeEndpoint(deleteTarget.id);
    setDeleteTarget(null);
    toast.show(`已删除「${targetName}」`);
    void refreshBookshelf();
  };

  const activeName = active?.name || '当前服务';

  return (
    <div className="settings-panel">
      <section className="settings-group" aria-label="已保存端点">
        <div className="settings-group-head">
          <span className="settings-group-label">已保存端点</span>
          <button type="button" onClick={handleNew} className="settings-text-action">
            <Plus size={14} />
            <span>新增</span>
          </button>
        </div>

        <ul className="settings-list">
          {endpoints.map((ep) => {
            const isSelected = ep.id === activeEndpointId;
            return (
              <li
                key={ep.id}
                className={['endpoint-row', isSelected ? 'is-active' : ''].join(' ')}
              >
                <button
                  type="button"
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => handleSelectEndpoint(ep.id)}
                  className="endpoint-select"
                >
                  <span className="endpoint-main">
                    <span className="truncate font-medium">{ep.name}</span>
                    <span className="settings-badge">
                      {ep.mode === 'proxy' ? '反代' : '直连'}
                    </span>
                  </span>
                  <span className="endpoint-address truncate">{ep.baseUrl}</span>
                </button>
                <div className="endpoint-actions">
                  {isSelected && (
                    <span className="settings-selected" title="当前使用">
                      <Check size={14} aria-hidden="true" />
                      <span className="sr-only">当前使用</span>
                    </span>
                  )}
                  {endpoints.length > 1 && (
                    <IconButton
                      ariaLabel={`删除端点：${ep.name}`}
                      tooltip="删除端点"
                      size="sm"
                      onClick={() => setDeleteTarget(ep)}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {bookshelfError && (
        <div role="alert" className="settings-alert settings-alert--error">
          <AlertCircle size={16} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="font-medium">无法连接「{activeName}」</div>
            <div className="mt-0.5 break-words text-[12px]">{bookshelfError}</div>
          </div>
          <button
            type="button"
            disabled={bookshelfLoading}
            onClick={() => void refreshBookshelf()}
            className="ui-button ui-button--secondary shrink-0"
          >
            <RefreshCw
              size={14}
              className={bookshelfLoading ? 'animate-spin' : undefined}
            />
            <span>重试</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="settings-form" noValidate>
        <div className="settings-group-head">
          <span className="settings-group-label">
            {editingId ? '编辑连接' : '新建连接'}
          </span>
        </div>

        <div className="settings-field">
          <span className="settings-field-label">类型</span>
          <SegmentedControl.Root
            radius="full"
            value={mode}
            onValueChange={(value) => {
              setMode(value as EndpointMode);
              setErrors({});
            }}
            aria-label="连接模式"
            className="settings-mode-toggle"
          >
            <SegmentedControl.Item value="direct">局域网直连</SegmentedControl.Item>
            <SegmentedControl.Item value="proxy">同源反代</SegmentedControl.Item>
          </SegmentedControl.Root>
        </div>

        <div className="settings-form-grid">
          <label className="settings-field" htmlFor="connection-name">
            <span className="settings-field-label">名称</span>
            <input
              id="connection-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'proxy' ? '同源反代' : '局域网直连'}
              className="ui-input"
            />
          </label>

          <label className="settings-field" htmlFor="connection-base-url">
            <span className="settings-field-label">
              {mode === 'proxy' ? 'HTTP 反代路径' : 'HTTP 服务地址'}
            </span>
            <input
              ref={baseUrlRef}
              id="connection-base-url"
              type="text"
              inputMode="url"
              value={baseUrl}
              onChange={(e) => {
                setBaseUrl(e.target.value);
                if (errors.baseUrl) setErrors((prev) => ({ ...prev, baseUrl: undefined }));
              }}
              aria-invalid={Boolean(errors.baseUrl)}
              aria-describedby={errors.baseUrl ? 'connection-base-url-error' : undefined}
              placeholder={
                mode === 'proxy' ? '/api/legado' : 'http://192.168.1.24:1122'
              }
              className="ui-input"
            />
            {errors.baseUrl && (
              <span id="connection-base-url-error" className="ui-field-error">
                {errors.baseUrl}
              </span>
            )}
          </label>
        </div>

        {mixedWarning && (
          <div className="settings-alert settings-alert--warning">
            <AlertCircle size={16} className="shrink-0" />
            <span>HTTPS 页面无法直连 HTTP 服务，请改用同源反代或 HTTP 入口。</span>
          </div>
        )}

        <details className="settings-details">
          <summary>WebSocket 高级设置</summary>
          <div className="settings-form-grid mt-3">
            <label className="settings-field" htmlFor="connection-ws-url">
              <span className="settings-field-label">
                {mode === 'proxy' ? 'WebSocket 反代路径' : '自定义 WebSocket 地址'}
              </span>
              <input
                ref={wsUrlRef}
                id="connection-ws-url"
                type="text"
                value={wsUrl}
                onChange={(e) => {
                  setWsUrl(e.target.value);
                  if (errors.wsUrl) setErrors((prev) => ({ ...prev, wsUrl: undefined }));
                }}
                aria-invalid={Boolean(errors.wsUrl)}
                aria-describedby={errors.wsUrl ? 'connection-ws-url-error' : undefined}
                placeholder={mode === 'proxy' ? '/ws/legado' : '留空默认端口 +1'}
                className="ui-input"
              />
              {errors.wsUrl && (
                <span id="connection-ws-url-error" className="ui-field-error">
                  {errors.wsUrl}
                </span>
              )}
            </label>

            {mode === 'direct' && (
              <label className="settings-field" htmlFor="connection-ws-port-offset">
                <span className="settings-field-label">WS 端口偏移</span>
                <input
                  ref={wsPortOffsetRef}
                  id="connection-ws-port-offset"
                  type="number"
                  value={wsPortOffset}
                  onChange={(e) => {
                    setWsPortOffset(e.target.value);
                    if (errors.wsPortOffset) {
                      setErrors((prev) => ({ ...prev, wsPortOffset: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.wsPortOffset)}
                  aria-describedby={
                    errors.wsPortOffset ? 'connection-ws-port-offset-error' : undefined
                  }
                  className="ui-input tabular-nums"
                />
                {errors.wsPortOffset && (
                  <span id="connection-ws-port-offset-error" className="ui-field-error">
                    {errors.wsPortOffset}
                  </span>
                )}
              </label>
            )}
          </div>
          {derivedWsPreview && (
            <div className="mt-2 truncate text-[11.5px] text-[var(--ui-text-muted)]">
              WebSocket · {derivedWsPreview}
            </div>
          )}
        </details>

        {lastResult && (
          <div
            role="status"
            className={[
              'settings-alert',
              lastResult.ok
                ? 'settings-alert--success'
                : 'settings-alert--error',
            ].join(' ')}
          >
            {lastResult.ok ? (
              `连接正常 · ${lastResult.latencyMs} ms · ${lastResult.bookCount ?? 0} 本书`
            ) : (
              lastResult.error || '连接失败'
            )}
          </div>
        )}

        <div className="settings-form-actions">
          <button
            type="button"
            disabled={status === 'checking'}
            onClick={() => void handleTest()}
            className="ui-button ui-button--secondary"
          >
            <Wifi size={15} />
            <span>{status === 'checking' ? '探测中…' : '测试连接'}</span>
          </button>
          <button type="submit" className="ui-button ui-button--primary">
            保存并启用
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="删除端点"
        message={
          deleteTarget ? `确认删除服务端点「${deleteTarget.name}」？` : ''
        }
        confirmLabel="删除"
        destructive
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
