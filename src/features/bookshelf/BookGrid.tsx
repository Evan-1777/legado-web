import { DropdownMenu, IconButton } from '@radix-ui/themes';
import { BookOpen, Ellipsis, Trash2 } from 'lucide-react';
import type { Book } from '@/api/types';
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
      {books.map(book => {
        const pct = calcBookProgress(book);
        return (
          <article key={book.bookUrl} className="library-book">
            <BookCover book={book} progressPercent={pct} className="aspect-[3/4.25] w-full" />
            <button className="book-link truncate" onClick={() => onOpenBook(book)}>{book.name}</button>
            <div className="book-byline truncate">
              {book.author || '佚名'}
              {pct > 0 && <span className="tabular-nums"> · {pct}%</span>}
            </div>
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger>
                <IconButton variant="ghost" aria-label={`更多操作：${book.name}`}><Ellipsis size={18} strokeWidth={1.75} /></IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="end">
                <DropdownMenu.Item onSelect={() => onOpenBook(book)}><BookOpen size={16} strokeWidth={1.75} />阅读</DropdownMenu.Item>
                <DropdownMenu.Item color="red" onSelect={() => onRequestDelete(book)}><Trash2 size={16} strokeWidth={1.75} />移出书架</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </article>
        );
      })}
    </div>
  );
}
