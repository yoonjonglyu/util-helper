import FlushQueue from './flushQueue';

describe('FlushQueue', () => {
  let queue: FlushQueue;

  beforeEach(() => {
    queue = new FlushQueue();
  });

  it('adds and flushes jobs in parallel by default', async () => {
    const results: string[] = [];
    queue.add('a', async () => { results.push('a'); });
    queue.add('b', async () => { results.push('b'); });

    await queue.flush();

    expect(results).toContain('a');
    expect(results).toContain('b');
    expect(queue.size()).toBe(0);
  });

  it('overwrites jobs with the same id', async () => {
    const results: string[] = [];
    queue.add('a', async () => { results.push('first'); });
    queue.add('a', async () => { results.push('second'); });

    await queue.flush();

    expect(results).toEqual(['second']);
  });

  it('can cancel jobs', async () => {
    const results: string[] = [];
    queue.add('a', async () => { results.push('a'); });
    queue.cancel('a');

    await queue.flush();

    expect(results).toEqual([]);
  });

  it('has() and size() work as expected', () => {
    queue.add('a', async () => {});
    queue.add('b', async () => {});
    expect(queue.has('a')).toBe(true);
    expect(queue.has('b')).toBe(true);
    expect(queue.has('c')).toBe(false);
    expect(queue.size()).toBe(2);
    queue.cancel('a');
    expect(queue.has('a')).toBe(false);
    expect(queue.size()).toBe(1);
  });

  it('flushes jobs sequentially when parallel is false', async () => {
    const order: string[] = [];
    queue.add('a', async () => { order.push('a'); });
    queue.add('b', async () => { order.push('b'); });

    await queue.flush(false);

    expect(order).toEqual(['a', 'b']);
  });

  it('calls onStart and onFinish callbacks', async () => {
    const started: string[] = [];
    const finished: string[] = [];
    queue = new FlushQueue({
      onStart: (id) => started.push(id),
      onFinish: (id, err) => finished.push(err ? `${id}-err` : id),
    });

    queue.add('a', async () => {});
    queue.add('b', async () => { throw new Error('fail'); });

    await queue.flush();

    expect(started).toEqual(expect.arrayContaining(['a', 'b']));
    expect(finished).toEqual(expect.arrayContaining(['a', 'b-err']));
  });

  it('debounces flush when debounceMs is set', async () => {
    jest.useFakeTimers();
    const queue = new FlushQueue({ debounceMs: 100 });
    const spy = jest.spyOn(queue, 'flush');

    queue.add('a', async () => {});
    queue.add('b', async () => {});

    expect(spy).not.toHaveBeenCalled();

    jest.advanceTimersByTime(100);

    expect(spy).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it('does not flush if already flushing', async () => {
    let resolveJob: () => void;
    queue.add('a', () => new Promise<void>(resolve => { resolveJob = resolve; }));

    // Start flushing but do not resolve the job yet
    const flushPromise = queue.flush();

    // Try to flush again while still flushing
    await queue.flush();

    // Now resolve the job
    resolveJob!();
    await flushPromise;

    // No errors should occur, and queue should be empty
    expect(queue.size()).toBe(0);
  });

  // Regression reported by @ma3203947426 in issue #13.
  describe('debounce during an active flush (#13)', () => {
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => { jest.useRealTimers(); });

    function deferred() {
      let resolve!: () => void;
      const promise = new Promise<void>(done => { resolve = done; });
      return { promise, resolve };
    }

    it('runs a debounced job whose timer expired during an active flush', async () => {
      queue = new FlushQueue({ debounceMs: 100 });
      const firstJob = deferred();
      const save = jest.fn(async () => {});
      queue.add('draft', () => firstJob.promise);
      const first = queue.flush();

      queue.add('draft', save);
      jest.advanceTimersByTime(100);
      expect(save).not.toHaveBeenCalled();

      firstJob.resolve();
      await first;
      expect(save).toHaveBeenCalledTimes(1);
      expect(queue.size()).toBe(0);
    });

    it('preserves the newest debounce when v3 supersedes an expired v2', async () => {
      queue = new FlushQueue({ debounceMs: 100 });
      const firstJob = deferred();
      const v2 = jest.fn(async () => {});
      const v3 = jest.fn(async () => {});
      queue.add('draft', () => firstJob.promise);
      const first = queue.flush();

      queue.add('draft', v2);
      jest.advanceTimersByTime(100);
      queue.add('draft', v3);
      jest.advanceTimersByTime(50);
      firstJob.resolve();
      await first;
      expect(v2).not.toHaveBeenCalled();
      expect(v3).not.toHaveBeenCalled();
      expect(queue.size()).toBe(1);

      jest.advanceTimersByTime(50);
      await Promise.resolve();
      expect(v3).toHaveBeenCalledTimes(1);
      expect(queue.size()).toBe(0);
    });

    it('clears the pending timer on explicit flush and on cancelling the last queued item', async () => {
      queue = new FlushQueue({ debounceMs: 100 });
      const save = jest.fn(async () => {});
      queue.add('cancelled', save);
      expect(jest.getTimerCount()).toBe(1);
      queue.cancel('cancelled');
      expect(jest.getTimerCount()).toBe(0);

      queue.add('manual', save);
      await queue.flush();
      expect(jest.getTimerCount()).toBe(0);
      jest.advanceTimersByTime(500);
      expect(save).toHaveBeenCalledTimes(1);
    });

    it('clears an expired follow-up on cancelling the last item, not other pending items', async () => {
      queue = new FlushQueue({ debounceMs: 100 });
      const firstJob = deferred();
      const cancelled = jest.fn(async () => {});
      const retained = jest.fn(async () => {});
      queue.add('active', () => firstJob.promise);
      const first = queue.flush();

      queue.add('cancelled-before-expiry', cancelled);
      queue.add('retained', retained);
      queue.cancel('cancelled-before-expiry');
      expect(jest.getTimerCount()).toBe(1);
      jest.advanceTimersByTime(100);
      queue.add('cancelled-after-expiry', cancelled);
      jest.advanceTimersByTime(100);
      queue.cancel('cancelled-after-expiry');

      firstJob.resolve();
      await first;
      expect(cancelled).not.toHaveBeenCalled();
      expect(retained).toHaveBeenCalledTimes(1);
      expect(queue.size()).toBe(0);

      // The previous flush Promise does not await its background follow-up.
      // Use a fresh queue for this independent cancellation path.
      queue = new FlushQueue({ debounceMs: 100 });
      const active2 = deferred();
      queue.add('active2', () => active2.promise);
      const second = queue.flush();
      queue.add('last', cancelled);
      jest.advanceTimersByTime(100);
      queue.cancel('last');
      const spy = jest.spyOn(queue, 'flush');
      active2.resolve();
      await second;
      expect(spy).not.toHaveBeenCalled();
      expect(cancelled).not.toHaveBeenCalled();
      expect(queue.size()).toBe(0);
      spy.mockRestore();
    });

    it('does not run concurrently when a completion callback throws in parallel mode', async () => {
      const finishError = new Error('finish failed');
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      const finish = jest.fn((id: string) => { if (id === 'fast') throw finishError; });
      try {
        queue = new FlushQueue({ debounceMs: 100, onFinish: finish });
        const slow = deferred();
        const next = jest.fn(async () => {});
        queue.add('fast', async () => {});
        queue.add('slow', () => slow.promise);
        const first = queue.flush();
        // Observe any rejection immediately so an unfixed regression cannot leak it.
        const settled = first.then(() => true, () => false);
        queue.add('next', next);
        jest.advanceTimersByTime(100);
        await Promise.resolve();
        await Promise.resolve();
        expect(next).not.toHaveBeenCalled();

        slow.resolve();
        expect(await settled).toBe(true);
        expect(finish.mock.calls.filter(([id]) => id === 'fast')).toHaveLength(1);
        expect(next).toHaveBeenCalledTimes(1);
        expect(queue.size()).toBe(0);
        expect(consoleError).toHaveBeenCalled();
      } finally {
        consoleError.mockRestore();
      }
    });

    it('continues sequential execution after onStart, job, and onFinish exceptions', async () => {
      const callbackError = new Error('start failed');
      const jobError = new Error('job failed');
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      const finish = jest.fn((id: string, _error?: unknown) => {
        if (id === 'brokenFinish') throw new Error('finish failed');
      });
      try {
        queue = new FlushQueue({
          onStart: id => { if (id === 'brokenStart') throw callbackError; },
          onFinish: finish,
        });
        const skipped = jest.fn(async () => {});
        const good = jest.fn(async () => {});
        queue.add('brokenStart', skipped);
        queue.add('brokenJob', async () => { throw jobError; });
        queue.add('brokenFinish', async () => {});
        queue.add('good', good);
        await expect(queue.flush(false)).resolves.toBeUndefined();
        expect(skipped).not.toHaveBeenCalled();
        expect(good).toHaveBeenCalledTimes(1);
        expect(finish).toHaveBeenCalledWith('brokenStart', callbackError);
        expect(finish).toHaveBeenCalledWith('brokenJob', jobError);
        expect(finish.mock.calls.filter(([id]) => id === 'brokenFinish')).toHaveLength(1);
        queue.add('later', good);
        await queue.flush(false);
        expect(good).toHaveBeenCalledTimes(2);
        expect(queue.size()).toBe(0);
      } finally {
        consoleError.mockRestore();
      }
    });

    it('contains asynchronous hook failures without overlapping another batch', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      const hook = deferred();
      const finish = jest.fn(async (id: string) => {
        if (id === 'first') {
          await hook.promise;
          throw new Error('async finish failed');
        }
      });
      try {
        queue = new FlushQueue({ debounceMs: 100, onFinish: finish });
        const next = jest.fn(async () => {});
        queue.add('first', async () => {});
        const first = queue.flush();
        await Promise.resolve();
        queue.add('next', next);
        jest.advanceTimersByTime(100);
        expect(next).not.toHaveBeenCalled();
        hook.resolve();
        await first;
        expect(next).toHaveBeenCalledTimes(1);
        expect(finish.mock.calls.filter(([id]) => id === 'first')).toHaveLength(1);
        expect(consoleError).toHaveBeenCalled();
      } finally {
        consoleError.mockRestore();
      }
    });

    it('handles a rejected job during timer-driven flushing without retrying it', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      const failed = jest.fn(async () => { throw new Error('failed save'); });
      const finished = deferred();
      try {
        queue = new FlushQueue({
          debounceMs: 100,
          onFinish: id => { if (id === 'failed') finished.resolve(); },
        });
        queue.add('failed', failed);
        jest.advanceTimersByTime(100);
        await finished.promise;
        const next = jest.fn(async () => {});
        queue.add('next', next);
        jest.advanceTimersByTime(100);
        await Promise.resolve();
        await Promise.resolve();
        expect(failed).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledTimes(1);
        expect(queue.size()).toBe(0);
      } finally {
        consoleError.mockRestore();
      }
    });
  });
});
