// utils/FlushQueue.ts

type AsyncJob = () => Promise<any>;

interface FlushQueueOptions {
  debounceMs?: number;
  onStart?: (id: string) => void;
  onFinish?: (id: string, error?: any) => void;
}

class FlushQueue {
  private queue = new Map<string, AsyncJob>();
  private isFlushing = false;
  private timer?: ReturnType<typeof setTimeout>;
  // True only when the latest debounce elapsed while a batch was running.
  private flushPending = false;

  private debounceMs: number;
  private onStart?: (id: string) => void;
  private onFinish?: (id: string, error?: any) => void;

  constructor(options: FlushQueueOptions = {}) {
    this.debounceMs = options.debounceMs ?? 0;
    this.onStart = options.onStart;
    this.onFinish = options.onFinish;
  }

  private clearDebounce() {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.flushPending = false;
  }

  private reportFailure(message: string, error: unknown) {
    // Diagnostics must never prevent the queue from progressing.
    try { console.error(message, error); } catch { /* ignore logging failures */ }
  }

  private flushInBackground() {
    void this.flush().catch(error => this.reportFailure('FlushQueue failed:', error));
  }

  /** Job 추가 (기존 ID 있으면 덮어씀) */
  add(id: string, job: AsyncJob) {
    this.queue.set(id, job);

    if (this.debounceMs > 0) {
      // A newer edit supersedes an expired follow-up and starts a fresh delay.
      this.clearDebounce();
      const timer = setTimeout(() => {
        if (this.timer !== timer) return;
        this.timer = undefined;
        if (this.queue.size === 0) return;
        if (this.isFlushing) {
          this.flushPending = true;
        } else {
          this.flushInBackground();
        }
      }, this.debounceMs);
      this.timer = timer;
    }
  }

  /** Job 개별 취소 (실행 중인 작업은 중단하지 않음) */
  cancel(id: string) {
    this.queue.delete(id);
    // Other IDs still need their original debounce or expired follow-up.
    if (this.queue.size === 0) this.clearDebounce();
  }

  /** Job 존재 여부 */
  has(id: string): boolean {
    return this.queue.has(id);
  }

  /** Job 개수 */
  size(): number {
    return this.queue.size;
  }

  private async runJob(id: string, job: AsyncJob) {
    let failed = false;
    let error: unknown;
    try {
      const started: unknown = this.onStart?.(id);
      // A void callback can also return a Promise in TypeScript. Keep synchronous
      // callbacks synchronous, but observe asynchronous hooks to contain rejections.
      if (started && typeof (started as PromiseLike<unknown>).then === 'function') await started;
      await job();
    } catch (err) {
      failed = true;
      error = err;
      this.reportFailure(`Job ${id} failed:`, err);
    }

    // The finish callback runs once, even if the callback itself throws.
    try {
      const finished: unknown = failed ? this.onFinish?.(id, error) : this.onFinish?.(id);
      if (finished && typeof (finished as PromiseLike<unknown>).then === 'function') await finished;
    } catch (err) {
      this.reportFailure(`Job ${id} onFinish failed:`, err);
    }
  }

  /** 강제 flush (병렬 or 순차 실행) */
  async flush(parallel: boolean = true) {
    // Maintain the existing manual flush contract: overlapping calls return.
    if (this.isFlushing) return;
    this.isFlushing = true;

    try {
      // The explicit flush consumes the current delay and pending notification.
      this.clearDebounce();
      const jobs = Array.from(this.queue.entries());
      this.queue.clear();

      if (parallel) {
        // runJob contains job and callback errors so all started jobs finish.
        await Promise.all(jobs.map(([id, job]) => this.runJob(id, job)));
      } else {
        for (const [id, job] of jobs) {
          await this.runJob(id, job);
        }
      }
    } finally {
      this.isFlushing = false;
      // Only an expired latest timer can request immediate follow-up; an add()
      // with a newer timer or cancellation of the last entry clears this flag.
      const pending = this.flushPending;
      this.flushPending = false;
      if (pending && this.queue.size > 0) this.flushInBackground();
    }
  }
}

export default FlushQueue;
