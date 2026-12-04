import type { FileQueueItem } from './MultiFileUploadQueue.tsx';

export interface UploadQueueRunContext {
  runId: number;
  signal: AbortSignal;
  isCurrent: () => boolean;
}

/**
 * Coordinates single-flight execution, cancellation, and item completion deduplication
 * across multi-file upload queues so a cancelled run can never release or clobber a newer run.
 */
export class UploadQueueCoordinator {
  private activeRunId = 0;
  private running = false;
  private abortController: AbortController | null = null;
  private completedIds = new Set<string>();

  beginRun(): UploadQueueRunContext | null {
    if (this.running) {
      return null;
    }
    const runId = ++this.activeRunId;
    const controller = new AbortController();
    this.abortController = controller;
    this.running = true;
    return {
      runId,
      signal: controller.signal,
      isCurrent: () => this.activeRunId === runId && !controller.signal.aborted,
    };
  }

  cancelRun(): void {
    // Advance activeRunId first so an older aborted run's catch/finally immediately sees it is stale.
    this.activeRunId++;
    this.running = false;
    const controller = this.abortController;
    this.abortController = null;
    if (controller) {
      controller.abort();
    }
  }

  finishRun(runId: number): boolean {
    if (this.activeRunId !== runId) {
      return false;
    }
    this.running = false;
    this.abortController = null;
    return true;
  }

  isRunning(): boolean {
    return this.running;
  }

  hasCompleted(id: string): boolean {
    return this.completedIds.has(id);
  }

  markCompleted(id: string): void {
    this.completedIds.add(id);
  }

  clearCompleted(): void {
    this.completedIds.clear();
  }
}

export interface ProcessUploadQueueOptions<TResult extends { url: string }> {
  coordinator: UploadQueueCoordinator;
  items: FileQueueItem[];
  uploadFile: (file: File, onProgress: (pct: number) => void, signal: AbortSignal) => Promise<TResult>;
  formatError: (err: unknown) => string;
  onRunningChange: (isRunning: boolean) => void;
  onQueueUpdate: (updater: (prev: FileQueueItem[]) => FileQueueItem[]) => void;
  onItemSuccess: (item: FileQueueItem, res: TResult) => void;
}

/**
 * Processes waiting queue items sequentially under run-ID protection.
 */
export async function executeUploadQueue<TResult extends { url: string }>(
  opts: ProcessUploadQueueOptions<TResult>
): Promise<boolean> {
  const run = opts.coordinator.beginRun();
  if (!run) {
    return false;
  }

  opts.onRunningChange(true);
  try {
    for (const item of opts.items) {
      if (!run.isCurrent()) break;
      if (item.status !== 'waiting') continue;
      if (opts.coordinator.hasCompleted(item.id)) continue;

      opts.onQueueUpdate((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'uploading', progress: 5 } : it))
      );

      try {
        const res = await opts.uploadFile(
          item.file,
          (pct) => {
            if (!run.isCurrent()) return;
            opts.onQueueUpdate((prev) =>
              prev.map((it) => (it.id === item.id ? { ...it, progress: pct } : it))
            );
          },
          run.signal
        );

        if (run.isCurrent() && res.url && !opts.coordinator.hasCompleted(item.id)) {
          opts.coordinator.markCompleted(item.id);
          opts.onItemSuccess(item, res);
          opts.onQueueUpdate((prev) =>
            prev.map((it) =>
              it.id === item.id ? { ...it, status: 'done', progress: 100, url: res.url } : it
            )
          );
        }
      } catch (err: unknown) {
        if (!run.isCurrent()) break;
        const errMsg = opts.formatError(err);
        opts.onQueueUpdate((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, status: 'failed', error: errMsg } : it))
        );
      }
    }
    return true;
  } finally {
    if (opts.coordinator.finishRun(run.runId)) {
      opts.onRunningChange(false);
    }
  }
}
