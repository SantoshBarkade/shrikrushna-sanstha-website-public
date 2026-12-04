export interface LatestContentHandlers<T> {
  onStart?: () => void;
  onSuccess: (result: T) => void;
  onError?: (error: unknown) => void;
  onFinishLatest?: () => void;
}

/**
 * Ensures only the latest in-flight content refresh can commit state, errors, or loading flags.
 * Prevents a slow public refresh from overwriting a newer adminPreview refresh (or vice versa on logout).
 */
export class LatestContentRequestGuard {
  private latestSeq = 0;

  isLatest(seq: number): boolean {
    return this.latestSeq === seq;
  }

  async runLatest<T>(
    fetcher: () => Promise<T>,
    handlers: LatestContentHandlers<T>
  ): Promise<boolean> {
    const seq = ++this.latestSeq;
    handlers.onStart?.();
    try {
      const result = await fetcher();
      if (!this.isLatest(seq)) {
        return false;
      }
      handlers.onSuccess(result);
      return true;
    } catch (err: unknown) {
      if (!this.isLatest(seq)) {
        return false;
      }
      handlers.onError?.(err);
      return false;
    } finally {
      if (this.isLatest(seq)) {
        handlers.onFinishLatest?.();
      }
    }
  }
}
