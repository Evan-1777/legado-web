import { DropdownMenu, SegmentedControl, TextField } from '@radix-ui/themes';
import { ArrowDownUp, BookPlus, LayoutGrid, List, Plus, RefreshCw, Search, Settings, Upload } from 'lucide-react';
import { IconButton } from '@/components/ui/IconButton';
import { useConnectionStore } from '@/stores/connectionStore';
import {
  useSettingsStore,
  type BookshelfSort,
  type BookshelfView,
} from '@/stores/settingsStore';

export interface BookshelfHeaderProps {
  totalCount: number;
  filterQuery: string;
  onFilterChange: (q: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenSearch: () => void;
  onOpenUpload: () => void;
  onOpenSettings: () => void;
}

const SORT_OPTIONS: { value: BookshelfSort; label: string }[] = [
  { value: 'recent', label: '最近阅读' },
  { value: 'name', label: '书名' },
  { value: 'latest', label: '最新章节' },
];

export function BookshelfHeader({
  filterQuery,
  onFilterChange,
  onOpenSearch,
  onOpenUpload,
  onOpenSettings,
}: Omit<BookshelfHeaderProps, 'totalCount' | 'refreshing' | 'onRefresh'>) {
  const connStatus = useConnectionStore(s => s.status);
  return (
    <header className="library-width library-header">
      <div className="library-row">
        <h1>书架</h1>
        <TextField.Root variant="soft" radius="full" type="search" value={filterQuery}
          placeholder="搜索书架" aria-label="筛选书名或作者" onChange={e => onFilterChange(e.target.value)}>
          <TextField.Slot><Search /></TextField.Slot>
        </TextField.Root>
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger>
            <IconButton ariaLabel="添加书籍" tooltip="添加书籍"><Plus /></IconButton>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end">
            <DropdownMenu.Item
              onSelect={() =>
                window.setTimeout(() => {
                  document
                    .querySelector<HTMLElement>("button[aria-label='添加书籍']")
                    ?.focus();
                  onOpenSearch();
                }, 50)
              }
            >
              <BookPlus size={16} />在线搜书
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() =>
                window.setTimeout(() => {
                  document
                    .querySelector<HTMLElement>("button[aria-label='添加书籍']")
                    ?.focus();
                  onOpenUpload();
                }, 50)
              }
            >
              <Upload size={16} />上传本地书籍
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
        <IconButton ariaLabel="设置" tooltip="设置" onClick={onOpenSettings} className={connStatus === 'error' ? 'is-error' : ''}><Settings /></IconButton>
      </div>
    </header>
  );
}

export function CollectionToolbar({
  totalCount, filterQuery, refreshing, onRefresh,
}: Pick<BookshelfHeaderProps, 'totalCount' | 'filterQuery' | 'refreshing' | 'onRefresh'>) {
  const { settings, updateSettings } = useSettingsStore();

  const setView = (bookshelfView: BookshelfView) =>
    updateSettings({ bookshelfView });
  const setSort = (bookshelfSort: BookshelfSort) =>
    updateSettings({ bookshelfSort });

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === settings.bookshelfSort)?.label ?? '最近阅读';

  return (
    <div className="library-row collection-toolbar">
      <h2>{filterQuery.trim() ? '搜索结果' : '全部书籍'}</h2>
      <span className="library-count" aria-live="polite">{totalCount} 本</span>
      <IconButton ariaLabel="刷新书架" tooltip="刷新书架" size="sm" disabled={refreshing} onClick={onRefresh}>
        <RefreshCw className={refreshing ? 'animate-spin' : undefined} />
      </IconButton>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger>
          <button className="library-sort" aria-label="书架排序"><ArrowDownUp /><span>{currentSortLabel}</span></button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end">
          <DropdownMenu.RadioGroup value={settings.bookshelfSort} onValueChange={v => setSort(v as BookshelfSort)}>
            {SORT_OPTIONS.map(opt => <DropdownMenu.RadioItem key={opt.value} value={opt.value}>{opt.label}</DropdownMenu.RadioItem>)}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <SegmentedControl.Root radius="full" value={settings.bookshelfView} aria-label="视图切换"
        onValueChange={v => setView(v as BookshelfView)}>
        <SegmentedControl.Item value="grid" aria-label="网格视图"><LayoutGrid /></SegmentedControl.Item>
        <SegmentedControl.Item value="list" aria-label="列表视图"><List /></SegmentedControl.Item>
      </SegmentedControl.Root>
    </div>
  );
}