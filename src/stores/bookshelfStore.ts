import { create } from 'zustand';
import { deleteBook, getBookshelf, saveBook } from '@/api/client';
import type { Book, SearchBook } from '@/api/types';
import { useConnectionStore } from './connectionStore';

interface BookshelfStore {
  endpointId: string | null;
  books: Book[];
  loading: boolean;
  hasLoaded: boolean;
  error: string | null;
  filterQuery: string;
  setFilterQuery: (query: string) => void;
  refresh: () => Promise<void>;
  addBook: (book: Book | SearchBook) => Promise<void>;
  removeBook: (book: Book, sourceEndpointId?: string | null) => Promise<void>;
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

export const useBookshelfStore = create<BookshelfStore>((set, get) => ({
  endpointId: useConnectionStore.getState().activeEndpointId,
  books: [],
  loading: false,
  hasLoaded: false,
  error: null,
  filterQuery: '',

  setFilterQuery: (filterQuery) => set({ filterQuery }),

  refresh: async () => {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    const endpoint = useConnectionStore.getState().getActiveEndpoint();
    const switched = get().endpointId !== endpoint.id;
    set(
      switched
        ? {
            endpointId: endpoint.id,
            books: [],
            loading: true,
            hasLoaded: false,
            error: null,
          }
        : { loading: true, error: null }
    );

    try {
      const books = await getBookshelf(endpoint, controller.signal);
      if (
        controller.signal.aborted ||
        useConnectionStore.getState().activeEndpointId !== endpoint.id
      ) {
        return;
      }
      set({ endpointId: endpoint.id, books, loading: false, hasLoaded: true, error: null });
      useConnectionStore.getState().setStatus('connected');
    } catch (err) {
      if (
        controller.signal.aborted ||
        useConnectionStore.getState().activeEndpointId !== endpoint.id
      ) {
        return;
      }
      const msg = err instanceof Error ? err.message : '加载书架失败';
      set({ endpointId: endpoint.id, loading: false, hasLoaded: true, error: msg });
      useConnectionStore.getState().setStatus('error');
    }
  },

  addBook: async (book) => {
    const endpoint = useConnectionStore.getState().getActiveEndpoint();
    await saveBook(endpoint, book);
    if (useConnectionStore.getState().activeEndpointId === endpoint.id) {
      await get().refresh();
    }
  },

  removeBook: async (book, sourceEndpointId) => {
    const endpoint = useConnectionStore.getState().getActiveEndpoint();
    const ownerEndpointId = sourceEndpointId !== undefined ? sourceEndpointId : get().endpointId;
    if (
      ownerEndpointId !== endpoint.id ||
      get().endpointId !== endpoint.id ||
      !get().books.some((b) => b.bookUrl === book.bookUrl)
    ) {
      throw new Error('服务已切换，请刷新书架后重试');
    }
    await deleteBook(endpoint, book);
    set((state) =>
      state.endpointId === endpoint.id
        ? { books: state.books.filter((b) => b.bookUrl !== book.bookUrl) }
        : state
    );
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

// Immediately isolate previous endpoint's shelf when active endpoint changes.
useConnectionStore.subscribe((state, prev) => {
  if (state.activeEndpointId !== prev.activeEndpointId) {
    activeController?.abort();
    activeController = null;
    useBookshelfStore.setState({
      endpointId: state.activeEndpointId,
      books: [],
      loading: false,
      hasLoaded: false,
      error: null,
    });
  }
});
