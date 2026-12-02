import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { ConfirmDialog } from './ConfirmDialog';

export interface ConfirmOptions {
  message: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  confirmDelete: (itemTitle?: string, lang?: 'mr' | 'en') => Promise<boolean>;
  confirmDiscard: (lang?: 'mr' | 'en') => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialogState, setDialogState] = useState<ConfirmOptions & { isOpen: boolean }>({
    isOpen: false,
    message: '',
  });

  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setDialogState({
        ...options,
        isOpen: true,
      });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    setDialogState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(true);
      resolverRef.current = null;
    }
  }, []);

  const handleCancel = useCallback(() => {
    setDialogState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  }, []);

  const confirmDelete = useCallback(
    (itemTitle?: string, lang: 'mr' | 'en' = 'mr'): Promise<boolean> => {
      const title = lang === 'mr' ? 'हटवायचे आहे का?' : 'Delete?';
      const defaultMsg =
        lang === 'mr'
          ? 'हा आयटम कायमचा हटवला जाईल. तो परत मिळणार नाही.'
          : 'This item will be deleted permanently and cannot be brought back.';
      const message = itemTitle ? `"${itemTitle}"\n${defaultMsg}` : defaultMsg;
      const confirmLabel = lang === 'mr' ? 'हटवा' : 'Delete';
      const cancelLabel = lang === 'mr' ? 'रद्द करा' : 'Cancel';

      return confirm({
        title,
        message,
        confirmLabel,
        cancelLabel,
        danger: true,
      });
    },
    [confirm]
  );

  const confirmDiscard = useCallback(
    (lang: 'mr' | 'en' = 'mr'): Promise<boolean> => {
      const title = lang === 'mr' ? 'बदल रद्द करायचे का?' : 'Discard changes?';
      const message =
        lang === 'mr'
          ? 'जतन न केलेले बदल गमावले जातील. पुढे जायचे का?'
          : 'Unsaved changes will be lost. Continue?';
      const confirmLabel = lang === 'mr' ? 'पुढे जा' : 'Continue';
      const cancelLabel = lang === 'mr' ? 'रद्द करा' : 'Cancel';

      return confirm({
        title,
        message,
        confirmLabel,
        cancelLabel,
        danger: false,
      });
    },
    [confirm]
  );

  return (
    <ConfirmContext.Provider value={{ confirm, confirmDelete, confirmDiscard }}>
      {children}
      <ConfirmDialog
        isOpen={dialogState.isOpen}
        title={dialogState.title}
        message={dialogState.message}
        confirmLabel={dialogState.confirmLabel}
        cancelLabel={dialogState.cancelLabel}
        danger={dialogState.danger}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </ConfirmContext.Provider>
  );
};

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return ctx;
}
