import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Book, EndpointConfig } from '@/api/types';

vi.mock('@/api/client', () => ({
  getBookshelf: vi.fn(),
  saveBook: vi.fn(),
  deleteBook: vi.fn(),
}));

import { deleteBook, getBookshelf } from '@/api/client';
import { useBookshelfStore } from '@/stores/bookshelfStore';
import { useConnectionStore } from '@/stores/connectionStore';

const epA: EndpointConfig = {
  id: 'ep-a',
  name: '服务 A',
  mode: 'proxy',
  baseUrl: '/api-a',
};
const epB: EndpointConfig = {
  id: 'ep-b',
  name: '服务 B',
  mode: 'proxy',
  baseUrl: '/api-b',
};

const bookA: Book = {
  bookUrl: 'book-a-1',
  name: '旧服务书籍',
  author: '作者甲',
  origin: 'local',
};
const bookB: Book = {
  bookUrl: 'book-b-1',
  name: '新服务书籍',
  author: '作者乙',
  origin: 'local',
};

describe('useBookshelfStore endpoint isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useConnectionStore.setState({
      endpoints: [epA, epB],
      activeEndpointId: epA.id,
      status: 'idle',
      lastResult: null,
    });
    useBookshelfStore.setState({
      endpointId: epA.id,
      books: [],
      loading: false,
      hasLoaded: false,
      error: null,
      filterQuery: '',
    });
  });

  it('replaces bookshelf cleanly when switching to a reachable endpoint', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([bookA]);
    await useBookshelfStore.getState().refresh();
    expect(useBookshelfStore.getState().books).toEqual([bookA]);
    expect(useBookshelfStore.getState().endpointId).toBe(epA.id);

    useConnectionStore.getState().selectEndpoint(epB.id);
    // Immediately isolated before refresh resolves
    expect(useBookshelfStore.getState().books).toEqual([]);
    expect(useBookshelfStore.getState().endpointId).toBe(epB.id);

    vi.mocked(getBookshelf).mockResolvedValueOnce([bookB]);
    await useBookshelfStore.getState().refresh();
    expect(useBookshelfStore.getState().books).toEqual([bookB]);
    expect(useBookshelfStore.getState().error).toBeNull();
  });

  it('hides old books and refuses to send delete to the new endpoint when switch refresh fails', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([bookA]);
    await useBookshelfStore.getState().refresh();
    expect(useBookshelfStore.getState().books).toEqual([bookA]);

    useConnectionStore.getState().selectEndpoint(epB.id);
    expect(useBookshelfStore.getState().books).toEqual([]);

    vi.mocked(getBookshelf).mockRejectedValueOnce(new Error('无法连接服务 B'));
    await useBookshelfStore.getState().refresh();

    const state = useBookshelfStore.getState();
    expect(state.endpointId).toBe(epB.id);
    expect(state.books).toEqual([]);
    expect(state.error).toBe('无法连接服务 B');
    expect(useConnectionStore.getState().status).toBe('error');

    await expect(
      useBookshelfStore.getState().removeBook(bookA, epA.id)
    ).rejects.toThrow('服务已切换');
    expect(deleteBook).not.toHaveBeenCalled();

    await expect(useBookshelfStore.getState().removeBook(bookA)).rejects.toThrow(
      '服务已切换'
    );
    expect(deleteBook).not.toHaveBeenCalled();
  });

  it('discards stale in-flight response from previous endpoint', async () => {
    let resolveA!: (books: Book[]) => void;
    vi.mocked(getBookshelf).mockImplementationOnce(
      () => new Promise((res) => { resolveA = res; })
    );
    const pendingA = useBookshelfStore.getState().refresh();

    useConnectionStore.getState().selectEndpoint(epB.id);
    vi.mocked(getBookshelf).mockResolvedValueOnce([bookB]);
    await useBookshelfStore.getState().refresh();

    resolveA([bookA]);
    await pendingA;

    expect(useBookshelfStore.getState().endpointId).toBe(epB.id);
    expect(useBookshelfStore.getState().books).toEqual([bookB]);
  });

  it('deletes book on its matching active endpoint', async () => {
    vi.mocked(getBookshelf).mockResolvedValueOnce([bookA]);
    vi.mocked(deleteBook).mockResolvedValueOnce(undefined);
    await useBookshelfStore.getState().refresh();

    await useBookshelfStore.getState().removeBook(bookA, epA.id);
    expect(deleteBook).toHaveBeenCalledTimes(1);
    expect(deleteBook).toHaveBeenCalledWith(epA, bookA);
    expect(useBookshelfStore.getState().books).toEqual([]);
  });
});
