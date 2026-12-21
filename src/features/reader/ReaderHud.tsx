import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, List, Maximize2, Minimize2 } from 'lucide-react';
import type { BookChapter } from '@/api/types';
import { AppleSlider } from '@/components/ui/AppleControls';
import { IconButton } from '@/components/ui/IconButton';

export interface ReaderHudProps {
  visible: boolean;
  bookTitle: string;
  chapterTitle: string;
  chapters: BookChapter[];
  chapterIndex: number;
  pageLabel?: string;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onBack: () => void;
  onOpenToc: () => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onJumpChapter: (index: number) => void;
  typographyTrigger: ReactNode;
}

export function ReaderHud({
  visible,
  bookTitle,
  chapterTitle,
  chapters,
  chapterIndex,
  pageLabel,
  fullscreenSupported,
  isFullscreen,
  onToggleFullscreen,
  onBack,
  onOpenToc,
  onPrevChapter,
  onNextChapter,
  onJumpChapter,
  typographyTrigger,
}: ReaderHudProps) {
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);
  const totalChapters = Math.max(1, chapters.length);
  const displayIndex = scrubIndex ?? chapterIndex;
  const displayChapter = chapters[displayIndex];
  const progressPct = Math.round(((displayIndex + 1) / totalChapters) * 100);

  return (
    <>
      {/* Layer 2 Floating Top Pill */}
      <div
        inert={!visible}
        onClick={(e) => e.stopPropagation()}
        className={[
          'glass-reader fixed left-1/2 z-[var(--ui-z-index-overlay)] flex h-[50px] w-[min(calc(100%-24px),860px)] -translate-x-1/2 items-center gap-1.5 rounded-[var(--ui-radius-pill)] px-2.5',
          'transition-[opacity,transform] duration-[var(--ui-motion-duration-normal)] ease-[var(--ui-motion-easing-standard)]',
          visible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none -translate-y-4 opacity-0',
        ].join(' ')}
        style={{
          top: 'calc(12px + var(--ui-safe-area-top))',
          color: 'var(--r-ink)',
        }}
      >
        <IconButton ariaLabel="返回书架" surface="reader" onClick={onBack}>
          <ChevronLeft size={20} strokeWidth={1.75} />
        </IconButton>

        <div className="min-w-0 flex-1 px-2 text-center">
          <div className="truncate text-[14px] font-semibold leading-tight">
            {bookTitle}
          </div>
          <div
            className="truncate text-[11.5px] leading-tight mt-0.5"
            style={{ color: 'var(--r-ink-muted)' }}
          >
            {chapterTitle}
          </div>
        </div>

        {fullscreenSupported && (
          <IconButton
            ariaLabel={isFullscreen ? '退出全屏' : '进入全屏'}
            tooltip={isFullscreen ? '退出全屏 (F)' : '进入全屏 (F)'}
            surface="reader"
            active={isFullscreen}
            onClick={onToggleFullscreen}
          >
            {isFullscreen ? (
              <Minimize2 size={18} strokeWidth={1.75} />
            ) : (
              <Maximize2 size={18} strokeWidth={1.75} />
            )}
          </IconButton>
        )}

        {typographyTrigger}
      </div>

      {/* Layer 2 Floating Bottom Capsule */}
      <div
        inert={!visible}
        onClick={(e) => e.stopPropagation()}
        className={[
          'glass-reader fixed left-1/2 z-[var(--ui-z-index-overlay)] flex w-[min(calc(100%-24px),640px)] -translate-x-1/2 items-center gap-2.5 rounded-[var(--ui-radius-card)] px-2 py-2',
          'transition-[opacity,transform] duration-[var(--ui-motion-duration-normal)] ease-[var(--ui-motion-easing-standard)]',
          visible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-4 opacity-0',
        ].join(' ')}
        style={{
          bottom: 'calc(16px + var(--ui-safe-area-bottom))',
          color: 'var(--r-ink)',
        }}
      >
        <IconButton
          ariaLabel="目录"
          tooltip="目录 (T)"
          surface="reader"
          onClick={onOpenToc}
        >
          <List size={18} strokeWidth={1.75} />
        </IconButton>


        {/* Scrubbing Preview Tooltip */}
        {scrubIndex !== null && displayChapter && (
          <div
            className="glass-reader-panel pointer-events-none absolute -top-12 left-1/2 max-w-[88%] -translate-x-1/2 truncate rounded-[var(--ui-radius-pill)] px-3.5 py-1.5 text-[12px] font-medium"
            style={{ color: 'var(--r-ink)' }}
          >
            {displayChapter.title}
          </div>
        )}

        <IconButton
          ariaLabel="上一章"
          surface="reader"
          disabled={chapterIndex <= 0}
          onClick={onPrevChapter}
        >
          <ChevronLeft size={19} strokeWidth={1.75} />
        </IconButton>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div
            className="flex items-center justify-between px-0.5 text-[11px] tabular-nums"
            style={{ color: 'var(--r-ink-muted)' }}
          >
            <span className="flex items-center gap-1.5">
              <span>
                {displayIndex + 1} / {totalChapters}
              </span>
              {pageLabel && (
                <span className="opacity-70">{pageLabel}</span>
              )}
            </span>
            <span>{progressPct}%</span>
          </div>
          <AppleSlider
            value={displayIndex}
            min={0}
            max={Math.max(0, totalChapters - 1)}
            step={1}
            ariaLabel="章节进度"
            surface="reader"
            onChange={(val) => setScrubIndex(val)}
            onCommit={(val) => {
              setScrubIndex(null);
              if (val !== chapterIndex) {
                onJumpChapter(val);
              }
            }}
          />
        </div>

        <IconButton
          ariaLabel="下一章"
          surface="reader"
          disabled={chapterIndex >= totalChapters - 1}
          onClick={onNextChapter}
        >
          <ChevronRight size={19} strokeWidth={1.75} />
        </IconButton>
      </div>
    </>
  );
}
