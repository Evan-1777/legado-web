import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

const shelfScrollState = { y: 0 };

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
    books,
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

  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void refresh();
  }, [activeEndpointId, refresh]);

  useEffect(() => {
    setDeleteTarget(null);
  }, [activeEndpointId]);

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

  const recent = useMemo(
    () =>
      books
        .filter((book) => (book.durChapterTime ?? 0) > 0)
        .sort((a, b) => (b.durChapterTime ?? 0) - (a.durChapterTime ?? 0))
        .slice(0, 3),
    [books]
  );
  const showRecent = !filterQuery.trim() && recent.length > 0;

  const restoredRef = useRef(false);

  useLayoutEffect(() => {
    if (loading || !hasLoaded || restoredRef.current) return;
    if (shelfScrollState.y <= 0) {
      restoredRef.current = true;
      return;
    }
    restoredRef.current = true;
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: shelfScrollState.y, left: 0 });
    });
    return () => {
      cancelAnimationFrame(frame);
      restoredRef.current = false;
    };
  }, [loading, hasLoaded, visibleBooks.length]);

  const handleOpenBook = (book: Book) => {
    shelfScrollState.y = window.scrollY;
    navigate({ view: 'reader', bookUrl: book.bookUrl });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await removeBook(deleteTarget);
      toast.show(`已移出「${deleteTarget.name}」`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '移出失败');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="library-page">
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
            {recent.map((book) => (
              <article key={book.bookUrl} className="resume-entry">
                <BookCover book={book} compact className="resume-cover" />
                <div className="min-w-0">
                  <button
                    className="book-link truncate"
                    onClick={() => handleOpenBook(book)}
                  >
                    {book.name}
                  </button>
                  <div className="book-byline truncate">
                    {book.durChapterTitle || book.author}
                  </div>
                </div>
              </article>
            ))}
          </aside>
        )}
        <section className="collection" aria-label="藏书">
          {books.length > 0 && (
            <CollectionToolbar
              totalCount={visibleBooks.length}
              filterQuery={filterQuery}
              refreshing={loading}
              onRefresh={() => void refresh()}
            />
          )}
          {loading && !hasLoaded && (
            <div className="library-grid" aria-label="正在加载书架">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="flex flex-col">
                  <div className="animate-shimmer aspect-[3/4.25] w-full rounded-[var(--ui-radius-ctrl)]" />
                  <div className="mt-2.5 h-3 w-3/4 rounded-[var(--ui-radius-ctrl)] bg-[var(--ui-surface-interactive-hover)]" />
                  <div className="mt-1.5 h-2.5 w-1/2 rounded-[var(--ui-radius-ctrl)] bg-[var(--ui-surface-interactive-hover)]" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && books.length === 0 && (
            <div className="library-state">
              <div className="library-state-icon library-state-icon--danger">
                <AlertCircle size={26} />
              </div>
              <h2 className="library-state-title">无法连接服务</h2>
              <p className="library-state-copy">{error}</p>
              <div className="library-state-actions">
                <button
                  type="button"
                  onClick={() => void refresh()}
                  className="ui-button ui-button--primary"
                >
                  <RefreshCw size={15} />
                  <span>重试</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenConnection}
                  className="ui-button ui-button--secondary"
                >
                  <Settings size={15} />
                  <span>连接设置</span>
                </button>
              </div>
            </div>
          )}

          {!loading && error && books.length > 0 && (
            <div className="library-error-banner" role="alert">
              <AlertCircle size={16} />
              <span className="min-w-0 flex-1">{error}</span>
              <button
                type="button"
                className="ui-button ui-button--secondary"
                onClick={() => void refresh()}
              >
                <RefreshCw size={14} />
                <span>重试</span>
              </button>
            </div>
          )}

          {!loading && !error && hasLoaded && books.length === 0 && (
            <div className="library-state">
              <div className="library-state-icon">
                <BookOpen size={26} />
              </div>
              <h2 className="library-state-title">书架为空</h2>
              <div className="library-state-actions">
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="ui-button ui-button--primary"
                >
                  <Upload size={15} />
                  <span>上传本地书籍</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className="ui-button ui-button--secondary"
                >
                  <Search size={15} />
                  <span>在线搜书</span>
                </button>
              </div>
            </div>
          )}

          {!loading && books.length > 0 && visibleBooks.length === 0 && (
            <div className="library-state library-state--compact">
              <p className="library-state-copy">无匹配书籍</p>
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                className="ui-button ui-button--secondary"
              >
                清除筛选
              </button>
            </div>
          )}

          {visibleBooks.length > 0 &&
            (bookshelfView === 'grid' ? (
              <BookGrid
                books={visibleBooks}
                onOpenBook={handleOpenBook}
                onRequestDelete={setDeleteTarget}
              />
            ) : (
              <BookList
                books={visibleBooks}
                onOpenBook={handleOpenBook}
                onRequestDelete={setDeleteTarget}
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
        message={deleteTarget ? `确认将《${deleteTarget.name}》从书架移除？` : ''}
        confirmLabel="移出"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}