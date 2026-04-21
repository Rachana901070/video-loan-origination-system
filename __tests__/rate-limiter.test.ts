import {
  recordAttempt,
  checkRateLimit,
  clearRateLimit,
} from "../lib/services/rate-limiter";

describe("rate-limiter", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("recordAttempt", () => {
    it("allows first attempt for a new phone hash", () => {
      const result = recordAttempt("phone-hash-1");
      expect(result.allowed).toBe(true);
      expect(result.current).toBe(1);
    });

    it("allows second and third attempts", () => {
      recordAttempt("phone-hash-2");
      const second = recordAttempt("phone-hash-2");
      expect(second.allowed).toBe(true);
      expect(second.current).toBe(2);

      const third = recordAttempt("phone-hash-2");
      expect(third.allowed).toBe(true);
      expect(third.current).toBe(3);
    });

    it("blocks the fourth attempt within the window", () => {
      recordAttempt("phone-hash-3");
      recordAttempt("phone-hash-3");
      recordAttempt("phone-hash-3");
      const fourth = recordAttempt("phone-hash-3");
      expect(fourth.allowed).toBe(false);
      expect(fourth.current).toBe(3);
    });

    it("resets after window expires", () => {
      recordAttempt("phone-hash-4");
      recordAttempt("phone-hash-4");
      recordAttempt("phone-hash-4");

      jest.advanceTimersByTime(60 * 60 * 1000 + 1);

      const afterReset = recordAttempt("phone-hash-4");
      expect(afterReset.allowed).toBe(true);
      expect(afterReset.current).toBe(1);
    });

    it("tracks different phone hashes independently", () => {
      recordAttempt("phone-a");
      recordAttempt("phone-a");
      recordAttempt("phone-a"); // 3rd for phone-a = blocked

      expect(recordAttempt("phone-a").allowed).toBe(false);
      expect(recordAttempt("phone-b").allowed).toBe(true); // phone-b independent
    });
  });

  describe("checkRateLimit", () => {
    it("returns allowed for unseen phone hash", () => {
      const result = checkRateLimit("new-phone");
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(3);
    });

    it("decrements remaining after attempts", () => {
      recordAttempt("phone-check");
      recordAttempt("phone-check");

      const result = checkRateLimit("phone-check");
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(1);
    });

    it("returns not allowed when exhausted", () => {
      recordAttempt("phone-exhaust");
      recordAttempt("phone-exhaust");
      recordAttempt("phone-exhaust");

      const result = checkRateLimit("phone-exhaust");
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });
  });

  describe("clearRateLimit", () => {
    it("removes tracking for a phone hash", () => {
      recordAttempt("phone-clear");
      recordAttempt("phone-clear");

      clearRateLimit("phone-clear");

      const result = checkRateLimit("phone-clear");
      expect(result.allowed).toBe(true);
      expect(result.current).toBe(0);
    });
  });
});
