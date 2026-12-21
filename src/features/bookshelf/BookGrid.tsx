import { DropdownMenu } from '@radix-ui/themes';
import { BookOpen, Ellipsis, Trash2 } from 'lucide-react';
import type { Book } from '@/api/types';
import { IconButton } from '@/components/ui/IconButton';
import { BookCover } from './BookCover';

export function calcBookProgress(book: Book): number {
  const total = book.totalChapterNum ?? 0;
  const idx = book.durChapterIndex ?? 0;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((idx + 1) / total) * 100)));
}

export interface BookCollectionProps {
  books: Book[];
  onOpenBook: (book: Book) => void;
  onRequestDelete: (book: Book) => void;
}

export function BookGrid({
  books,
  onOpenBook,
  onRequestDelete,
}: BookCollectionProps) {
  return (
    <div className="library-grid">
      {books.map((book) => {
        const pct = calcBookProgress(book);
        return (
          <article key={book.bookUrl} className="library-book">
            <BookCover
              book={book}
              progressPercent={pct}
              className="aspect-[3/4.25] w-full"
            />
            <button className="book-link truncate" onClick={() => onOpenBook(book)}>
              {book.name}
            </button>
            <div className="book-byline flex items-center gap-2">
              <span className="truncate">{book.author || '佚名'}</span>
              {pct > 0 && (
                <span className="book-progress-text shrink-0 tabular-nums">{pct}%</span>
              )}
            </div>
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger>
                <IconButton ariaLabel={`更多操作：${book.name}`} tooltip="更多操作" size="sm">
                  <Ellipsis size={18} />
                </IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="end">
                <DropdownMenu.Item onSelect={() => onOpenBook(book)}>
                  <BookOpen size={16} />阅读
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  color="red"
                  onSelect={() =>
                    window.setTimeout(() => {
                      document
                        .querySelector<HTMLElement>(
                          `button[aria-label="更多操作：${book.name}"]`
                        )
                        ?.focus();
                      onRequestDelete(book);
                    }, 50)
                  }
                >
                  <Trash2 size={16} />移出书架
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </article>
        );
      })}
    </div>
  );
}