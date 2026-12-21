import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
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

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = keyword.trim();
    if (!q) return;

    stopSession();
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
      <div className="flex flex-col gap-4 p-5">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex flex-1 items-center">
            <Search
              size={15}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 text-[var(--ui-text-muted)]"
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="书名或作者"
              aria-label="搜索书名或作者"
              autoFocus
              className="h-[38px] w-full rounded-[var(--ui-radius-ctrl)] border bg-[var(--ui-surface-panel)] pl-[34px] pr-3 text-[14px] text-[var(--ui-text-primary)] placeholder:text-[var(--ui-text-muted)] focus:border-[var(--ui-border-focus)] focus:outline-none"
              style={{ borderColor: 'var(--ui-border-subtle)' }}
            />
          </div>
          {searching ? (
            <button
              type="button"
              onClick={stopSession}
              className="touch-hit-target h-[38px] shrink-0 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-4 text-[13.5px] font-medium text-[var(--ui-text-primary)] hover:bg-[var(--ui-surface-interactive-active)]"
            >
              停止
            </button>
          ) : (
            <button
              type="submit"
              disabled={!keyword.trim()}
              className="touch-hit-target h-[38px] shrink-0 rounded-[var(--ui-radius-pill)] bg-[var(--ui-accent-solid)] px-4 text-[13.5px] font-medium text-[var(--ui-accent-contrast)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-45"
            >
              搜索
            </button>
          )}
        </form>

        {error && (
          <div className="rounded-[var(--ui-radius-card)] bg-[var(--ui-status-danger-bg)] px-3.5 py-2.5 text-[13px] text-[var(--ui-status-danger-fg)]">
            {error}
          </div>
        )}

        {searching && (
          <div className="flex items-center gap-2 text-[12.5px] text-[var(--ui-text-secondary)]">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--ui-accent-solid)]" />
            <span>正在检索书源（已获取 {results.length} 条）</span>
          </div>
        )}

        {results.length > 0 && (
          <div className="overflow-hidden rounded-[var(--ui-radius-card)] bg-[var(--ui-surface-panel)]">
            {results.map((item, idx) => {
              const key = `${item.bookUrl}::${item.origin}`;
              const inShelf = shelfUrlSet.has(item.bookUrl);
              const busy = addingKey === key;

              return (
                <article
                  key={key}
                  style={idx > 0 ? { borderTop: '1px solid var(--ui-border-subtle)' } : undefined}
                  className="flex items-start gap-3.5 p-3.5"
                >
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
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--ui-text-muted)]">
                      {item.originName && (
                        <span className="rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-subtle)] px-2 py-0.5 text-[var(--ui-text-secondary)]">
                          {item.originName}
                        </span>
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

                  <div className="flex shrink-0 flex-col gap-1.5 min-[600px]:flex-row">
                    {inShelf ? (
                      <button
                        type="button"
                        onClick={() => void handleTryRead(item)}
                        className="touch-hit-target inline-flex h-8 items-center gap-1 rounded-[var(--ui-radius-pill)] bg-[var(--ui-status-success-bg)] px-3 text-[12.5px] font-medium text-[var(--ui-status-success-fg)]"
                      >
                        <Check size={14} strokeWidth={1.75} />
                        <span>阅读</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleTryRead(item)}
                          className="touch-hit-target h-8 rounded-[var(--ui-radius-pill)] bg-[var(--ui-surface-interactive-hover)] px-3 text-[12.5px] font-medium text-[var(--ui-text-primary)] hover:bg-[var(--ui-surface-interactive-active)] disabled:opacity-45"
                        >
                          试读
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleAddToShelf(item)}
                          className="touch-hit-target inline-flex h-8 items-center gap-1 rounded-[var(--ui-radius-pill)] bg-[var(--ui-accent-solid)] px-3 text-[12.5px] font-medium text-[var(--ui-accent-contrast)] hover:bg-[var(--ui-accent-hover)] disabled:opacity-45"
                        >
                          <Plus size={14} strokeWidth={1.75} />
                          <span>书架</span>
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
          <div className="py-12 text-center text-[13.5px] text-[var(--ui-text-secondary)]">
            未找到相关书籍
          </div>
        )}
      </div>
    </GlassModal>
  );
}
