import type { ReactNode } from 'react';
import * as Popover from '@radix-ui/react-popover';

export interface GlassPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom' | 'left' | 'right';
  sideOffset?: number;
  className?: string;
  surface?: 'ui' | 'reader';
}

export function GlassPopover({
  open,
  onOpenChange,
  trigger,
  children,
  align = 'end',
  side = 'bottom',
  sideOffset = 10,
  className = '',
  surface = 'reader',
}: GlassPopoverProps) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          side={side}
          sideOffset={sideOffset}
          collisionPadding={12}
          className={[
            'glass-popover anim-popover-in focus:outline-none',
            surface === 'reader' ? 'glass-popover--reader' : 'glass-popover--ui',
            className,
          ].join(' ')}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
