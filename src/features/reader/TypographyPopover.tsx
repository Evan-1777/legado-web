import { useEffect, useState, type ReactNode } from 'react';
import { SegmentedControl } from '@radix-ui/themes';
import {
  AlignJustify,
  AlignLeft,
  Columns2,
  Library,
  Minus,
  Plus,
  RotateCcw,
  ScrollText,
} from 'lucide-react';
import { AppleSlider, AppleSwitch } from '@/components/ui/AppleControls';
import { GlassModal } from '@/components/ui/GlassModal';
import { GlassPopover } from '@/components/ui/GlassPopover';
import { IconButton } from '@/components/ui/IconButton';
import { toast } from '@/components/ui/Toast';
import { BUILTIN_FONTS } from '@/storage/fontManager';
import { useFontStore } from '@/stores/fontStore';
import {
  DEFAULT_READER_SETTINGS,
  useSettingsStore,
  type FontWeightValue,
  type ReaderTheme,
} from '@/stores/settingsStore';

export interface TypographyPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  onOpenFontLibrary: () => void;
}

const THEME_SWATCHES: { id: ReaderTheme; label: string }[] = [
  { id: 'white', label: '白' },
  { id: 'sepia', label: '纸' },
  { id: 'gray', label: '灰' },
  { id: 'dark', label: '深' },
  { id: 'oled', label: '黑' },
  { id: 'auto', label: '自动' },
];

const WEIGHTS: { value: FontWeightValue; label: string }[] = [
  { value: 300, label: '细' },
  { value: 400, label: '常规' },
  { value: 500, label: '中' },
  { value: 600, label: '粗' },
];

