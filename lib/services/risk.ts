import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { MockBureauAdapter } from "@/lib/adapters/bureau";

export interface RiskDecisionResult {
  decisionId: string;
  bureauScore: number;
  rulesScore: number;
  fraudScore: number;
  combinedScore: number;
  riskBand: "LOW" | "MEDIUM" | "HIGH";
  outcome: "APPROVED" | "REVIEW" | "REJECTED";
  reasons: string[];
}

const MAX_SCORE = 100;

function calculateRiskBand(score: number): "LOW" | "MEDIUM" | "HIGH" {
  if (score <= 30) return "LOW";
  if (score <= 70) return "MEDIUM";
  return "HIGH";
}

function getOutcome(band: "LOW" | "MEDIUM" | "HIGH"): "APPROVED" | "REVIEW" | "REJECTED" {
  if (band === "LOW") return "APPROVED";
  if (band === "MEDIUM") return "REVIEW";
  return "REJECTED";
}

export async function fetchBureauScore(sessionId: string): Promise<number> {
  const kycDocs = await prisma.kycDocument.findMany({
    where: { sessionId },
  });

  const panDoc = kycDocs.find((d) => d.documentType === "PAN");
  const aadhaarDoc = kycDocs.find((d) => d.documentType === "AADHAAR");

  if (!panDoc || !aadhaarDoc) {
    return 0;
  }

  const bureau = new MockBureauAdapter();
  const panData = panDoc.parsedData ? JSON.parse(panDoc.parsedData) : {};
  const aadhaarData = aadhaarDoc.parsedData ? JSON.parse(aadhaarDoc.parsedData) : {};

  const result = await bureau.fetchReport(
    sessionId,
    panData.panNumber || "",
    aadhaarData.aadhaarNumber || ""
  );

  return result.score;
}

export async function calculateRulesScore(sessionId: string): Promise<number> {
  const session = await prisma.session.findUnique({
    where: { sessionId },
  });

  if (!session) return 0;

  let score = 50;

  const config = await prisma.configuration.findUnique({
    where: { key: "eligibility_rules" },
  });
  const rules = config ? JSON.parse(config.value) : { min_income: 10000, max_existing_emis: 5 };

  const consentRecords = await prisma.consentRecord.findMany({
    where: { sessionId },
  });

  const incomeDecl = consentRecords.find((r) => r.consentType === "INCOME_DECLARATION");
  const incomeMatch = incomeDecl?.transcriptExcerpt?.match(/(\d+([,\d]*)\s*rupees?)/i);
  const income = incomeMatch
    ? parseInt(incomeMatch[1].replace(/,/g, ""), 10)
    : 50000;

  if (income >= rules.min_income * 5) {
    score += 25;
  } else if (income >= rules.min_income * 3) {
    score += 15;
  } else if (income >= rules.min_income) {
    score += 5;
  } else {
    score -= 20;
  }

  const existingEMIs = 0;
  if (existingEMIs <= rules.max_existing_emis / 2) {
    score += 15;
  } else if (existingEMIs <= rules.max_existing_emis) {
    score += 5;
  } else {
    score -= 15;
  }

  return Math.max(0, Math.min(100, score));
}

export async function calculateFraudScore(sessionId: string): Promise<number> {
  let score = 0;

  const videoSessions = await prisma.videoSession.findMany({
    where: { sessionId },
    orderBy: { startedAt: "desc" },
    take: 1,
  });

  if (videoSessions[0]) {
    const vs = videoSessions[0];
    if (vs.livenessScore && vs.livenessScore >= 0.9) {
      score += 30;
    } else if (vs.livenessScore && vs.livenessScore >= 0.7) {
      score += 15;
    }

    if (vs.faceMatchConfidence && vs.faceMatchConfidence >= 0.8) {
      score += 30;
    } else if (vs.faceMatchConfidence && vs.faceMatchConfidence >= 0.6) {
      score += 15;
    }

    if (vs.ageEstimate && vs.ageEstimate >= 18 && vs.ageEstimate <= 65) {
      score += 20;
    }
  }

  const kycDocs = await prisma.kycDocument.findMany({
    where: { sessionId, verificationStatus: "VERIFIED" },
  });

  const verifiedCount = kycDocs.length;
  score += verifiedCount * 7;

  return Math.max(0, Math.min(100, score));
}

export async function makeRiskDecision(sessionId: string): Promise<RiskDecisionResult> {
  const [bureauScore, rulesScore, fraudScore] = await Promise.all([
    fetchBureauScore(sessionId),
    calculateRulesScore(sessionId),
    calculateFraudScore(sessionId),
  ]);

  const bureauNormalized = Math.round((bureauScore / 900) * 100);
  const combined = Math.round(
    bureauNormalized * 0.4 + rulesScore * 0.3 + fraudScore * 0.3
  );

  const riskBand = calculateRiskBand(combined);
  const outcome = getOutcome(riskBand);

  const reasons: string[] = [];

  if (bureauNormalized < 50) {
    reasons.push("Low bureau score");
  }
  if (rulesScore < 40) {
    reasons.push("Does not meet eligibility criteria");
  }
  if (fraudScore < 40) {
    reasons.push("Insufficient verification confidence");
  }

  const decision = await prisma.riskDecision.create({
    data: {
      sessionId,
      bureauScore: bureauNormalized,
      rulesScore,
      fraudScore,
      combinedScore: combined,
      riskBand,
      outcome,
      reasons: reasons.length > 0 ? reasons.join("; ") : null,
    },
  });

  await logEvent(sessionId, "RISK_DECISION", "SYSTEM", {
    bureauScore: bureauNormalized,
    rulesScore,
    fraudScore,
    combined,
    riskBand,
    outcome,
  });

  return {
    decisionId: decision.decisionId,
    bureauScore: bureauNormalized,
    rulesScore,
    fraudScore,
    combinedScore: combined,
    riskBand,
    outcome,
    reasons,
  };
}

export async function getRiskDecision(
  sessionId: string
): Promise<RiskDecisionResult | null> {
  const decision = await prisma.riskDecision.findFirst({
    where: { sessionId },
    orderBy: { decidedAt: "desc" },
  });

  if (!decision) return null;

  return {
    decisionId: decision.decisionId,
    bureauScore: decision.bureauScore ?? 0,
    rulesScore: decision.rulesScore ?? 0,
    fraudScore: decision.fraudScore ?? 0,
    combinedScore: decision.combinedScore ?? 0,
    riskBand: (decision.riskBand as "LOW" | "MEDIUM" | "HIGH") ?? "HIGH",
    outcome: (decision.outcome as "APPROVED" | "REVIEW" | "REJECTED") ?? "REJECTED",
    reasons: decision.reasons?.split("; ") ?? [],
  };
}