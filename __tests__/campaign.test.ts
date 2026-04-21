import { signCampaignLink, verifyCampaignLink, sha256 } from "../lib/campaign";

describe("campaign link signing", () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...OLD_ENV, CAMPAIGN_SECRET: "test-secret-123" };
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  describe("sha256", () => {
    it("produces consistent hashes for same input", () => {
      const hash1 = sha256("9876543210");
      const hash2 = sha256("9876543210");
      expect(hash1).toBe(hash2);
    });

    it("produces different hashes for different inputs", () => {
      const hash1 = sha256("9876543210");
      const hash2 = sha256("1234567890");
      expect(hash1).not.toBe(hash2);
    });

    it("produces a 64-character hex string", () => {
      const hash = sha256("test");
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe("signCampaignLink", () => {
    it("returns a token with two parts separated by a dot", () => {
      const token = signCampaignLink("campaign-001", "9876543210");
      expect(token.split(".")).toHaveLength(2);
    });

    it("returns different tokens for different campaign IDs", () => {
      const token1 = signCampaignLink("campaign-001", "9876543210");
      const token2 = signCampaignLink("campaign-002", "9876543210");
      expect(token1).not.toBe(token2);
    });

    it("returns different tokens for different phone numbers", () => {
      const token1 = signCampaignLink("campaign-001", "9876543210");
      const token2 = signCampaignLink("campaign-001", "1234567890");
      expect(token1).not.toBe(token2);
    });

    it("returns different tokens when email is included", () => {
      const token1 = signCampaignLink("campaign-001", "9876543210");
      const token2 = signCampaignLink("campaign-001", "9876543210", "test@example.com");
      expect(token1).not.toBe(token2);
    });

    it("payload is verifiable after signing", () => {
      const token = signCampaignLink("campaign-001", "9876543210", "test@example.com");
      const payload = verifyCampaignLink(token);
      expect(payload).not.toBeNull();
      expect(payload!.campaignId).toBe("campaign-001");
      expect(payload!.phoneHash).toBe(sha256("9876543210"));
      expect(payload!.emailHash).toBe(sha256("test@example.com"));
    });
  });

  describe("verifyCampaignLink", () => {
    it("returns null for an invalid token format", () => {
      expect(verifyCampaignLink("invalid")).toBeNull();
      expect(verifyCampaignLink("")).toBeNull();
      expect(verifyCampaignLink("only-one-part")).toBeNull();
    });

    it("returns null for a tampered token (wrong signature)", () => {
      const token = signCampaignLink("campaign-001", "9876543210");
      const [payload] = token.split(".");
      const tampered = `${payload}.wrong-signature`;
      expect(verifyCampaignLink(tampered)).toBeNull();
    });

    it("returns null for a malformed payload", () => {
      const tampered = Buffer.from("not-valid-json").toString("base64url") + ".sig";
      expect(verifyCampaignLink(tampered + ".sig")).toBeNull();
    });

    it("returns null for an expired token (mocked by short-circuiting)", () => {
      const token = signCampaignLink("campaign-001", "9876543210");
      const [payloadB64, sig] = token.split(".");
      const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
      payload.expiresAt = Date.now() - 1000;
      const expiredB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
      expect(verifyCampaignLink(`${expiredB64}.${sig}`)).toBeNull();
    });

    it("returns null when used with a different secret", async () => {
      const { signCampaignLink } = await import("../lib/campaign");
      const token = signCampaignLink("campaign-001", "9876543210");

      jest.isolateModules(() => {
        process.env.CAMPAIGN_SECRET = "different-secret";
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { verifyCampaignLink } = require("../lib/campaign");
        expect(verifyCampaignLink(token)).toBeNull();
      });

      process.env.CAMPAIGN_SECRET = "test-secret-123";
    });
  });
});
