import * as Slider from '@radix-ui/react-slider';
import * as Switch from '@radix-ui/react-switch';

export interface AppleSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  ariaLabel: string;
  valueText?: string;
  disabled?: boolean;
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
  ariaLabel,
  valueText,
  disabled = false,
  onChange,
  onCommit,
  surface = 'reader',
  className = '',
}: AppleSliderProps) {
  const range = Math.max(1e-9, max - min);
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  const pctOf = (v: number) => ((clamp(v) - min) / range) * 100;

  const anchor = min < 0 && max > 0 ? 0 : min;
  const anchorPct = pctOf(anchor);
  const valuePct = pctOf(value);
  const fillLeft = Math.min(anchorPct, valuePct);
  const fillWidth = Math.abs(valuePct - anchorPct);

  const showDetent =
    typeof defaultValue === 'number' &&
    Number.isFinite(defaultValue) &&
    Math.abs(value - defaultValue) >= step / 2;
  const detentPct = showDetent ? pctOf(defaultValue) : null;

  const showFill = fillWidth > 0.0001;
  const fillStyle = showFill
    ? {
        left: `${fillLeft}%`,
        width: `max(var(--ui-slider-fill-min-width), ${fillWidth}%)`,
      }
    : undefined;

  return (
    <Slider.Root
      value={[value]}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={([next]) => {
        if (typeof next === 'number') onChange(next);
      }}
      onValueCommit={([next]) => {
        if (typeof next === 'number' && onCommit) onCommit(next);
      }}
      className={[
        'capsule-slider relative flex w-full touch-none select-none items-center',
        surface === 'reader' ? 'capsule-slider--reader' : 'capsule-slider--ui',
        className,
      ].join(' ')}
    >
      <Slider.Track className="capsule-slider-track relative grow overflow-hidden">
        <span className="capsule-slider-inner" aria-hidden="true">
          {fillStyle && (
            <span className="capsule-slider-fill" style={fillStyle} />
          )}
          {detentPct !== null && (
            <span
              className="capsule-slider-detent"
              style={{ left: `${detentPct}%` }}
            />
          )}
        </span>
      </Slider.Track>
      <Slider.Thumb
        aria-label={ariaLabel}
        aria-valuetext={valueText}
        className="capsule-slider-thumb block size-0"
      />
    </Slider.Root>
  );
}

export interface AppleSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  surface?: 'ui' | 'reader';
  disabled?: boolean;
}

export function AppleSwitch({
  checked,
  onCheckedChange,
  ariaLabel,
  surface = 'reader',
  disabled = false,
}: AppleSwitchProps) {
  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      disabled={disabled}
      className={[
        'apple-switch relative inline-flex shrink-0 items-center rounded-full',
        surface === 'reader' ? 'apple-switch--reader' : 'apple-switch--ui',
        checked ? 'is-checked' : '',
      ].join(' ')}
    >
      <Switch.Thumb className={['apple-switch-thumb block rounded-full', checked ? 'is-checked' : ''].join(' ')} />
    </Switch.Root>
  );
}
