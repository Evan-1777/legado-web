import { useEffect, useState, type ReactNode } from 'react';
import {
  AlignJustify,
  AlignLeft,
  BookOpen,
  RotateCcw,
  ScrollText,
  Type,
} from 'lucide-react';
import { AppleSlider, AppleSwitch, CapsuleTabs } from '@/components/ui/AppleControls';
import { GlassModal } from '@/components/ui/GlassModal';
import { GlassPopover } from '@/components/ui/GlassPopover';
import { toast } from '@/components/ui/Toast';
import { BUILTIN_FONTS } from '@/storage/fontManager';
import { useFontStore } from '@/stores/fontStore';
import {
  DEFAULT_READER_SETTINGS,
  useSettingsStore,
  type FontWeightValue,
  type PageAnimation,
  type ReaderTheme,
  type ReadingMode,
  type TextAlignValue,
} from '@/stores/settingsStore';

export interface TypographyPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  onOpenFontLibrary: () => void;
}

const THEME_SWATCHES: {
  id: ReaderTheme;
  label: string;
  bg: string;
  fg: string;
}[] = [
  { id: 'white', label: '白', bg: '#ffffff', fg: '#1d1d1f' },
  { id: 'sepia', label: '纸', bg: '#f7f1e3', fg: '#382c20' },
  { id: 'gray', label: '灰', bg: '#edeff2', fg: '#22252a' },
  { id: 'dark', label: '深', bg: '#1c1c1e', fg: '#d8d8dc' },
  { id: 'oled', label: '黑', bg: '#000000', fg: '#b8b8be' },
  {
    id: 'auto',
    label: '自动',
    bg: 'linear-gradient(135deg, #ffffff 50%, #1c1c1e 50%)',
    fg: 'var(--ui-accent-solid)',
  },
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

  const handleSelectFont = async (fontId: string) => {
    await ensureLoaded(fontId);
    updateSettings({ fontId });
  };

  const panelBody = (
    <div className="flex flex-col gap-3.5 p-4 text-[13px]" style={{ color: 'var(--r-ink)' }}>
      {/* Segmented Tabs: 外观 / 版式 */}
      <CapsuleTabs<'appearance' | 'layout'>
        value={tab}
        surface="reader"
        ariaLabel="排版面板分类"
        options={[
          { value: 'appearance', label: '外观' },
          { value: 'layout', label: '版式与边距' },
        ]}
        onChange={setTab}
      />

      {tab === 'appearance' ? (
        <div className="flex flex-col gap-3.5">
          {/* Reading Mode */}
          <div>
            <CapsuleTabs<ReadingMode>
              role="group"
              surface="reader"
              ariaLabel="阅读模式"
              value={settings.readingMode}
              options={[
                {
                  value: 'scroll',
                  label: (
                    <>
                      <ScrollText size={15} strokeWidth={1.75} />
                      <span>滚动</span>
                    </>
                  ),
                },
                {
                  value: 'paginated',
                  label: (
                    <>
                      <BookOpen size={15} strokeWidth={1.75} />
                      <span>分页</span>
                    </>
                  ),
                },
              ]}
              onChange={(readingMode) => updateSettings({ readingMode })}
            />

            {settings.readingMode === 'paginated' && (
              <div className="mt-2.5 flex items-center justify-between">
                <span>宽屏双栏</span>
                <AppleSwitch
                  checked={settings.twoColumnOnWide}
                  onCheckedChange={(v) => updateSettings({ twoColumnOnWide: v })}
                  ariaLabel="宽屏双栏"
                />
              </div>
            )}
          </div>

          {/* 5 + 1 Theme Swatches */}
          <div className="pt-3" style={{ borderTop: '1px solid var(--r-divider)' }}>
            <div className="grid grid-cols-6 gap-2">
              {THEME_SWATCHES.map((sw) => {
                const active = settings.theme === sw.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    aria-label={`阅读主题：${sw.label}`}
                    aria-pressed={active}
                    onClick={() => updateSettings({ theme: sw.id })}
                    style={{
                      background: sw.bg,
                      color: sw.fg,
                      borderColor: active
                        ? 'var(--accent)'
                        : 'rgba(128,128,128,0.26)',
                      boxShadow: active
                        ? '0 0 0 2px var(--accent-soft)'
                        : undefined,
                    }}
                    className="flex h-[36px] items-center justify-center rounded-[10px] border-[1.5px] text-[11.5px] font-semibold transition-transform hover:-translate-y-[1px]"
                  >
                    {sw.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Family Picker */}
          <div className="pt-3" style={{ borderTop: '1px solid var(--r-divider)' }}>
            <div className="mb-2 flex items-center justify-between">
              <span
                className="text-[12px] font-medium"
                style={{ color: 'var(--r-ink-muted)' }}
              >
                字体
              </span>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onOpenFontLibrary();
                }}
                className="touch-hit-target inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ui-accent-text)] hover:opacity-80"
              >
                <Type size={13} strokeWidth={1.75} />
                <span>字体库</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BUILTIN_FONTS.map((f) => {
                const active = settings.fontId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => void handleSelectFont(f.id)}
                    style={{
                      fontFamily: f.cssFamily,
                      background: active
                        ? 'var(--accent-soft)'
                        : 'var(--r-control)',
                      borderColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--r-ink)',
                    }}
                    className="rounded-[9px] border px-2.5 py-1.5 text-[13px] font-medium transition-colors"
                  >
                    {f.name}
                  </button>
                );
              })}
              {customFonts.map((f) => {
                const active = settings.fontId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => void handleSelectFont(f.id)}
                    style={{
                      fontFamily: `"${f.family}", var(--font-serif)`,
                      background: active
                        ? 'var(--accent-soft)'
                        : 'var(--r-control)',
                      borderColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent)' : 'var(--r-ink)',
                    }}
                    className="max-w-[140px] truncate rounded-[9px] border px-2.5 py-1.5 text-[13px] font-medium transition-colors"
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size Stepper + Weight */}
          <div
            className="flex flex-col gap-3 pt-3"
            style={{ borderTop: '1px solid var(--r-divider)' }}
          >
            <div className="flex items-center justify-between text-[12px]">
              <span style={{ color: 'var(--r-ink-muted)' }}>字号</span>
              <span className="font-semibold tabular-nums">
                {settings.fontSize}px
              </span>
            </div>
            <div
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-1 rounded-[11px] p-[3px]"
              style={{ background: 'var(--r-control)' }}
            >
              <button
                type="button"
                aria-label="减小字号"
                disabled={settings.fontSize <= 12}
                onClick={() =>
                  updateSettings((s) => ({ fontSize: s.fontSize - 1 }))
                }
                className="flex h-[34px] items-center justify-center rounded-[8px] text-[13px] font-semibold transition-colors hover:bg-[var(--r-control-hover)] disabled:opacity-35"
              >
                A-
              </button>
              <span className="px-3 text-[13px] font-semibold tabular-nums">
                {settings.fontSize}
              </span>
              <button
                type="button"
                aria-label="增大字号"
                disabled={settings.fontSize >= 32}
                onClick={() =>
                  updateSettings((s) => ({ fontSize: s.fontSize + 1 }))
                }
                className="flex h-[34px] items-center justify-center rounded-[8px] text-[16px] font-semibold transition-colors hover:bg-[var(--r-control-hover)] disabled:opacity-35"
              >
                A+
              </button>
            </div>

            <div>
              <div
                className="mb-1.5 text-[12px]"
                style={{ color: 'var(--r-ink-muted)' }}
              >
                字重
              </div>
              <CapsuleTabs<`${FontWeightValue}`>
                role="group"
                surface="reader"
                size="sm"
                ariaLabel="字重"
                value={String(settings.fontWeight) as `${FontWeightValue}`}
                options={WEIGHTS.map((w) => ({
                  value: String(w.value) as `${FontWeightValue}`,
                  label: w.label,
                }))}
                onChange={(v) =>
                  updateSettings({ fontWeight: Number(v) as FontWeightValue })
                }
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Typography Sliders */}
          <SliderRow
            label="行高"
            valueText={settings.lineHeight.toFixed(2)}
            value={settings.lineHeight}
            defaultValue={DEFAULT_READER_SETTINGS.lineHeight}
            min={1.3}
            max={2.4}
            step={0.04}
            onChange={(lineHeight) => updateSettings({ lineHeight })}
          />
          <SliderRow
            label="字间距"
            valueText={`${settings.letterSpacing.toFixed(3)}em`}
            value={settings.letterSpacing}
            defaultValue={DEFAULT_READER_SETTINGS.letterSpacing}
            min={0}
            max={0.16}
            step={0.005}
            onChange={(letterSpacing) => updateSettings({ letterSpacing })}
          />
          <SliderRow
            label="段间距"
            valueText={`${settings.paragraphSpacing}px`}
            value={settings.paragraphSpacing}
            defaultValue={DEFAULT_READER_SETTINGS.paragraphSpacing}
            min={0}
            max={36}
            step={2}
            onChange={(paragraphSpacing) => updateSettings({ paragraphSpacing })}
          />

          {/* Margin & Measure Sliders */}
          <div
            className="flex flex-col gap-3 pt-3"
            style={{ borderTop: '1px solid var(--r-divider)' }}
          >
            <SliderRow
              label="左右边距"
              valueText={`${settings.paddingX}px`}
              value={settings.paddingX}
              defaultValue={DEFAULT_READER_SETTINGS.paddingX}
              min={12}
              max={96}
              step={4}
              onChange={(paddingX) => updateSettings({ paddingX })}
            />
            <SliderRow
              label="上下边距"
              valueText={`${settings.paddingY}px`}
              value={settings.paddingY}
              defaultValue={DEFAULT_READER_SETTINGS.paddingY}
              min={8}
              max={72}
              step={2}
              onChange={(paddingY) => updateSettings({ paddingY })}
            />
            <SliderRow
              label="版心宽度"
              valueText={`${settings.maxWidth}px`}
              value={settings.maxWidth}
              defaultValue={DEFAULT_READER_SETTINGS.maxWidth}
              min={480}
              max={1080}
              step={20}
              onChange={(maxWidth) => updateSettings({ maxWidth })}
            />
            <SliderRow
              label="双栏栏距"
              valueText={`${settings.columnGap}px`}
              value={settings.columnGap}
              defaultValue={DEFAULT_READER_SETTINGS.columnGap}
              min={24}
              max={80}
              step={4}
              onChange={(columnGap) => updateSettings({ columnGap })}
            />
          </div>

          {/* Alignment, Animation & Behavior Toggles */}
          <div
            className="flex flex-col gap-2.5 pt-3"
            style={{ borderTop: '1px solid var(--r-divider)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <span>对齐方式</span>
              <CapsuleTabs<TextAlignValue>
                role="group"
                surface="reader"
                size="sm"
                fullWidth={false}
                ariaLabel="对齐方式"
                value={settings.textAlign}
                options={[
                  {
                    value: 'justify',
                    ariaLabel: '两端对齐',
                    label: <AlignJustify size={14} strokeWidth={1.75} />,
                  },
                  {
                    value: 'left',
                    ariaLabel: '左对齐',
                    label: <AlignLeft size={14} strokeWidth={1.75} />,
                  },
                ]}
                onChange={(textAlign) => updateSettings({ textAlign })}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span>翻页动效</span>
              <CapsuleTabs<PageAnimation>
                role="group"
                surface="reader"
                size="sm"
                fullWidth={false}
                ariaLabel="翻页动效"
                value={settings.pageAnimation}
                options={[
                  { value: 'slide', label: '平滑' },
                  { value: 'none', label: '无' },
                ]}
                onChange={(pageAnimation) => updateSettings({ pageAnimation })}
              />
            </div>

            <div className="flex items-center justify-between">
              <span>首行缩进</span>
              <AppleSwitch
                checked={settings.firstLineIndent}
                onCheckedChange={(firstLineIndent) =>
                  updateSettings({ firstLineIndent })
                }
                ariaLabel="首行缩进"
              />
            </div>

            <div className="flex items-center justify-between">
              <span>页眉与页脚</span>
              <AppleSwitch
                checked={settings.showHeaderFooter}
                onCheckedChange={(showHeaderFooter) =>
                  updateSettings({ showHeaderFooter })
                }
                ariaLabel="显示页眉与页脚"
              />
            </div>

            <div className="flex items-center justify-between">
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

          <div className="pt-2" style={{ borderTop: '1px solid var(--r-divider)' }}>
            <button
              type="button"
              onClick={() => {
                resetReaderSettings();
                toast.show('已恢复默认排版');
              }}
              style={{ background: 'var(--r-control)', color: 'var(--r-ink)' }}
              className="touch-hit-target inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--ui-radius-ctrl)] text-[13px] font-medium transition-opacity hover:opacity-85"
            >
              <RotateCcw size={14} strokeWidth={1.75} />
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
      className="max-h-[calc(100dvh-100px)] w-[348px] overflow-y-auto"
    >
      {panelBody}
    </GlassPopover>
  );
}

interface SliderRowProps {
  label: string;
  valueText: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

function SliderRow({
  label,
  valueText,
  value,
  defaultValue,
  min,
  max,
  step,
  onChange,
}: SliderRowProps) {
  const atDefault = Math.abs(value - defaultValue) < step / 2;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-[12px]">
        <span style={{ color: 'var(--r-ink-muted)' }}>{label}</span>
        <button
          type="button"
          onClick={() => {
            if (!atDefault) onChange(defaultValue);
          }}
          onDoubleClick={() => onChange(defaultValue)}
          aria-label={atDefault ? `${label} ${valueText}` : `重置${label}为默认`}
          className={[
            'font-medium tabular-nums rounded px-1 -mr-1 transition-colors',
            atDefault ? 'cursor-default' : 'cursor-pointer hover:bg-[var(--r-control)]',
          ].join(' ')}
        >
          {valueText}
        </button>
      </div>
      <AppleSlider
        value={value}
        defaultValue={defaultValue}
        min={min}
        max={max}
        step={step}
        ariaLabel={label}
        surface="reader"
        onChange={onChange}
      />
    </div>
  );
}
