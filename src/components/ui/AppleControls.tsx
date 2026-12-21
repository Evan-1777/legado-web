import type { ReactNode } from 'react';
import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';

export interface AppleSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  origin?: 'start' | 'zero';
  ariaLabel: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  surface?: 'ui' | 'reader';
  className?: string;
}

export function AppleSlider({
  value,
  min,
  max,
  step = 1,
  defaultValue,
  origin = 'start',
  ariaLabel,
  onChange,
  onCommit,
  surface = 'reader',
  className = '',
}: AppleSliderProps) {
  const trackBg = surface === 'reader' ? 'var(--r-control)' : 'var(--ui-control-track)';
  const rangeBg = surface === 'reader' ? 'var(--r-progress)' : 'var(--ui-control-fill)';
  const span = Math.max(Number.EPSILON, max - min);
  const clamped = Math.max(min, Math.min(max, value));
  const valuePct = ((clamped - min) / span) * 100;
  const isSignedZero = origin === 'zero' && min < 0 && max > 0;
  const zeroPct = isSignedZero ? ((0 - min) / span) * 100 : 0;

  const fillLeftPct = isSignedZero ? Math.min(zeroPct, valuePct) : 0;
  const fillWidthPct = isSignedZero
    ? Math.abs(valuePct - zeroPct)
    : valuePct;

  const showDetent =
    typeof defaultValue === 'number' &&
    defaultValue >= min &&
    defaultValue <= max &&
    Math.abs(clamped - defaultValue) >= step / 2;
  const detentPct = showDetent ? ((defaultValue - min) / span) * 100 : 0;

  return (
    <Slider.Root
      value={[clamped]}
      min={min}
      max={max}
      step={step}
      onValueChange={([next]) => {
        if (typeof next === 'number') onChange(next);
      }}
      onValueCommit={([next]) => {
        if (typeof next === 'number' && onCommit) onCommit(next);
      }}
      className={[
        'capsule-slider relative flex w-full touch-none select-none items-center cursor-pointer',
        className,
      ].join(' ')}
    >
      <Slider.Track
        className="relative h-[var(--ui-slider-capsule-height)] grow overflow-hidden rounded-[var(--ui-slider-radius)]"
        style={{ background: trackBg }}
      >
        <div
          className="pointer-events-none absolute inset-[var(--ui-slider-capsule-padding)] overflow-hidden rounded-[var(--ui-slider-radius)]"
        >
          <div
            className="absolute inset-y-0 rounded-[var(--ui-slider-radius)]"
            style={{
              left: `${fillLeftPct}%`,
              width: `${fillWidthPct}%`,
              minWidth:
                fillWidthPct > 0 || (!isSignedZero && clamped >= min)
                  ? 'var(--ui-slider-fill-min-width)'
                  : 0,
              background: rangeBg,
            }}
          />
          {showDetent && (
            <span
              aria-hidden="true"
              className="absolute top-1/2 h-[6px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${detentPct}%`,
                background: 'var(--ui-control-detent)',
              }}
            />
          )}
        </div>
        <Slider.Range className="sr-only" />
      </Slider.Track>
      <Slider.Thumb
        aria-label={ariaLabel}
        className="block size-0 opacity-0 outline-none"
      />
    </Slider.Root>
  );
}

export interface AppleSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  surface?: 'ui' | 'reader';
}

export function AppleSwitch({
  checked,
  onCheckedChange,
  ariaLabel,
  surface = 'reader',
}: AppleSwitchProps) {
  const offBg = surface === 'reader' ? 'var(--r-control)' : 'var(--ui-control-track)';

  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      style={{ background: checked ? 'var(--ui-accent-solid)' : offBg }}
      className="touch-hit-target relative inline-flex h-[24px] w-[42px] shrink-0 items-center rounded-[var(--ui-radius-pill)] p-[2px] transition-colors duration-[var(--ui-motion-duration-normal)] ease-[var(--ui-motion-easing-standard)]"
    >
      <Switch.Thumb
        style={{ background: checked ? 'var(--ui-accent-contrast)' : 'var(--ui-surface-elevated)' }}
        className={[
          'block h-[20px] w-[20px] rounded-[var(--ui-radius-pill)]',
          'transition-transform duration-[var(--ui-motion-duration-normal)] ease-[var(--ui-motion-easing-standard)]',
          checked ? 'translate-x-[18px]' : 'translate-x-0',
        ].join(' ')}
      />
    </Switch.Root>
  );
}

export interface CapsuleTabOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
}

export interface CapsuleTabsProps<T extends string> {
  value: T;
  options: readonly CapsuleTabOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  role?: 'tablist' | 'group';
  surface?: 'ui' | 'reader';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function CapsuleTabs<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  role = 'tablist',
  surface = 'ui',
  size = 'md',
  fullWidth = true,
  className = '',
}: CapsuleTabsProps<T>) {
  const count = Math.max(1, options.length);
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      className={[
        'capsule-tabs',
        surface === 'reader' ? 'capsule-tabs-reader' : '',
        size === 'sm' ? 'capsule-tabs-sm' : '',
        fullWidth ? 'w-full' : 'inline-grid',
        className,
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className="capsule-tabs-thumb"
        style={{
          width: `calc((100% - var(--ui-capsule-switcher-padding) * 2) / ${count})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role={role === 'tablist' ? 'tab' : undefined}
            aria-selected={role === 'tablist' ? active : undefined}
            aria-pressed={role === 'group' ? active : undefined}
            aria-label={opt.ariaLabel}
            onClick={() => onChange(opt.value)}
            className="capsule-tabs-item"
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
