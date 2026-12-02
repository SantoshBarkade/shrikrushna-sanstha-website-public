import React, { createContext, useContext, useCallback, useRef, useEffect } from 'react';
import { AdminTab } from './types';

type DirtyChecker = () => boolean;

interface WorkspaceDirtyContextValue {
  registerDirtyChecker: (tab: AdminTab, key: string, checker: DirtyChecker) => () => void;
  isWorkspaceDirty: (tab: AdminTab) => boolean;
}

const WorkspaceDirtyContext = createContext<WorkspaceDirtyContextValue | null>(null);

export const WorkspaceDirtyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const registryRef = useRef<Map<AdminTab, Map<string, DirtyChecker>>>(new Map());

  const registerDirtyChecker = useCallback(
    (tab: AdminTab, key: string, checker: DirtyChecker) => {
      let tabMap = registryRef.current.get(tab);
      if (!tabMap) {
        tabMap = new Map();
        registryRef.current.set(tab, tabMap);
      }
      tabMap.set(key, checker);

      return () => {
        const currentTabMap = registryRef.current.get(tab);
        if (!currentTabMap) return;
        currentTabMap.delete(key);
        if (currentTabMap.size === 0) {
          registryRef.current.delete(tab);
        }
      };
    },
    []
  );

  const isWorkspaceDirty = useCallback((tab: AdminTab): boolean => {
    const tabMap = registryRef.current.get(tab);
    if (!tabMap || tabMap.size === 0) return false;
    for (const check of tabMap.values()) {
      try {
        if (check()) return true;
      } catch {
        // Ignore transient unmounted checker errors cleanly
      }
    }
    return false;
  }, []);

  return (
    <WorkspaceDirtyContext.Provider value={{ registerDirtyChecker, isWorkspaceDirty }}>
      {children}
    </WorkspaceDirtyContext.Provider>
  );
};

export function useWorkspaceDirty(): WorkspaceDirtyContextValue | null {
  return useContext(WorkspaceDirtyContext);
}

/**
 * Registers a live dirty-state predicate for an admin workspace tab.
 * Safe no-op when a component is rendered outside AdminShell (e.g., isolated unit tests).
 */
export function useRegisterWorkspaceDirty(tab: AdminTab, key: string, checker: DirtyChecker): void {
  const ctx = useWorkspaceDirty();
  const checkerRef = useRef<DirtyChecker>(checker);
  checkerRef.current = checker;

  useEffect(() => {
    if (!ctx) return;
    return ctx.registerDirtyChecker(tab, key, () => checkerRef.current());
  }, [ctx, tab, key]);
}
