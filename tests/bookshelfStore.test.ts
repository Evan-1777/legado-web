import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Book, EndpointConfig } from '@/api/types';

vi.mock('@/api/client', () => ({
  getBookshelf: vi.fn(),
  deleteBook: vi.fn(),
  saveBook: vi.fn(),
  testConnection: vi.fn(),
}));

import { deleteBook, getBookshelf } from '@/api/client';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';

const EP_A: EndpointConfig = {
  id: 'endpoint-a',
  name: '书架 A',
  mode: 'proxy',
  baseUrl: '/api/a',
};
const EP_B: EndpointConfig = {
  id: 'endpoint-b',
  name: '书架 B',
  mode: 'proxy',
  baseUrl: '/api/b',
};

function makeBook(bookUrl: string, name: string): Book {
  return { bookUrl, name, author: '作者' };
}

const BOOK_A = makeBook('book://a-1', 'A 书');
const BOOK_B = makeBook('book://b-1', 'B 书');

beforeEach(() => {
  vi.clearAllMocks();
  useConnectionStore.setState({
    endpoints: [EP_A, EP_B],
    activeEndpointId: EP_A.id,
    status: 'idle',
    lastResult: null,
  });
  useBookshelfStore.setState({
    books: [],
    loading: false,
    hasLoaded: false,
    error: null,
    loadedEndpoint: null,
    filterQuery: '',
  });
});

describe('bookshelf endpoint isolation', () => {
  it('loads books and binds the shelf to the active endpoint', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_A]);
    await useBookshelfStore.getState().refresh();

    const state = useBookshelfStore.getState();
    expect(getBookshelf).toHaveBeenCalledWith(EP_A, expect.any(AbortSignal));
    expect(state.books).toEqual([BOOK_A]);
    expect(state.loadedEndpoint).toEqual(EP_A);
    expect(state.error).toBeNull();
  });

  it('isolates old books immediately on switch and keeps them hidden when the new endpoint fails', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_A]);
    await useBookshelfStore.getState().refresh();

    vi.mocked(getBookshelf).mockRejectedValueOnce(new Error('B 服务不可达'));
    useConnectionStore.getState().selectEndpoint(EP_B.id);

    const pending = useBookshelfStore.getState();
    expect(pending.books).toEqual([]);
    expect(pending.loadedEndpoint).toBeNull();
    expect(pending.loading).toBe(true);

    await pending.refresh();
    const failed = useBookshelfStore.getState();
    expect(failed.books).toEqual([]);
    expect(failed.error).toBe('B 服务不可达');
    expect(failed.hasLoaded).toBe(true);
    expect(failed.loading).toBe(false);
    expect(failed.loadedEndpoint).toBeNull();
    expect(vi.mocked(getBookshelf).mock.calls[1][0]).toEqual(EP_B);
  });

  it('replaces the shelf with new endpoint books after a successful switch', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_A]);
    await useBookshelfStore.getState().refresh();

    useConnectionStore.getState().selectEndpoint(EP_B.id);
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_B]);
    await useBookshelfStore.getState().refresh();

    const state = useBookshelfStore.getState();
    expect(state.books).toEqual([BOOK_B]);
    expect(state.loadedEndpoint).toEqual(EP_B);
    expect(state.error).toBeNull();
  });

  it('does not send a stale delete request to the new endpoint after a failed switch', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_A]);
    await useBookshelfStore.getState().refresh();

    useConnectionStore.getState().selectEndpoint(EP_B.id);
    vi.mocked(getBookshelf).mockRejectedValueOnce(new Error('B 服务不可达'));
    await useBookshelfStore.getState().refresh();

    await expect(
      useBookshelfStore.getState().removeBook(BOOK_A)
    ).rejects.toThrow('服务已切换');
    expect(deleteBook).not.toHaveBeenCalled();
  });

  it('binds delete to the endpoint that loaded the shelf', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_A]);
    await useBookshelfStore.getState().refresh();
    vi.mocked(deleteBook).mockResolvedValueOnce(undefined);

    await useBookshelfStore.getState().removeBook(BOOK_A);

    expect(deleteBook).toHaveBeenCalledWith(EP_A, BOOK_A);
    expect(useBookshelfStore.getState().books).toEqual([]);
  });

  it('does not remove a new endpoint book when a stale delete resolves after switching', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_A]);
    await useBookshelfStore.getState().refresh();

    let finishDelete!: () => void;
    vi.mocked(deleteBook).mockImplementationOnce(
      () => new Promise<void>((resolve) => { finishDelete = resolve; })
    );
    const removing = useBookshelfStore.getState().removeBook(BOOK_A);

    useConnectionStore.getState().selectEndpoint(EP_B.id);
    vi.mocked(getBookshelf).mockResolvedValueOnce([BOOK_B]);
    await useBookshelfStore.getState().refresh();

    finishDelete();
    await removing;

    expect(useBookshelfStore.getState().books).toEqual([BOOK_B]);
    expect(useBookshelfStore.getState().loadedEndpoint).toEqual(EP_B);
  });
});
