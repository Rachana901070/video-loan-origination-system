import { STEPS, getNextStep } from "../lib/steps";
import { isStepAccessible } from "../lib/services/session-steps";

describe("session-steps", () => {
  describe("STEPS", () => {
    it("contains all expected steps in order", () => {
      expect(STEPS).toEqual([
        "ELIGIBILITY",
        "KYC",
        "VIDEO",
        "CONSENT",
        "RISK",
        "OFFER",
        "DISBURSEMENT",
      ]);
    });
  });

  describe("getNextStep", () => {
    it("returns next step for non-final steps", () => {
      expect(getNextStep("ELIGIBILITY")).toBe("KYC");
      expect(getNextStep("KYC")).toBe("VIDEO");
      expect(getNextStep("VIDEO")).toBe("CONSENT");
      expect(getNextStep("CONSENT")).toBe("RISK");
      expect(getNextStep("RISK")).toBe("OFFER");
      expect(getNextStep("OFFER")).toBe("DISBURSEMENT");
    });

    it("returns null for the final step", () => {
      expect(getNextStep("DISBURSEMENT")).toBeNull();
    });
  });

  describe("isStepAccessible", () => {
    it("grants access to ELIGIBILITY when no steps completed", () => {
      const session = { lastCompletedStep: null, currentStep: null };
      expect(isStepAccessible(session, "ELIGIBILITY")).toBe(true);
      expect(isStepAccessible(session, "KYC")).toBe(false);
    });

    it("grants access to completed steps", () => {
      const session = { lastCompletedStep: "KYC", currentStep: "KYC" };
      expect(isStepAccessible(session, "ELIGIBILITY")).toBe(true);
      expect(isStepAccessible(session, "KYC")).toBe(true);
    });

    it("grants access to current step regardless of completed", () => {
      const session = { lastCompletedStep: "ELIGIBILITY", currentStep: "VIDEO" };
      expect(isStepAccessible(session, "VIDEO")).toBe(true);
    });

    it("grants access only up to one step ahead of last completed", () => {
      const session = { lastCompletedStep: "KYC", currentStep: "KYC" };
      expect(isStepAccessible(session, "ELIGIBILITY")).toBe(true);
      expect(isStepAccessible(session, "KYC")).toBe(true);
      expect(isStepAccessible(session, "VIDEO")).toBe(true);
      expect(isStepAccessible(session, "RISK")).toBe(false);
      expect(isStepAccessible(session, "OFFER")).toBe(false);
    });

    it("denies access to future steps when only ELIGIBILITY done", () => {
      const session = { lastCompletedStep: "ELIGIBILITY", currentStep: "KYC" };
      expect(isStepAccessible(session, "VIDEO")).toBe(false);
      expect(isStepAccessible(session, "RISK")).toBe(false);
    });

    it("grants access to all steps when all completed", () => {
      const session = { lastCompletedStep: "OFFER", currentStep: "OFFER" };
      expect(isStepAccessible(session, "ELIGIBILITY")).toBe(true);
      expect(isStepAccessible(session, "KYC")).toBe(true);
      expect(isStepAccessible(session, "VIDEO")).toBe(true);
      expect(isStepAccessible(session, "RISK")).toBe(true);
      expect(isStepAccessible(session, "OFFER")).toBe(true);
      expect(isStepAccessible(session, "DISBURSEMENT")).toBe(true);
    });
  });
});
