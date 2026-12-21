import { useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
} from 'lucide-react';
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
      <div
        inert={!visible}
        onClick={(e) => e.stopPropagation()}
        className={['reader-hud reader-hud--top', visible ? 'is-visible' : ''].join(' ')}
      >
        <IconButton ariaLabel="返回书架" surface="reader" onClick={onBack}>
          <ChevronLeft size={20} />
        </IconButton>

        <div className="reader-hud-title min-w-0 flex-1 px-2 text-center">
          <div className="truncate text-[14px] font-semibold leading-tight">
            {bookTitle}
          </div>
          <div className="reader-hud-subtitle truncate text-[11.5px] leading-tight mt-0.5">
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
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </IconButton>
        )}

        {typographyTrigger}
      </div>

      <div
        inert={!visible}
        onClick={(e) => e.stopPropagation()}
        className={['reader-hud reader-hud--bottom', visible ? 'is-visible' : ''].join(' ')}
      >
        <IconButton
          ariaLabel="目录"
          tooltip="目录 (T)"
          surface="reader"
          onClick={onOpenToc}
        >
          <List size={18} />
        </IconButton>

        {scrubIndex !== null && displayChapter && (
          <div className="reader-hud-scrub-preview">
            {displayChapter.title}
          </div>
        )}

        <IconButton
          ariaLabel="上一章"
          surface="reader"
          disabled={chapterIndex <= 0}
          onClick={onPrevChapter}
        >
          <ChevronLeft size={19} />
        </IconButton>

        <div className="reader-hud-progress flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="reader-hud-meta flex items-center justify-between px-0.5 text-[11px] tabular-nums">
            <span className="flex items-center gap-1.5">
              <span>
                {displayIndex + 1} / {totalChapters}
              </span>
              {pageLabel && <span className="opacity-70">{pageLabel}</span>}
            </span>
            <span>{progressPct}%</span>
          </div>
          <AppleSlider
            value={displayIndex}
            min={0}
            max={Math.max(0, totalChapters - 1)}
            step={1}
            ariaLabel="章节进度"
            valueText={`第 ${displayIndex + 1} 章，共 ${totalChapters} 章`}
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
          <ChevronRight size={19} />
        </IconButton>
      </div>
    </>
  );
}
