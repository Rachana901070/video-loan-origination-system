export const STEPS = [
  "ELIGIBILITY",
  "KYC",
  "VIDEO",
  "CONSENT",
  "RISK",
  "OFFER",
  "DISBURSEMENT",
] as const;

export type Step = (typeof STEPS)[number];

export const STEP_LABELS: Record<Step, string> = {
  ELIGIBILITY: "Eligibility Check",
  KYC: "Document Upload",
  VIDEO: "Video KYC",
  CONSENT: "Consent Capture",
  RISK: "Risk Assessment",
  OFFER: "Your Offer",
  DISBURSEMENT: "Disbursement",
};

export function getNextStep(current: Step): Step | null {
  const idx = STEPS.indexOf(current);
  return idx < STEPS.length - 1 ? STEPS[idx + 1] : null;
}
