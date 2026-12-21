import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { create } from 'zustand';

type ToastTone = 'neutral' | 'error' | 'success';

interface ToastState {
  message: string | null;
  tone: ToastTone;
  id: number;
  show: (message: string, tone?: ToastTone) => void;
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
  show: (message: string, tone: ToastTone = 'neutral') =>
    useToastStore.getState().show(message, tone),
  error: (message: string) => useToastStore.getState().show(message, 'error'),
  success: (message: string) => useToastStore.getState().show(message, 'success'),
};

function ToneIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'error') return <AlertCircle size={16} aria-hidden="true" />;
  if (tone === 'success') return <CheckCircle2 size={16} aria-hidden="true" />;
  return <Info size={16} aria-hidden="true" />;
}

export function ToastViewport() {
  const { message, tone } = useToastStore();

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={[
        'toast-viewport',
        message ? 'is-visible' : '',
      ].join(' ')}
    >
      {message && (
        <div className={`toast-pill toast-pill--${tone}`}>
          <ToneIcon tone={tone} />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
