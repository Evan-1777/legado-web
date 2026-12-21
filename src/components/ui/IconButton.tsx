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
    const button = (
      <button
        ref={ref}
        type={type}
        aria-label={ariaLabel}
        aria-pressed={active || undefined}
        className={[
          'ui-icon-button relative inline-flex shrink-0 items-center justify-center',
          `ui-icon-button--${size}`,
          `ui-icon-button--${surface}`,
          active ? 'is-active' : '',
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
