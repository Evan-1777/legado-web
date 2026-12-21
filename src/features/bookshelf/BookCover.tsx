import { useEffect, useMemo, useState } from 'react';
import { getTypographicCoverTheme, resolveCoverCandidates } from '@/api/media';
import type { Book, SearchBook } from '@/api/types';
import { useConnectionStore } from '@/stores/connectionStore';

export interface BookCoverProps {
  book: Pick<Book | SearchBook, 'name' | 'author' | 'coverUrl'> & {
    customCoverUrl?: string;
  };
  compact?: boolean;
  progressPercent?: number;
  className?: string;
}

export function BookCover({
  book,
  compact = false,
  progressPercent,
  className = '',
}: BookCoverProps) {
  const endpoint = useConnectionStore((s) => s.getActiveEndpoint());

  const candidates = useMemo(
    () => resolveCoverCandidates(book, endpoint),
    [book.coverUrl, book.customCoverUrl, endpoint]
  );

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setCandidateIndex(0);
    setLoaded(false);
  }, [candidates]);

  const current = candidates[candidateIndex];
  const theme = useMemo(
    () => getTypographicCoverTheme(book.name, book.author),
    [book.name, book.author]
  );

  const clampedPct =
    typeof progressPercent === 'number' && Number.isFinite(progressPercent)
      ? Math.max(0, Math.min(100, progressPercent))
      : null;

  return (
    <div
      className={[
        'book-jacket relative overflow-hidden select-none',
        className,
      ].join(' ')}
      style={{
        background: theme.bg,
        color: theme.fg,
      }}
    >
      <div className={compact ? 'cover-mini' : 'cover-title'} aria-hidden="true">
        <strong>{book.name}</strong>
        {!compact && <span>{book.author || '佚名'}</span>}
      </div>

      {current && (
        <img
          src={current.url}
          alt={book.name}
          loading="lazy"
          decoding="async"
          referrerPolicy={current.noReferrer ? 'no-referrer' : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setCandidateIndex((i) => i + 1);
          }}
          className={[
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-200',
            loaded ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />
      )}

      {clampedPct !== null && clampedPct > 0 && !compact && (
        <div
          role="progressbar"
          aria-label={`${book.name} 阅读进度`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clampedPct}
          className="book-progress-rail absolute inset-x-0 bottom-0 z-[2] h-[3px]"
        >
          <div
            className="book-progress-fill h-full rounded-r-full"
            style={{ width: `${clampedPct}%` }}
          />
        </div>
      )}
    </div>
  );
}
