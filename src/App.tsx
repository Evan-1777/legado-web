import { Theme, type ThemeProps } from '@radix-ui/themes';
import themes from './styles/warm/radix-theme.json';
import { useEffect, useState } from 'react';
import { ToastViewport } from '@/components/ui/Toast';
import { BookshelfPage } from '@/features/bookshelf/BookshelfPage';
import { ReaderPage } from '@/features/reader/ReaderPage';
import { OnlineSearchModal } from '@/features/search/OnlineSearchModal';
import {
  SettingsModal,
  type SettingsTabId,
} from '@/features/settings/SettingsModal';
import { useAppRoute } from '@/router';
import { useFontStore } from '@/stores/fontStore';
import { useSettingsStore } from '@/stores/settingsStore';

function useSystemDark(): boolean {
  const [dark, setDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    setDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return dark;
}

export function App() {
  const route = useAppRoute();
  const systemDark = useSystemDark();
  const settings = useSettingsStore(s => s.settings);
  const hydrateForStartup = useFontStore((s) => s.hydrateForStartup);

  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('preferences');

  const resolvedUiDark =
    settings.uiTheme === 'dark' ||
    (settings.uiTheme === 'system' && systemDark);

  const appearance = resolvedUiDark ? 'dark' : 'light';

  // Sync UI theme attributes, first-frame appearance and PWA status bar.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = 'warm';
    root.dataset.appearance = appearance;
    root.classList.toggle('dark', resolvedUiDark);
    root.setAttribute('data-ui-theme', appearance);

    const meta = document.getElementById('meta-theme-color');
    if (!meta) return;

    const probe = document.createElement('div');
    probe.style.display = 'none';
    if (route.view === 'reader') {
      const effective =
        settings.theme === 'auto'
          ? systemDark
            ? 'dark'
            : 'white'
          : settings.theme;
      probe.dataset.readerTheme = effective;
      document.body.appendChild(probe);
      const color = getComputedStyle(probe).getPropertyValue('--r-bg').trim();
      probe.remove();
      if (color) meta.setAttribute('content', color);
    } else {
      const color = getComputedStyle(root)
        .getPropertyValue('--ui-surface-canvas')
        .trim();
      if (color) meta.setAttribute('content', color);
    }
  }, [appearance, resolvedUiDark, route.view, settings.theme, systemDark]);

  // Hydrate persisted custom fonts from IndexedDB on startup
  useEffect(() => {
    void hydrateForStartup();
  }, [hydrateForStartup]);

  const openSettings = (tab: SettingsTabId = 'connection') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  return (
    <Theme {...themes.warm[appearance] as ThemeProps} hasBackground={false}>
      {route.view === 'bookshelf' ? (
        <BookshelfPage
          onOpenSearch={() => setSearchOpen(true)}
          onOpenSettings={() => openSettings('preferences')}
          onOpenConnection={() => openSettings('connection')}
        />
      ) : (
        <ReaderPage
          bookUrl={route.bookUrl}
          systemDark={systemDark}
          onOpenFontLibrary={() => openSettings('fonts')}
        />
      )}

      <OnlineSearchModal open={searchOpen} onOpenChange={setSearchOpen} />

      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        activeTab={settingsTab}
        onTabChange={setSettingsTab}
      />

      <ToastViewport />
    </Theme>
  );
}