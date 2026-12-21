import { create } from 'zustand';

interface ToastState {
  message: string | null;
  tone: 'neutral' | 'error' | 'success';
  id: number;
  show: (message: string, tone?: 'neutral' | 'error' | 'success') => void;
  dismiss: () => void;
}

let dismissTimer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  tone: 'neutral',
  id: 0,
  show: (message, tone = 'neutral') => {
    if (dismissTimer) clearTimeout(dismissTimer);
    const id = Date.now();
    set({ message, tone, id });
    dismissTimer = setTimeout(() => {
      set((state) => (state.id === id ? { message: null } : state));
    }, 2600);
  },
  dismiss: () => {
    if (dismissTimer) clearTimeout(dismissTimer);
    set({ message: null });
  },
}));

export const toast = {
  show: (message: string, tone: 'neutral' | 'error' | 'success' = 'neutral') =>
    useToastStore.getState().show(message, tone),
  error: (message: string) => useToastStore.getState().show(message, 'error'),
  success: (message: string) => useToastStore.getState().show(message, 'success'),
};

export function ToastViewport() {
  const { message, tone } = useToastStore();

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'pointer-events-none fixed left-1/2 z-[var(--ui-z-index-tooltip)] -translate-x-1/2',
        'bottom-[calc(26px+var(--ui-safe-area-bottom))]',
        'transition-all duration-[var(--ui-motion-duration-normal)] ease-[var(--ui-motion-easing-standard)]',
        message ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
      ].join(' ')}
    >
      {message && (
        <div
          style={{
            boxShadow: 'var(--ui-shadow-float)',
          }}
          className={[
            'flex items-center gap-2 rounded-[var(--ui-radius-pill)] border px-4 py-2 text-[13px] font-medium',
            tone === 'error'
              ? 'border-[var(--ui-status-danger-border)] bg-[var(--ui-status-danger-bg)] text-[var(--ui-status-danger-fg)]'
              : tone === 'success'
                ? 'border-[var(--ui-status-success-border)] bg-[var(--ui-status-success-bg)] text-[var(--ui-status-success-fg)]'
                : 'border-[var(--ui-glass-border)] bg-[var(--ui-glass-fallback-surface)] text-[var(--ui-text-primary)]',
          ].join(' ')}
        >
          {message}
        </div>
      )}
    </div>
  );
}
