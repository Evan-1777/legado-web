export interface ReaderStatusBarProps {
  visible: boolean;
  bookTitle: string;
  chapterTitle: string;
  modeLabel: string;
  progressLabel: string;
}

export function ReaderHeaderBar({
  visible,
  bookTitle,
  chapterTitle,
}: Pick<ReaderStatusBarProps, 'visible' | 'bookTitle' | 'chapterTitle'>) {
  if (!visible) {
    return <div className="shrink-0 pt-safe" />;
  }

  return (
    <div className="reader-status-bar reader-status-bar--top">
      <span className="truncate font-medium">{bookTitle}</span>
      <span className="truncate text-right">{chapterTitle}</span>
    </div>
  );
}

export function ReaderFooterBar({
  visible,
  modeLabel,
  progressLabel,
}: Pick<ReaderStatusBarProps, 'visible' | 'modeLabel' | 'progressLabel'>) {
  if (!visible) {
    return <div className="shrink-0 pb-safe" />;
  }

  return (
    <div className="reader-status-bar reader-status-bar--bottom">
      <span>{modeLabel}</span>
      <span>{progressLabel}</span>
    </div>
  );
}
