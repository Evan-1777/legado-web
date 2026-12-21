import { useEffect, useRef, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';

export interface GlassModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  variant?: 'dialog' | 'drawer-left' | 'sheet';
  size?: 'compact' | 'md' | 'lg';
  surface?: 'ui' | 'reader';
  headerActions?: ReactNode;
  hideClose?: boolean;
  children: ReactNode;
}

export function GlassModal({
  open,
  onOpenChange,
  title,
  description,
  variant = 'dialog',
  size = 'md',
  surface = 'ui',
  headerActions,
  hideClose = false,
  children,
}: GlassModalProps) {
  const isReader = surface === 'reader';
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  if (open && !wasOpenRef.current && typeof document !== 'undefined') {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      returnFocusRef.current = active;
    }
  }

  useEffect(() => {
    wasOpenRef.current = open;
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay anim-fade-in" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            const target = returnFocusRef.current;
            if (target && target.isConnected) {
              event.preventDefault();
              target.focus({ preventScroll: true });
              returnFocusRef.current = null;
            }
          }}
          className={[
            'modal-surface anim-modal-in focus:outline-none',
            `modal-surface--${variant}`,
            `modal-surface--${size}`,
            isReader ? 'modal-surface--reader' : 'modal-surface--ui',
          ].join(' ')}
        >
          <div className="modal-header">
            <Dialog.Title className="modal-title truncate">{title}</Dialog.Title>
            <div className="flex shrink-0 items-center gap-1">
              {headerActions}
              {!hideClose && (
                <Dialog.Close asChild>
                  <IconButton ariaLabel="关闭" size="sm" surface={surface}>
                    <X size={17} />
                  </IconButton>
                </Dialog.Close>
              )}
            </div>
          </div>

          <Dialog.Description className="sr-only">
            {description || title}
          </Dialog.Description>

          <div className="modal-body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}