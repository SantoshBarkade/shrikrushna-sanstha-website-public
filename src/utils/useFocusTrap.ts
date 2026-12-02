import { useEffect, useLayoutEffect, useRef, useCallback } from 'react';

export interface UseFocusTrapOptions {
  /** Whether the modal is currently open and active */
  isOpen: boolean;
  /** Callback invoked when the user dismisses the modal via Escape key */
  onClose?: () => void;
  /** Optional specific element to receive initial focus upon opening */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** Selector for fallback element to focus if the triggering element was removed from DOM */
  fallbackFocusSelector?: string;
  /** Whether to lock document.body scroll while modal is open (defaults to true) */
  lockScroll?: boolean;
  /** Whether to handle the Escape key and trigger onClose (defaults to true) */
  closeOnEscape?: boolean;
  /** Whether to return focus to the trigger element on close (defaults to true) */
  returnFocus?: boolean;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Standard W3C/WAI-ARIA selector matching all natively interactive or tabindex-focusable elements
 */
export const FOCUSABLE_SELECTORS = [
  'a[href]',
  'area[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'button:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Extracts visible and interactive focusable elements from a container.
 * Filters out hidden, disabled, or aria-hidden elements.
 */
export function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS));

  return nodes.filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    // Visibility checks if in browser environment
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return false;
        }
      } catch {
        // Fallback for mock environments
      }
    }
    return true;
  });
}

/**
 * Pure helper to handle Tab and Shift+Tab keydown events for focus trapping.
 * Returns true if the keydown was intercepted and handled (prevented default).
 */
export function handleTrapKeyDown(
  event: KeyboardEvent,
  container: HTMLElement,
  focusables: HTMLElement[] = getFocusableElements(container)
): boolean {
  if (event.key !== 'Tab') return false;

  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return true;
  }

  const firstElement = focusables[0];
  const lastElement = focusables[focusables.length - 1];
  const currentActive = (event.target as HTMLElement) || document.activeElement;

  if (event.shiftKey) {
    // Shift + Tab (backward)
    if (currentActive === firstElement || !container.contains(currentActive)) {
      event.preventDefault();
      lastElement.focus();
      return true;
    }
  } else {
    // Tab (forward)
    if (currentActive === lastElement || !container.contains(currentActive)) {
      event.preventDefault();
      firstElement.focus();
      return true;
    }
  }

  return false;
}

/**
 * Custom React hook for robust, WCAG 2.2 compliant modal focus management.
 * - Stores the activating/trigger element when opening.
 * - Moves keyboard focus inside the dialog upon mount.
 * - Traps Tab and Shift+Tab navigation strictly inside the container.
 * - Handles dynamically added/removed focusable elements.
 * - Restores focus to the triggering element (or fallback) upon closing.
 * - Safely handles cases where triggering elements are unmounted.
 * - Locks document.body scroll to prevent background scrolling without layout shift.
 * - Intercepts Escape key to trigger onClose.
 */
export function useFocusTrap<T extends HTMLElement = HTMLDivElement>({
  isOpen,
  onClose,
  initialFocusRef,
  fallbackFocusSelector = '#main-content',
  lockScroll = true,
  closeOnEscape = true,
  returnFocus = true,
}: UseFocusTrapOptions): React.RefObject<T | null> {
  const containerRef = useRef<T | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);
  const onCloseRef = useRef<(() => void) | undefined>(onClose);

  // Keep latest onClose callback ref to avoid stale closures in event listeners
  onCloseRef.current = onClose;

  // 1. Synchronously capture activating element on transition from closed to open
  useIsomorphicLayoutEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
        if (document.activeElement !== document.body) {
          triggerRef.current = document.activeElement;
        }
      }
    }
  }, [isOpen]);

  // 2. Initial focus placement when modal opens
  useEffect(() => {
    if (!isOpen) return;

    let timerId: ReturnType<typeof setTimeout> | undefined;

    const setInitialFocus = () => {
      const container = containerRef.current;
      if (!container) return;

      if (initialFocusRef?.current && container.contains(initialFocusRef.current)) {
        initialFocusRef.current.focus();
        return;
      }

      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        if (!container.hasAttribute('tabindex')) {
          container.setAttribute('tabindex', '-1');
        }
        container.focus();
      }
    };

    // Defer slightly to ensure child DOM elements are completely mounted and laid out
    if (typeof window !== 'undefined') {
      if ('requestAnimationFrame' in window) {
        const rafId = window.requestAnimationFrame(() => {
          timerId = setTimeout(setInitialFocus, 16);
        });
        return () => {
          window.cancelAnimationFrame(rafId);
          if (timerId) clearTimeout(timerId);
        };
      } else {
        timerId = setTimeout(setInitialFocus, 16);
        return () => {
          if (timerId) clearTimeout(timerId);
        };
      }
    }
  }, [isOpen, initialFocusRef]);

  // 3. Body scroll locking with scrollbar width compensation to eliminate layout shift
  useEffect(() => {
    if (!isOpen || !lockScroll || typeof document === 'undefined') return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;

    if (typeof window !== 'undefined') {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isOpen, lockScroll]);

  // 4. Focus restoration helper on transition from open to closed
  const restoreFocus = useCallback(() => {
    if (!returnFocus || typeof document === 'undefined') return;

    const trigger = triggerRef.current;
    if (trigger && typeof trigger.focus === 'function' && document.body.contains(trigger)) {
      // Trigger element is still present in DOM
      trigger.focus();
    } else if (fallbackFocusSelector) {
      // Trigger element was removed; try fallback selector
      const fallback = document.querySelector<HTMLElement>(fallbackFocusSelector);
      if (fallback && typeof fallback.focus === 'function') {
        fallback.focus();
      }
    }
    triggerRef.current = null;
  }, [returnFocus, fallbackFocusSelector]);

  // 5. Restore focus when isOpen toggles to false while component stays mounted
  useEffect(() => {
    if (!isOpen && prevIsOpenRef.current) {
      restoreFocus();
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, restoreFocus]);

  // 6. Restore focus on component unmount if unmounted while modal was open
  useEffect(() => {
    return () => {
      if (prevIsOpenRef.current) {
        restoreFocus();
      }
    };
  }, [restoreFocus]);

  // 7. Keydown trapping and focus leakage interceptor
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const container = containerRef.current;
      if (!container) return;

      if (e.key === 'Escape' && closeOnEscape) {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab') {
        // Query live DOM focusables dynamically on every Tab keydown
        handleTrapKeyDown(e, container);
      }
    };

    // Focusin guard: prevents focus from escaping to background DOM
    const handleFocusIn = (e: FocusEvent) => {
      const container = containerRef.current;
      if (!container) return;

      if (e.target && !container.contains(e.target as Node)) {
        e.preventDefault();
        const focusables = getFocusableElements(container);
        if (focusables.length > 0) {
          focusables[0].focus();
        } else {
          container.focus();
        }
      }
    };

    // Use capture phase so keyboard events are trapped before propagating outside
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('focusin', handleFocusIn, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('focusin', handleFocusIn, true);
    };
  }, [isOpen, closeOnEscape]);

  return containerRef;
}
