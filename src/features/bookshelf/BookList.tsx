import { IconButton } from '@radix-ui/themes';
import { Trash2 } from 'lucide-react';
import { BookCover } from './BookCover';
import { calcBookProgress, type BookCollectionProps } from './BookGrid';

function formatRelativeTime(timestamp?: number): string {
  if (!timestamp || timestamp <= 0) return '';
  const diff = Date.now() - timestamp;
  if (diff < 60_000) return '刚刚';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} 小时前`;
  const days = Math.floor(diff / 86_400_000);
  if (days < 30) return `${days} 天前`;
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function BookList({
  books,
  onOpenBook,
  onRequestDelete,
}: BookCollectionProps) {
  return (
    <div className="library-list">
      {books.map((book) => {
        const pct = calcBookProgress(book);
        const chapterLine = book.durChapterTitle || book.latestChapterTitle || '';
        const timeStr = formatRelativeTime(book.durChapterTime);

        return (
          <article className="library-item" key={book.bookUrl}>
            <BookCover
              book={book}
              compact
              className="h-[64px] w-[46px] shrink-0"
            />

            <div className="min-w-0 flex-1">
              <button className="book-link truncate" onClick={() => onOpenBook(book)}>{book.name}</button>
              <div className="book-byline truncate">
                {book.author || '佚名'} · {chapterLine}
                {timeStr && <span className="book-time"> · {timeStr}</span>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 min-[600px]:gap-4">
              <div className="flex w-[64px] flex-col items-end gap-1.5 min-[600px]:w-[112px]">
                <span className="text-[12px] font-medium tabular-nums text-[var(--ui-text-secondary)]">
                  {pct}%
                </span>
                <div className="h-[4px] w-full overflow-hidden rounded-full bg-[var(--ui-control-track)]">
                  <div
                    className="h-full rounded-full bg-[var(--ui-accent-solid)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <IconButton
                variant="ghost"
                aria-label={`移出书架：${book.name}`}
                className="touch-hit-target text-[var(--ui-text-secondary)] hover:text-[var(--ui-status-danger-fg)]"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestDelete(book);
                }}
              >
                <Trash2 size={16} strokeWidth={1.75} />
              </IconButton>
            </div>
          </article>
        );
      })}
    </div>
  );
}
