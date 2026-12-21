import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Plus, RefreshCw, Search, Square } from 'lucide-react';
import { startBookSearch, type SearchSession } from '@/api/searchSocket';
import type { SearchBook } from '@/api/types';
import { GlassModal } from '@/components/ui/GlassModal';
import { toast } from '@/components/ui/Toast';
import { BookCover } from '@/features/bookshelf/BookCover';
import { navigate } from '@/router';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';

export interface OnlineSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OnlineSearchModal({
  open,
  onOpenChange,
}: OnlineSearchModalProps) {
  const [keyword, setKeyword] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [results, setResults] = useState<SearchBook[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingKey, setAddingKey] = useState<string | null>(null);

  const sessionRef = useRef<SearchSession | null>(null);
  const getActiveEndpoint = useConnectionStore((s) => s.getActiveEndpoint);
  const { books, addBook } = useBookshelfStore();

  const shelfUrlSet = new Set(books.map((b) => b.bookUrl));

  const stopSession = () => {
    sessionRef.current?.cancel();
    sessionRef.current = null;
    setSearching(false);
  };

  useEffect(() => {
    if (!open) {
      stopSession();
    }
    return () => {
      sessionRef.current?.cancel();
      sessionRef.current = null;
    };
  }, [open]);

  const runSearch = (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;

    stopSession();
    setSubmittedQuery(q);
    setResults([]);
    setError(null);
    setHasSearched(true);
    setSearching(true);

    sessionRef.current = startBookSearch(getActiveEndpoint(), q, {
      onBatch: (batch) => {
        setResults((prev) => [...prev, ...batch]);
      },
      onFinish: () => {
        setSearching(false);
        sessionRef.current = null;
      },
      onError: (msg) => {
        setSearching(false);
        setError(msg);
        sessionRef.current = null;
      },
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(keyword);
  };

  const handleAddToShelf = async (item: SearchBook) => {
    const key = `${item.bookUrl}::${item.origin}`;
    if (addingKey) return;
    setAddingKey(key);
    try {
      await addBook(item);
      toast.success(`已加入《${item.name}》`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '加入书架失败');
    } finally {
      setAddingKey(null);
    }
  };

  const handleTryRead = async (item: SearchBook) => {
    const key = `${item.bookUrl}::${item.origin}`;
    if (addingKey) return;
    if (!shelfUrlSet.has(item.bookUrl)) {
      setAddingKey(key);
      try {
        await addBook(item);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : '无法打开书籍');
        setAddingKey(null);
        return;
      }
      setAddingKey(null);
    }
    stopSession();
    onOpenChange(false);
    navigate({ view: 'reader', bookUrl: item.bookUrl });
  };

  return (
    <GlassModal
      open={open}
      onOpenChange={(next) => {
        if (!next) stopSession();
        onOpenChange(next);
      }}
      title="在线搜书"
      size="lg"
    >
      <div className="search-panel">
        <form onSubmit={handleSearch} className="search-form" role="search">
          <div className="search-field">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 text-[var(--ui-text-muted)]"
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="书名或作者"
              aria-label="搜索书名或作者"
              autoFocus
              className="ui-input search-input"
            />
          </div>
          {searching ? (
            <button
              type="button"
              onClick={stopSession}
              aria-label="停止搜索"
              className="ui-button ui-button--secondary shrink-0"
            >
              <Square size={14} />
              <span>停止</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!keyword.trim()}
              aria-label="搜索"
              className="ui-button ui-button--primary shrink-0"
            >
              <Search size={15} />
              <span>搜索</span>
            </button>
          )}
        </form>

        {error && (
          <div role="alert" className="settings-alert settings-alert--error">
            <AlertCircle size={16} className="shrink-0" />
            <span className="min-w-0 flex-1">{error}</span>
            <button
              type="button"
              onClick={() => runSearch(submittedQuery || keyword)}
              className="ui-button ui-button--secondary shrink-0"
            >
              <RefreshCw size={14} />
              <span>重试</span>
            </button>
          </div>
        )}

        {searching && (
          <div className="search-progress" role="status">
            <span className="search-progress-dot" />
            <span>正在检索（已获取 {results.length} 条）</span>
          </div>
        )}

        {results.length > 0 && (
          <div className="search-results">
            {results.map((item) => {
              const key = `${item.bookUrl}::${item.origin}`;
              const inShelf = shelfUrlSet.has(item.bookUrl);
              const busy = addingKey === key;

              return (
                <article key={key} className="search-result">
                  <BookCover
                    book={item}
                    compact
                    className="h-[66px] w-[48px] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="truncate text-[14.5px] font-semibold text-[var(--ui-text-primary)]">
                        {item.name}
                      </span>
                      <span className="text-[12.5px] text-[var(--ui-text-secondary)]">
                        {item.author || '佚名'}
                      </span>
                    </div>
                    <div className="search-result-meta">
                      {item.originName && (
                        <span className="settings-badge">{item.originName}</span>
                      )}
                      {item.kind && (
                        <span className="truncate">{item.kind.split(',')[0]}</span>
                      )}
                      {item.latestChapterTitle && (
                        <span className="truncate">· {item.latestChapterTitle}</span>
                      )}
                    </div>
                    {item.intro && (
                      <p className="m-0 mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--ui-text-secondary)]">
                        {item.intro.trim()}
                      </p>
                    )}
                  </div>

                  <div className="search-result-actions">
                    {inShelf ? (
                      <button
                        type="button"
                        onClick={() => void handleTryRead(item)}
                        className="ui-button ui-button--secondary"
                      >
                        <Check size={14} />
                        <span>阅读</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={Boolean(addingKey)}
                          onClick={() => void handleTryRead(item)}
                          className="ui-button ui-button--secondary"
                        >
                          试读
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(addingKey)}
                          onClick={() => void handleAddToShelf(item)}
                          aria-busy={busy}
                          className="ui-button ui-button--primary"
                        >
                          <Plus size={14} />
                          <span>加入书架</span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!searching && hasSearched && !error && results.length === 0 && (
          <div className="settings-empty">未找到相关书籍</div>
        )}
      </div>
    </GlassModal>
  );
}
