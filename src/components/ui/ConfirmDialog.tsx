import { AlertTriangle, Loader2 } from 'lucide-react';
import { GlassModal } from './GlassModal';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel = '确认',
  cancelLabel = '取消',
  destructive = true,
  busy = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <GlassModal
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
      title={title}
      description={message}
      variant="dialog"
      size="compact"
    >
      <div className="confirm-dialog">
        <div className="confirm-message">
          {destructive && (
            <span className="confirm-icon" aria-hidden="true">
              <AlertTriangle size={18} />
            </span>
          )}
          <p className="m-0">{message}</p>
        </div>
        <div className="confirm-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="ui-button ui-button--secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            aria-busy={busy}
            onClick={() => void onConfirm()}
            className={[
              'ui-button',
              destructive ? 'ui-button--danger' : 'ui-button--primary',
            ].join(' ')}
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {busy ? '处理中…' : confirmLabel}
          </button>
        </div>
      </div>
    </GlassModal>
  );
}
