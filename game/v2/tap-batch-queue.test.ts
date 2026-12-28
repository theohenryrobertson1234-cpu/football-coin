import { describe, expect, it, vi } from "vitest";
import { TapBatchQueue } from "./tap-batch-queue";

describe("TapBatchQueue", () => {
  it("keeps the same batch and idempotency key until acknowledged", () => {
    const queue = new TapBatchQueue();
    queue.enqueue();
    queue.enqueue();
    const createKey = vi.fn(() => "tap-idempotency-key-0001");

    const firstAttempt = queue.current(createKey);
    const retry = queue.current(createKey);

    expect(firstAttempt).toEqual({ taps: 2, key: "tap-idempotency-key-0001" });
    expect(retry).toBe(firstAttempt);
    expect(createKey).toHaveBeenCalledTimes(1);
    expect(queue.pending).toBe(2);
  });

  it("preserves taps added while a batch is in flight", () => {
    const queue = new TapBatchQueue();
    for (let i = 0; i < 3; i += 1) queue.enqueue();
    const batch = queue.current(() => "tap-idempotency-key-0002")!;
    queue.enqueue();
    queue.enqueue();

    expect(queue.pending).toBe(5);
    expect(queue.queuedCount).toBe(2);
    expect(queue.acknowledge(batch.key)).toBe(true);
    expect(queue.pending).toBe(2);
    expect(queue.current(() => "tap-idempotency-key-0003")).toEqual({
      taps: 2,
      key: "tap-idempotency-key-0003",
    });
  });

  it("caps batches at 500 and rejects stale acknowledgements", () => {
    const queue = new TapBatchQueue();
    for (let i = 0; i < 503; i += 1) queue.enqueue();
    const batch = queue.current(() => "tap-idempotency-key-0004")!;

    expect(batch.taps).toBe(500);
    expect(queue.pending).toBe(503);
    expect(queue.acknowledge("wrong-key")).toBe(false);
    expect(queue.pending).toBe(503);
    expect(queue.acknowledge(batch.key)).toBe(true);
    expect(queue.pending).toBe(3);
  });
});
