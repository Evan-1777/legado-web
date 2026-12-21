import { Trash2 } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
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
              <button
                className="book-link truncate"
                onClick={() => onOpenBook(book)}
              >
                {book.name}
              </button>
              <div className="book-byline truncate">
                {book.author || '佚名'}
                {chapterLine && ` · ${chapterLine}`}
                {timeStr && <span className="book-time"> · {timeStr}</span>}
              </div>
            </div>
            <div className="library-item-actions">
              <div className="library-item-progress">
                <span className="tabular-nums">{pct}%</span>
                <div
                  className="library-progress-track"
                  role="progressbar"
                  aria-label={`${book.name} 阅读进度`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                >
                  <div style={{ width: `${pct}%` }} />
                </div>
              </div>

              <IconButton
                ariaLabel={`移出书架：${book.name}`}
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onRequestDelete(book);
                }}
              >
                <Trash2 size={16} />
              </IconButton>
            </div>
          </article>
        );
      })}
    </div>
  );
}
