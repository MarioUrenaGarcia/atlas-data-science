/** A scheduled event: the earliest time is processed first, ties by scheduling order. */
export interface ScheduledEvent<T> {
  time: number;
  seq: number;
  data: T;
}

/**
 * Future event list of a discrete-event simulation, kept as a binary heap so
 * that scheduling and extracting the next event cost O(log n).
 */
export class EventList<T> {
  private heap: ScheduledEvent<T>[] = [];
  private counter = 0;

  get size(): number {
    return this.heap.length;
  }

  schedule(time: number, data: T): void {
    const item = { time, seq: this.counter, data };
    this.counter += 1;
    this.heap.push(item);
    let i = this.heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.before(i, parent)) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  peek(): ScheduledEvent<T> | undefined {
    return this.heap[0];
  }

  pop(): ScheduledEvent<T> | undefined {
    const top = this.heap[0];
    const last = this.heap.pop();
    if (top === undefined || last === undefined) return undefined;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let best = i;
        if (left < this.heap.length && this.before(left, best)) best = left;
        if (right < this.heap.length && this.before(right, best)) best = right;
        if (best === i) break;
        this.swap(i, best);
        i = best;
      }
    }
    return top;
  }

  /** Every pending event in processing order, for display. */
  sorted(): ScheduledEvent<T>[] {
    return [...this.heap].sort((a, b) => a.time - b.time || a.seq - b.seq);
  }

  private before(i: number, j: number): boolean {
    const a = this.heap[i] as ScheduledEvent<T>;
    const b = this.heap[j] as ScheduledEvent<T>;
    return a.time < b.time || (a.time === b.time && a.seq < b.seq);
  }

  private swap(i: number, j: number): void {
    const tmp = this.heap[i] as ScheduledEvent<T>;
    this.heap[i] = this.heap[j] as ScheduledEvent<T>;
    this.heap[j] = tmp;
  }
}
