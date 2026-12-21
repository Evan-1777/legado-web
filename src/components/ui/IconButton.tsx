import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Tooltip } from '@radix-ui/themes';

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  ariaLabel: string;
  children: ReactNode;
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  surface?: 'ui' | 'reader';
  tooltip?: string;
}

const SIZE_CLASS: Record<NonNullable<IconButtonProps['size']>, string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      ariaLabel,
      children,
      active = false,
      size = 'md',
      surface = 'ui',
      tooltip,
      className = '',
      type = 'button',
      ...rest
    },
    ref
  ) {
    const baseStyle =
      surface === 'reader'
        ? active
          ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)]'
          : 'text-[var(--r-ink)] hover:bg-[var(--r-control)] active:bg-[var(--r-control-hover)]'
        : active
          ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-text)]'
          : 'text-[var(--ui-text-primary)] hover:bg-[var(--ui-surface-interactive-hover)] active:bg-[var(--ui-surface-interactive-active)]';

    const button = (
      <button
        ref={ref}
        type={type}
        aria-label={ariaLabel}
        className={[
          'touch-hit-target relative inline-flex shrink-0 items-center justify-center rounded-[var(--ui-radius-pill)]',
          'transition-[background-color,transform,color] duration-[var(--ui-motion-duration-fast)] ease-[var(--ui-motion-easing-standard)]',
          'active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35',
          SIZE_CLASS[size],
          baseStyle,
          className,
        ].join(' ')}
        {...rest}
      >
        {children}
      </button>
    );

    if (!tooltip) return button;

    return (
      <Tooltip content={tooltip} delayDuration={350}>
        {button}
      </Tooltip>
    );
  }
);
