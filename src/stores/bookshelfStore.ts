import { create } from 'zustand';
import { deleteBook, getBookshelf, saveBook } from '@/api/client';
import type { Book, EndpointConfig, SearchBook } from '@/api/types';
import { useConnectionStore } from './connectionStore';

export function endpointIdentityKey(endpoint: EndpointConfig | null | undefined): string {
  if (!endpoint) return '';
  return JSON.stringify([
    endpoint.id,
    endpoint.mode,
    endpoint.baseUrl,
    endpoint.wsUrl ?? '',
    endpoint.wsPortOffset ?? '',
  ]);
}

interface BookshelfStore {
  books: Book[];
  loading: boolean;
  hasLoaded: boolean;
  error: string | null;
  loadedEndpoint: EndpointConfig | null;
  filterQuery: string;
  setFilterQuery: (query: string) => void;
  refresh: () => Promise<void>;
  addBook: (book: Book | SearchBook) => Promise<void>;
  removeBook: (book: Book) => Promise<void>;
  patchBookProgress: (
    bookUrl: string,
    patch: Partial<
      Pick<
        Book,
        'durChapterIndex' | 'durChapterPos' | 'durChapterTime' | 'durChapterTitle' | 'totalChapterNum'
      >
    >
  ) => void;
  findBook: (bookUrl: string) => Book | undefined;
}

let activeController: AbortController | null = null;
let activeRequest: { endpointKey: string; promise: Promise<void> } | null = null;

export const useBookshelfStore = create<BookshelfStore>((set, get) => ({
  books: [],
  loading: false,
  hasLoaded: false,
  error: null,
  loadedEndpoint: null,
  filterQuery: '',

  setFilterQuery: (filterQuery) => set({ filterQuery }),

  refresh: () => {
    const endpoint = useConnectionStore.getState().getActiveEndpoint();
    const endpointKey = endpointIdentityKey(endpoint);
    if (activeRequest && activeRequest.endpointKey === endpointKey) {
      return activeRequest.promise;
    }

    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    const currentLoaded = get().loadedEndpoint;
    const sameEndpoint =
      currentLoaded !== null && endpointIdentityKey(currentLoaded) === endpointKey;

    // Switching endpoints must never leave the previous service's books
    // visible or operable while the new request is in flight.
    set(
      sameEndpoint
        ? { loading: true, error: null }
        : {
            books: [],
            loading: true,
            hasLoaded: false,
            error: null,
            loadedEndpoint: null,
          }
    );

    const promise = (async () => {
      try {
        const books = await getBookshelf(endpoint, controller.signal);
        if (controller.signal.aborted) return;
        if (
          endpointIdentityKey(useConnectionStore.getState().getActiveEndpoint()) !==
          endpointKey
        ) {
          return;
        }
        set({
          books,
          loading: false,
          hasLoaded: true,
          error: null,
          loadedEndpoint: endpoint,
        });
        useConnectionStore.getState().setStatus('connected');
      } catch (err) {
        if (controller.signal.aborted) return;
        if (
          endpointIdentityKey(useConnectionStore.getState().getActiveEndpoint()) !==
          endpointKey
        ) {
          return;
        }
        const msg = err instanceof Error ? err.message : '加载书架失败';
        set(
          sameEndpoint
            ? { loading: false, hasLoaded: true, error: msg }
            : {
                books: [],
                loading: false,
                hasLoaded: true,
                error: msg,
                loadedEndpoint: null,
              }
        );
        useConnectionStore.getState().setStatus('error');
      }
    })();

    activeRequest = { endpointKey, promise };
    void promise.finally(() => {
      if (activeRequest?.promise === promise) activeRequest = null;
    });
    return promise;
  },

  addBook: async (book) => {
    const endpoint = useConnectionStore.getState().getActiveEndpoint();
    await saveBook(endpoint, book);
    await get().refresh();
  },

  removeBook: async (book) => {
    const loadedEndpoint = get().loadedEndpoint;
    const activeEndpoint = useConnectionStore.getState().getActiveEndpoint();
    if (
      !loadedEndpoint ||
      endpointIdentityKey(loadedEndpoint) !== endpointIdentityKey(activeEndpoint)
    ) {
      throw new Error('服务已切换，请刷新书架后重试');
    }
    await deleteBook(loadedEndpoint, book);
    const currentLoaded = get().loadedEndpoint;
    const currentActive = useConnectionStore.getState().getActiveEndpoint();
    if (
      !currentLoaded ||
      endpointIdentityKey(currentLoaded) !== endpointIdentityKey(loadedEndpoint) ||
      endpointIdentityKey(currentActive) !== endpointIdentityKey(loadedEndpoint)
    ) {
      return;
    }
    set((state) => ({
      books: state.books.filter((b) => b.bookUrl !== book.bookUrl),
    }));
  },

  patchBookProgress: (bookUrl, patch) => {
    set((state) => ({
      books: state.books.map((b) =>
        b.bookUrl === bookUrl ? { ...b, ...patch } : b
      ),
    }));
  },

  findBook: (bookUrl) => get().books.find((b) => b.bookUrl === bookUrl),
}));

// Switching or editing the active endpoint immediately isolates the old shelf
// before BookshelfPage's refresh effect runs on the next render.
let lastActiveEndpointKey = endpointIdentityKey(
  useConnectionStore.getState().getActiveEndpoint()
);
useConnectionStore.subscribe((state) => {
  const active = state.getActiveEndpoint();
  const nextKey = endpointIdentityKey(active);
  if (nextKey === lastActiveEndpointKey) return;
  lastActiveEndpointKey = nextKey;
  useBookshelfStore.setState({
    books: [],
    loading: true,
    hasLoaded: false,
    error: null,
    loadedEndpoint: null,
  });
});