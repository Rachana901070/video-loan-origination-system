import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";

export interface OfferDetails {
  offerId: string;
  loanAmount: number;
  tenureMonths: number;
  interestRate: number;
  emiAmount: number;
  validUntil: Date;
  status: string;
  acceptedAt: Date | null;
}

interface OfferConfig {
  minAmount: number;
  maxAmount: number;
  minTenure: number;
  maxTenure: number;
  baseRate: number;
  processingFeePercent: number;
}

const DEFAULT_CONFIG: OfferConfig = {
  minAmount: 50000,
  maxAmount: 5000000,
  minTenure: 6,
  maxTenure: 60,
  baseRate: 10.5,
  processingFeePercent: 2.5,
};

function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number
): number {
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return principal / tenureMonths;
  const emi =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
    (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  return Math.round(emi * 100) / 100;
}

async function getOfferConfig(): Promise<OfferConfig> {
  const config = await prisma.configuration.findUnique({
    where: { key: "offer_rules" },
  });
  if (!config) return DEFAULT_CONFIG;
  return { ...DEFAULT_CONFIG, ...JSON.parse(config.value) };
}

export async function generateOffer(sessionId: string): Promise<OfferDetails> {
  const config = await getOfferConfig();

  const riskDecision = await prisma.riskDecision.findFirst({
    where: { sessionId },
    orderBy: { decidedAt: "desc" },
  });

  let adjustedRate = config.baseRate;
  if (riskDecision) {
    if (riskDecision.riskBand === "LOW") {
      adjustedRate = config.baseRate - 2;
    } else if (riskDecision.riskBand === "MEDIUM") {
      adjustedRate = config.baseRate;
    } else {
      adjustedRate = config.baseRate + 3;
    }
  }

  const consentRecords = await prisma.consentRecord.findMany({
    where: { sessionId },
  });

  const incomeDecl = consentRecords.find((r) => r.consentType === "INCOME_DECLARATION");
  let income = 50000;
  if (incomeDecl?.transcriptExcerpt) {
    const match = incomeDecl.transcriptExcerpt.match(/(\d+([,\d]*)\s*rupees?)/i);
    if (match) {
      income = parseInt(match[1].replace(/,/g, ""), 10);
    }
  }

  const maxEMI = income * 0.5;
  const principal = config.maxAmount;

  for (let tenure = config.maxTenure; tenure >= config.minTenure; tenure -= 6) {
    const emi = calculateEMI(principal, adjustedRate, tenure);
    if (emi <= maxEMI) {
      const offer = await prisma.offer.create({
        data: {
          sessionId,
          loanAmount: principal,
          tenureMonths: tenure,
          interestRate: adjustedRate,
          emiAmount: emi,
          validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          status: "PENDING",
        },
      });

      await logEvent(sessionId, "OFFER_GENERATED", "SYSTEM", {
        offerId: offer.offerId,
        loanAmount: principal,
        tenureMonths: tenure,
        interestRate: adjustedRate,
        emiAmount: emi,
      });

      return {
        offerId: offer.offerId,
        loanAmount: offer.loanAmount,
        tenureMonths: offer.tenureMonths,
        interestRate: offer.interestRate,
        emiAmount: offer.emiAmount,
        validUntil: offer.validUntil,
        status: offer.status,
        acceptedAt: offer.acceptedAt,
      };
    }
  }

  const offerAmount = Math.min(config.maxAmount, income * 24);
  const tenure = config.minTenure;
  const emi = calculateEMI(offerAmount, adjustedRate, tenure);

  const offer = await prisma.offer.create({
    data: {
      sessionId,
      loanAmount: offerAmount,
      tenureMonths: tenure,
      interestRate: adjustedRate,
      emiAmount: emi,
      validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "PENDING",
    },
  });

  await logEvent(sessionId, "OFFER_GENERATED", "SYSTEM", {
    offerId: offer.offerId,
    loanAmount: offerAmount,
    tenureMonths: tenure,
    interestRate: adjustedRate,
    emiAmount: emi,
  });

  return {
    offerId: offer.offerId,
    loanAmount: offer.loanAmount,
    tenureMonths: offer.tenureMonths,
    interestRate: offer.interestRate,
    emiAmount: offer.emiAmount,
    validUntil: offer.validUntil,
    status: offer.status,
    acceptedAt: offer.acceptedAt,
  };
}

export async function getLatestOffer(
  sessionId: string
): Promise<OfferDetails | null> {
  const offer = await prisma.offer.findFirst({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
  });

  if (!offer) return null;

  return {
    offerId: offer.offerId,
    loanAmount: offer.loanAmount,
    tenureMonths: offer.tenureMonths,
    interestRate: offer.interestRate,
    emiAmount: offer.emiAmount,
    validUntil: offer.validUntil,
    status: offer.status,
    acceptedAt: offer.acceptedAt,
  };
}

export async function acceptOffer(
  sessionId: string,
  offerId: string
): Promise<boolean> {
  const offer = await prisma.offer.findUnique({
    where: { offerId },
  });

  if (!offer || offer.sessionId !== sessionId) {
    return false;
  }

  if (new Date() > offer.validUntil) {
    return false;
  }

  await prisma.offer.update({
    where: { offerId },
    data: {
      status: "ACCEPTED",
      acceptedAt: new Date(),
    },
  });

  await prisma.application.upsert({
    where: { sessionId },
    update: { offerId },
    create: {
      sessionId,
      offerId,
    },
  });

  await logEvent(sessionId, "OFFER_ACCEPTED", "SYSTEM", { offerId });

  return true;
}