function useIsCompactViewport(): boolean {
  const [compact, setCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 599 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 599px)');
    const onChange = () => setCompact(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return compact;
}

export function TypographyPopover({
  open,
  onOpenChange,
  trigger,
  onOpenFontLibrary,
}: TypographyPopoverProps) {
  const [tab, setTab] = useState<'appearance' | 'layout'>('appearance');
  const isCompact = useIsCompactViewport();

  const { settings, updateSettings, resetReaderSettings } = useSettingsStore();
  const { fonts: customFonts, ensureLoaded } = useFontStore();

  useEffect(() => {
    if (!open) return;
    for (const font of customFonts) {
      void ensureLoaded(font.id);
    }
  }, [open, customFonts, ensureLoaded]);

  const handleSelectFont = async (fontId: string) => {
    await ensureLoaded(fontId);
    updateSettings({ fontId });
  };

  const panelBody = (
    <div className="typography-panel">
      <SegmentedControl.Root
        radius="full"
        value={tab}
        onValueChange={(value) => setTab(value as 'appearance' | 'layout')}
        aria-label="排版分区"
        className="typography-tabs"
      >
        <SegmentedControl.Item value="appearance">外观</SegmentedControl.Item>
        <SegmentedControl.Item value="layout">版式与边距</SegmentedControl.Item>
      </SegmentedControl.Root>

      {tab === 'appearance' ? (
        <div className="typography-stack">
          <div className="typography-section">
            <SegmentedControl.Root
              radius="full"
              value={settings.readingMode}
              onValueChange={(value) =>
                updateSettings({ readingMode: value as 'scroll' | 'paginated' })
              }
              aria-label="阅读模式"
              className="typography-mode-toggle"
            >
              <SegmentedControl.Item value="scroll" aria-label="滚动阅读">
                <ScrollText size={15} />
                <span>滚动</span>
              </SegmentedControl.Item>
              <SegmentedControl.Item value="paginated" aria-label="分页阅读">
                <Columns2 size={15} />
                <span>分页</span>
              </SegmentedControl.Item>
            </SegmentedControl.Root>

            {settings.readingMode === 'paginated' && (
              <div className="typography-row mt-2.5">
                <span>宽屏双栏</span>
                <AppleSwitch
                  checked={settings.twoColumnOnWide}
                  onCheckedChange={(twoColumnOnWide) =>
                    updateSettings({ twoColumnOnWide })
                  }
                  ariaLabel="宽屏双栏"
                />
              </div>
            )}
          </div>

          <div className="typography-section">
            <div className="typography-label">纸色</div>
            <div className="paper-swatches">
              {THEME_SWATCHES.map((swatch) => {
                const active = settings.theme === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    data-reader-theme={swatch.id === 'auto' ? undefined : swatch.id}
                    aria-label={`阅读主题：${swatch.label}`}
                    aria-pressed={active}
                    onClick={() => updateSettings({ theme: swatch.id })}
                    className={[
                      'paper-swatch',
                      swatch.id === 'auto' ? 'paper-swatch--auto' : '',
                    ].join(' ')}
                  >
                    {swatch.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="typography-section">
            <div className="typography-row">
              <span className="typography-label">字体</span>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onOpenFontLibrary();
                }}
                className="typography-link"
              >
                <Library size={13} />
                <span>字体库</span>
              </button>
            </div>
            <div className="typography-chips">
              {BUILTIN_FONTS.map((font) => {
                const active = settings.fontId === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void handleSelectFont(font.id)}
                    style={{ fontFamily: font.cssFamily }}
                    className={['font-chip', active ? 'is-active' : ''].join(' ')}
                  >
                    {font.name}
                  </button>
                );
              })}
              {customFonts.map((font) => {
                const active = settings.fontId === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void handleSelectFont(font.id)}
                    style={{ fontFamily: `"${font.family}", var(--font-serif)` }}
                    className={[
                      'font-chip max-w-[140px] truncate',
                      active ? 'is-active' : '',
                    ].join(' ')}
                  >
                    {font.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="typography-section">
            <div className="typography-row">
              <span className="typography-label">字号</span>
              <span className="font-semibold tabular-nums">{settings.fontSize}px</span>
            </div>
            <div className="typography-stepper">
              <IconButton
                ariaLabel="减小字号"
                surface="reader"
                disabled={settings.fontSize <= 12}
                onClick={() =>
                  updateSettings((s) => ({ fontSize: s.fontSize - 1 }))
                }
              >
                <Minus size={16} />
              </IconButton>
              <span className="typography-stepper-value tabular-nums">
                {settings.fontSize}
              </span>
              <IconButton
                ariaLabel="增大字号"
                surface="reader"
                disabled={settings.fontSize >= 32}
                onClick={() =>
                  updateSettings((s) => ({ fontSize: s.fontSize + 1 }))
                }
              >
                <Plus size={16} />
              </IconButton>
            </div>

            <div className="mt-1">
              <div className="typography-label mb-1.5">字重</div>
              <SegmentedControl.Root
                radius="full"
                value={String(settings.fontWeight)}
                onValueChange={(value) =>
                  updateSettings({ fontWeight: Number(value) as FontWeightValue })
                }
                aria-label="字重"
                className="typography-weight-toggle"
              >
                {WEIGHTS.map((weight) => (
                  <SegmentedControl.Item
                    key={weight.value}
                    value={String(weight.value)}
                  >
                    {weight.label}
                  </SegmentedControl.Item>
                ))}
              </SegmentedControl.Root>
            </div>
          </div>
        </div>
      ) : (
        <div className="typography-stack">
          <div className="typography-stack">
            <SliderRow
              label="行高"
              valueText={settings.lineHeight.toFixed(2)}
              value={settings.lineHeight}
              min={1.3}
              max={2.4}
              step={0.04}
              defaultValue={DEFAULT_READER_SETTINGS.lineHeight}
              onChange={(lineHeight) => updateSettings({ lineHeight })}
              onReset={() =>
                updateSettings({ lineHeight: DEFAULT_READER_SETTINGS.lineHeight })
              }
            />
            <SliderRow
              label="字间距"
              valueText={`${settings.letterSpacing.toFixed(3)}em`}
              value={settings.letterSpacing}
              min={0}
              max={0.16}
              step={0.005}
              defaultValue={DEFAULT_READER_SETTINGS.letterSpacing}
              onChange={(letterSpacing) => updateSettings({ letterSpacing })}
              onReset={() =>
                updateSettings({
                  letterSpacing: DEFAULT_READER_SETTINGS.letterSpacing,
                })
              }
            />
            <SliderRow
              label="段间距"
              valueText={`${settings.paragraphSpacing}px`}
              value={settings.paragraphSpacing}
              min={0}
              max={36}
              step={2}
              defaultValue={DEFAULT_READER_SETTINGS.paragraphSpacing}
              onChange={(paragraphSpacing) => updateSettings({ paragraphSpacing })}
              onReset={() =>
                updateSettings({
                  paragraphSpacing: DEFAULT_READER_SETTINGS.paragraphSpacing,
                })
              }
            />
          </div>

          <div className="typography-section typography-stack">
            <SliderRow
              label="左右边距"
              valueText={`${settings.paddingX}px`}
              value={settings.paddingX}
              min={12}
              max={96}
              step={4}
              defaultValue={DEFAULT_READER_SETTINGS.paddingX}
              onChange={(paddingX) => updateSettings({ paddingX })}
              onReset={() =>
                updateSettings({ paddingX: DEFAULT_READER_SETTINGS.paddingX })
              }
            />
            <SliderRow
              label="上下边距"
              valueText={`${settings.paddingY}px`}
              value={settings.paddingY}
              min={8}
              max={72}
              step={2}
              defaultValue={DEFAULT_READER_SETTINGS.paddingY}
              onChange={(paddingY) => updateSettings({ paddingY })}
              onReset={() =>
                updateSettings({ paddingY: DEFAULT_READER_SETTINGS.paddingY })
              }
            />
            <SliderRow
              label="版心宽度"
              valueText={`${settings.maxWidth}px`}
              value={settings.maxWidth}
              min={480}
              max={1080}
              step={20}
              defaultValue={DEFAULT_READER_SETTINGS.maxWidth}
              onChange={(maxWidth) => updateSettings({ maxWidth })}
              onReset={() =>
                updateSettings({ maxWidth: DEFAULT_READER_SETTINGS.maxWidth })
              }
            />
            <SliderRow
              label="双栏栏距"
              valueText={`${settings.columnGap}px`}
              value={settings.columnGap}
              min={24}
              max={80}
              step={4}
              defaultValue={DEFAULT_READER_SETTINGS.columnGap}
              onChange={(columnGap) => updateSettings({ columnGap })}
              onReset={() =>
                updateSettings({ columnGap: DEFAULT_READER_SETTINGS.columnGap })
              }
            />
          </div>

          <div className="typography-section typography-stack">
            <div className="typography-row">
              <span>对齐方式</span>
              <SegmentedControl.Root
                radius="full"
                value={settings.textAlign}
                onValueChange={(value) =>
                  updateSettings({ textAlign: value as 'justify' | 'left' })
                }
                aria-label="对齐方式"
                className="typography-compact-toggle"
              >
                <SegmentedControl.Item value="justify" aria-label="两端对齐">
                  <AlignJustify size={14} />
                </SegmentedControl.Item>
                <SegmentedControl.Item value="left" aria-label="左对齐">
                  <AlignLeft size={14} />
                </SegmentedControl.Item>
              </SegmentedControl.Root>
            </div>

            <div className="typography-row">
              <span>翻页动效</span>
              <SegmentedControl.Root
                radius="full"
                value={settings.pageAnimation}
                onValueChange={(value) =>
                  updateSettings({ pageAnimation: value as 'slide' | 'none' })
                }
                aria-label="翻页动效"
                className="typography-compact-toggle"
              >
                <SegmentedControl.Item value="slide">平滑</SegmentedControl.Item>
                <SegmentedControl.Item value="none">无</SegmentedControl.Item>
              </SegmentedControl.Root>
            </div>

            <div className="typography-row">
              <span>首行缩进</span>
              <AppleSwitch
                checked={settings.firstLineIndent}
                onCheckedChange={(firstLineIndent) =>
                  updateSettings({ firstLineIndent })
                }
                ariaLabel="首行缩进"
              />
            </div>

            <div className="typography-row">
              <span>页眉与页脚</span>
              <AppleSwitch
                checked={settings.showHeaderFooter}
                onCheckedChange={(showHeaderFooter) =>
                  updateSettings({ showHeaderFooter })
                }
                ariaLabel="显示页眉与页脚"
              />
            </div>

            <div className="typography-row">
              <span>左手翻页</span>
              <AppleSwitch
                checked={settings.tapZoneLayout === 'left-handed'}
                onCheckedChange={(on) =>
                  updateSettings({
                    tapZoneLayout: on ? 'left-handed' : 'default',
                  })
                }
                ariaLabel="左手点击翻页"
              />
            </div>
          </div>

          <div className="typography-section">
            <button
              type="button"
              onClick={() => {
                resetReaderSettings();
                toast.show('已恢复默认排版');
              }}
              className="ui-button ui-button--paper w-full"
            >
              <RotateCcw size={14} />
              <span>恢复默认</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isCompact) {
    return (
      <>
        {trigger}
        <GlassModal
          open={open}
          onOpenChange={onOpenChange}
          title="排版与外观"
          variant="sheet"
          surface="reader"
        >
          {panelBody}
        </GlassModal>
      </>
    );
  }

  return (
    <GlassPopover
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      align="end"
      side="bottom"
      sideOffset={12}
      surface="reader"
      className="typography-popover"
    >
      {panelBody}
    </GlassPopover>
  );
}

interface SliderRowProps {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  onChange: (v: number) => void;
  onReset: () => void;
}

function SliderRow({
  label,
  valueText,
  value,
  min,
  max,
  step,
  defaultValue,
  onChange,
  onReset,
}: SliderRowProps) {
  const isDefault = Math.abs(value - defaultValue) < step / 2;
  return (
    <div className="typography-slider">
      <div className="typography-row text-[12px]">
        <span className="typography-label">{label}</span>
        <button
          type="button"
          onClick={onReset}
          disabled={isDefault}
          aria-label={`重置${label}为默认值`}
          title="重置默认值"
          className={[
            'typography-value tabular-nums',
            isDefault ? 'is-default' : '',
          ].join(' ')}
        >
          {valueText}
        </button>
      </div>
      <AppleSlider
        value={value}
        min={min}
        max={max}
        step={step}
        defaultValue={defaultValue}
        ariaLabel={label}
        valueText={valueText}
        surface="reader"
        onChange={onChange}
      />
    </div>
  );
}
