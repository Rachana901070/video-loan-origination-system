import { prisma } from "@/__tests__/__mocks__/prisma";
import { incrementVideoRetry, canRetryVideo, getRetryStatus } from "@/lib/services/video-retry";

describe("Video Retry Service", () => {
  const mockSession = {
    sessionId: "test-session-1",
    campaignId: "campaign-1",
    status: "ACTIVE",
    retryCount: 0,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 86400000),
    currentStep: "VIDEO",
    lastCompletedStep: "KYC",
    metadata: "{}",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.session.findUnique as jest.Mock).mockReset();
    (prisma.session.update as jest.Mock).mockReset();
  });

  describe("canRetryVideo", () => {
    it("returns true when session is active with 0 retries", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 0,
        status: "ACTIVE",
      });
      const result = await canRetryVideo("test-session-1");
      expect(result).toBe(true);
    });

    it("returns true when session has 2 retries (under limit)", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 2,
        status: "ACTIVE",
      });
      const result = await canRetryVideo("test-session-1");
      expect(result).toBe(true);
    });

    it("returns false when session has 3 retries (at limit)", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 3,
        status: "ACTIVE",
      });
      const result = await canRetryVideo("test-session-1");
      expect(result).toBe(false);
    });

    it("returns false when session status is not ACTIVE", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 0,
        status: "FLAGGED",
      });
      const result = await canRetryVideo("test-session-1");
      expect(result).toBe(false);
    });

    it("returns false when session not found", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue(null);
      const result = await canRetryVideo("nonexistent-session");
      expect(result).toBe(false);
    });
  });

  describe("incrementVideoRetry", () => {
    it("increments retry count and returns new count", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 1,
        status: "ACTIVE",
      });
      (prisma.session.update as jest.Mock).mockResolvedValue({});

      const result = await incrementVideoRetry("test-session-1");

      expect(result.incremented).toBe(2);
      expect(result.maxReached).toBe(false);
      expect(result.flagged).toBe(false);
    });

    it("flags session when max retries reached", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 2,
        status: "ACTIVE",
      });
      (prisma.session.update as jest.Mock).mockResolvedValue({});

      const result = await incrementVideoRetry("test-session-1");

      expect(result.incremented).toBe(3);
      expect(result.maxReached).toBe(true);
      expect(result.flagged).toBe(true);
    });

    it("throws error when session not found", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(incrementVideoRetry("nonexistent")).rejects.toThrow(
        "Session not found"
      );
    });
  });

  describe("getRetryStatus", () => {
    it("returns correct status for active session", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 1,
        status: "ACTIVE",
      });

      const result = await getRetryStatus("test-session-1");

      expect(result).toEqual({
        retryCount: 1,
        maxRetries: 3,
        canRetry: true,
      });
    });

    it("returns canRetry false when at max retries", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 3,
        status: "ACTIVE",
      });

      const result = await getRetryStatus("test-session-1");

      expect(result.canRetry).toBe(false);
    });

    it("returns canRetry false for non-active session", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue({
        retryCount: 0,
        status: "FLAGGED",
      });

      const result = await getRetryStatus("test-session-1");

      expect(result.canRetry).toBe(false);
    });

    it("returns default values when session not found", async () => {
      (prisma.session.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await getRetryStatus("nonexistent");

      expect(result).toEqual({
        retryCount: 0,
        maxRetries: 3,
        canRetry: false,
      });
    });
  });
});
