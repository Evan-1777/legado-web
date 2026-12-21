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
      <div className="flex flex-col gap-5 p-5">
        <p className="m-0 text-[14px] leading-relaxed text-[var(--ui-text-secondary)]">
          {message}
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="touch-hit-target h-9 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-4 text-[13.5px] font-medium text-[var(--ui-text-primary)] transition-colors hover:bg-[var(--ui-surface-interactive-active)] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className={[
              'touch-hit-target h-9 rounded-[var(--ui-radius-pill)] px-4 text-[13.5px] font-medium transition-[background-color,opacity,transform] active:scale-[0.97] disabled:opacity-50',
              destructive
                ? 'border border-[var(--ui-status-danger-border)] bg-[var(--ui-status-danger-bg)] text-[var(--ui-status-danger-fg)] hover:opacity-90'
                : 'bg-[var(--ui-accent-solid)] text-[var(--ui-accent-contrast)] hover:bg-[var(--ui-accent-hover)]',
            ].join(' ')}
          >
            {busy ? '处理中…' : confirmLabel}
          </button>
        </div>
      </div>
    </GlassModal>
  );
}
