import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  RefreshCw,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import type { Book } from '@/api/types';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { toast } from '@/components/ui/Toast';
import { navigate } from '@/router';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { BookGrid } from './BookGrid';
import { BookList } from './BookList';
import { BookCover } from './BookCover';
import { BookshelfHeader, CollectionToolbar } from './BookshelfHeader';
import { UploadBookModal } from './UploadBookModal';

let savedBookshelfScrollY = 0;

export interface BookshelfPageProps {
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onOpenConnection: () => void;
}

export function BookshelfPage({
  onOpenSearch,
  onOpenSettings,
  onOpenConnection,
}: BookshelfPageProps) {
  const {
    endpointId: booksEndpointId,
    books: rawBooks,
    loading,
    hasLoaded,
    error,
    filterQuery,
    setFilterQuery,
    refresh,
    removeBook,
  } = useBookshelfStore();
  const activeEndpointId = useConnectionStore((s) => s.activeEndpointId);
  const { bookshelfView, bookshelfSort } = useSettingsStore((s) => s.settings);

  const books = booksEndpointId === activeEndpointId ? rawBooks : [];

  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    book: Book;
    endpointId: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setDeleteTarget(null);
    void refresh();
  }, [activeEndpointId, refresh]);

  // Restore scroll position after returning from reader once books render.
  useEffect(() => {
    if (!hasLoaded || books.length === 0 || savedBookshelfScrollY <= 0) return;
    const y = savedBookshelfScrollY;
    savedBookshelfScrollY = 0;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [hasLoaded, books.length]);

  const visibleBooks = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    const filtered = q
      ? books.filter(
          (b) =>
            b.name.toLowerCase().includes(q) ||
            (b.author || '').toLowerCase().includes(q)
        )
      : books;

    const list = [...filtered];
    if (bookshelfSort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
    } else if (bookshelfSort === 'latest') {
      list.sort((a, b) => (b.latestChapterTime ?? 0) - (a.latestChapterTime ?? 0));
    } else {
      list.sort((a, b) => (b.durChapterTime ?? 0) - (a.durChapterTime ?? 0));
    }
    return list;
  }, [books, filterQuery, bookshelfSort]);

  const recent = useMemo(() => books
    .filter(book => (book.durChapterTime ?? 0) > 0)
    .sort((a, b) => (b.durChapterTime ?? 0) - (a.durChapterTime ?? 0))
    .slice(0, 3), [books]);
  const showRecent = !filterQuery.trim() && recent.length > 0;

  const handleOpenBook = (book: Book) => {
    savedBookshelfScrollY = window.scrollY;
    navigate({ view: 'reader', bookUrl: book.bookUrl });
  };

  const handleRequestDelete = (book: Book) => {
    setDeleteTarget({ book, endpointId: activeEndpointId });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await removeBook(deleteTarget.book, deleteTarget.endpointId);
      toast.show(`已移出「${deleteTarget.book.name}」`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '移出失败');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-full bg-[var(--l0-bg)] pb-[calc(64px+env(safe-area-inset-bottom))]">
      <BookshelfHeader
        filterQuery={filterQuery}
        onFilterChange={setFilterQuery}
        onOpenSearch={onOpenSearch}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenSettings={onOpenSettings}
      />

      <main className="library-width library-layout">
        {showRecent && (
          <aside className="resume" aria-labelledby="resume-title">
            <h2 id="resume-title">继续阅读</h2>
            {recent.map(book => (
              <article key={book.bookUrl} className="resume-entry">
                <BookCover book={book} compact className="resume-cover" />
                <div className="min-w-0">
                  <button className="book-link truncate" onClick={() => handleOpenBook(book)}>
                    {book.name}
                  </button>
                  <div className="book-byline truncate">{book.durChapterTitle || book.author}</div>
                </div>
              </article>
            ))}
          </aside>
        )}
        <section className="collection" aria-label="藏书">
          {books.length > 0 && (
            <CollectionToolbar totalCount={visibleBooks.length} filterQuery={filterQuery}
              refreshing={loading} onRefresh={() => void refresh()} />
          )}
          {/* State 1: Initial Loading Skeleton */}
          {loading && !hasLoaded && (
            <div className="library-grid">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="flex flex-col">
                  <div className="animate-shimmer aspect-[3/4.25] w-full rounded-[6px_10px_10px_6px]" />
                  <div className="mt-2.5 h-3 w-3/4 rounded-md bg-[var(--fill-control)]" />
                  <div className="mt-1.5 h-2.5 w-1/2 rounded-md bg-[var(--fill-control)]" />
                </div>
              ))}
            </div>
          )}

          {/* State 2: Connection / Load Error */}
          {!loading && error && books.length === 0 && (
            <div className="mx-auto my-24 flex max-w-[400px] flex-col items-center gap-3.5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-[var(--ui-radius-card)] bg-[var(--ui-surface-panel)] text-[var(--ui-status-danger-fg)]">
                <AlertCircle size={26} strokeWidth={1.75} />
              </div>
              <h2 className="m-0 text-[17px] font-semibold text-[var(--ui-text-primary)]">
                无法连接服务
              </h2>
              <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ui-text-secondary)]">
                {error}
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void refresh()}
                  className="touch-hit-target inline-flex h-9 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-accent-solid)] px-4 text-[13.5px] font-medium text-[var(--ui-accent-contrast)] transition-colors hover:bg-[var(--ui-accent-hover)]"
                >
                  <RefreshCw size={15} strokeWidth={1.75} />
                  <span>重试</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenConnection}
                  className="touch-hit-target inline-flex h-9 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-4 text-[13.5px] font-medium text-[var(--ui-text-primary)] transition-colors hover:bg-[var(--ui-surface-interactive-active)]"
                >
                  <Settings size={15} strokeWidth={1.75} />
                  <span>连接设置</span>
                </button>
              </div>
            </div>
          )}

          {/* State 3: Empty Bookshelf */}
          {!loading && !error && hasLoaded && books.length === 0 && (
            <div className="mx-auto my-24 flex max-w-[380px] flex-col items-center gap-3.5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-[var(--ui-radius-card)] bg-[var(--ui-surface-panel)] text-[var(--ui-text-secondary)]">
                <BookOpen size={26} strokeWidth={1.75} />
              </div>
              <h2 className="m-0 text-[17px] font-semibold text-[var(--ui-text-primary)]">
                书架为空
              </h2>
              <div className="mt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="touch-hit-target inline-flex h-9 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-accent-solid)] px-4 text-[13.5px] font-medium text-[var(--ui-accent-contrast)] transition-colors hover:bg-[var(--ui-accent-hover)]"
                >
                  <Upload size={15} strokeWidth={1.75} />
                  <span>上传本地书籍</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="touch-hit-target inline-flex h-9 items-center gap-1.5 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-4 text-[13.5px] font-medium text-[var(--ui-text-primary)] transition-colors hover:bg-[var(--ui-surface-interactive-active)]"
                >
                  <Search size={15} strokeWidth={1.75} />
                  <span>在线搜书</span>
                </button>
              </div>
            </div>
          )}

          {/* State 4: Filtered Empty */}
          {!loading && books.length > 0 && visibleBooks.length === 0 && (
            <div className="mx-auto my-20 flex max-w-[320px] flex-col items-center gap-3 text-center">
              <p className="m-0 text-[14.5px] text-[var(--ui-text-secondary)]">
                无匹配书籍
              </p>
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="touch-hit-target h-8 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-3.5 text-[13px] font-medium text-[var(--ui-text-primary)] hover:bg-[var(--ui-surface-interactive-active)]"
              >
                清除筛选
              </button>
            </div>
          )}

          {/* State 5: Normal Bookshelf */}
          {visibleBooks.length > 0 &&
            (bookshelfView === 'grid' ? (
              <BookGrid
                books={visibleBooks}
                onOpenBook={handleOpenBook}
                onRequestDelete={handleRequestDelete}
              />
            ) : (
              <BookList
                books={visibleBooks}
                onOpenBook={handleOpenBook}
                onRequestDelete={handleRequestDelete}
              />
            ))}
        </section>
      </main>

      <UploadBookModal open={uploadOpen} onOpenChange={setUploadOpen} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => {
          if (!next) setDeleteTarget(null);
        }}
        title="移出书架"
        message={deleteTarget ? `确认将《${deleteTarget.book.name}》从书架移除？` : ''}
        confirmLabel="移出"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
