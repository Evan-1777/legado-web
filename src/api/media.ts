import { resolveHttpUrl } from './endpoint';
import type { Book, EndpointConfig, SearchBook } from './types';

export interface TypographicCoverTheme {
  bg: string;
  fg: string;
}

const COVER_THEME_COUNT = 6;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getTypographicCoverTheme(
  name: string,
  author = ''
): TypographicCoverTheme {
  const idx = hashString(`${name}::${author}`) % COVER_THEME_COUNT;
  return {
    bg: `var(--cover-bg-${idx})`,
    fg: `var(--cover-fg-${idx})`,
  };
}

export function buildCoverProxyUrl(
  endpoint: EndpointConfig,
  coverPath: string,
  originOverride?: string
): string {
  return resolveHttpUrl(endpoint, '/cover', { path: coverPath }, originOverride);
}

export function buildImageProxyUrl(
  endpoint: EndpointConfig,
  bookUrl: string,
  src: string,
  width?: number,
  originOverride?: string
): string {
  const safeWidth =
    typeof width === 'number' && Number.isFinite(width) && width > 0
      ? Math.round(width)
      : undefined;
  return resolveHttpUrl(
    endpoint,
    '/image',
    { url: bookUrl, path: src, width: safeWidth },
    originOverride
  );
}

export interface CoverCandidate {
  url: string;
  source: 'direct' | 'proxy';
  noReferrer: boolean;
}

/**
 * 3-tier cover resolution:
 * 1. Direct high-res remote URL (when safe against Mixed Content)
 * 2. Backend /cover?path=... fallback (84x112 thumbnail, handles local/auth covers)
 * 3. Typographic editorial cover rendered when candidates are exhausted
 */
export function resolveCoverCandidates(
  book: Pick<Book | SearchBook, 'coverUrl'> & { customCoverUrl?: string },
  endpoint: EndpointConfig,
  pageProtocol?: string,
  originOverride?: string
): CoverCandidate[] {
  const raw = (book.customCoverUrl || book.coverUrl || '').trim();
  if (!raw) return [];

  const proto =
    pageProtocol ??
    (typeof window !== 'undefined' ? window.location.protocol : 'http:');

  const candidates: CoverCandidate[] = [];
  const isHttpRemote = /^https?:\/\//i.test(raw);
  const isHttpsRemote = /^https:\/\//i.test(raw);

  if (isHttpRemote && (proto !== 'https:' || isHttpsRemote)) {
    candidates.push({ url: raw, source: 'direct', noReferrer: true });
  }

  candidates.push({
    url: buildCoverProxyUrl(endpoint, raw, originOverride),
    source: 'proxy',
    noReferrer: false,
  });

  return candidates;
}