import { create } from 'zustand';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

interface ConfirmDialogState {
  pending: ConfirmOptions | null;
  resolver: ((accepted: boolean) => void) | null;
  requestConfirm: (options: ConfirmOptions) => Promise<boolean>;
  resolve: (accepted: boolean) => void;
}

export const useConfirmStore = create<ConfirmDialogState>((set, get) => ({
  pending: null,
  resolver: null,

  requestConfirm: (options) => {
    const prev = get().resolver;
    if (prev) prev(false);
    return new Promise<boolean>((resolve) => {
      set({ pending: options, resolver: resolve });
    });
  },

  resolve: (accepted) => {
    const resolver = get().resolver;
    set({ pending: null, resolver: null });
    if (resolver) resolver(accepted);
  },
}));

export const confirmAction = (options: ConfirmOptions): Promise<boolean> =>
  useConfirmStore.getState().requestConfirm(options);
