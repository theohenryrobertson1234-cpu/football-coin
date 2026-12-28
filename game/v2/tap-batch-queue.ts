/**
 * In-memory tap batching with a stable idempotency key for every in-flight batch.
 * A failed request must retain the exact batch so retrying cannot double-credit.
 */
export type TapBatch = { taps: number; key: string };

export class TapBatchQueue {
  private queued = 0;
  private inFlight: TapBatch | null = null;

  enqueue(): number {
    this.queued += 1;
    return this.pending;
  }

  current(createKey: () => string, maxBatch = 500): TapBatch | null {
    if (!this.inFlight && this.queued > 0) {
      const taps = Math.min(maxBatch, this.queued);
      this.queued -= taps;
      this.inFlight = { taps, key: createKey() };
    }
    return this.inFlight;
  }

  acknowledge(key: string): boolean {
    if (!this.inFlight || this.inFlight.key !== key) return false;
    this.inFlight = null;
    return true;
  }

  get pending(): number {
    return this.queued + (this.inFlight?.taps ?? 0);
  }

  get queuedCount(): number {
    return this.queued;
  }

  get inFlightBatch(): TapBatch | null {
    return this.inFlight;
  }
}
