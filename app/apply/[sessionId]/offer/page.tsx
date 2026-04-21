"use client";

import { useState, useEffect } from "react";
import { use } from "react";
import { useRouter } from "next/navigation";
import ProgressTracker from "@/app/components/ProgressTracker";

interface Offer {
  offerId: string;
  loanAmount: number;
  tenureMonths: number;
  interestRate: number;
  emiAmount: number;
  validUntil: string;
  status: string;
  acceptedAt: string | null;
}

interface OfferPageProps {
  params: Promise<{ sessionId: string }>;
}

export default function OfferPage({ params }: OfferPageProps) {
  const { sessionId } = use(params);
  const router = useRouter();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOffer();
  }, [sessionId]);

  const fetchOffer = async () => {
    try {
      const res = await fetch(`/api/offers/${sessionId}`);
      const data = await res.json();
      if (data.offer) {
        setOffer(data.offer);
      }
    } catch (err) {
      console.error("Error fetching offer:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const generateNewOffer = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/offers/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate" }),
      });
      const data = await res.json();
      if (data.success && data.offer) {
        setOffer(data.offer);
      } else {
        setError("Failed to generate offer");
      }
    } catch (err) {
      setError("Failed to generate offer");
    } finally {
      setIsLoading(false);
    }
  };

  const acceptCurrentOffer = async () => {
    if (!offer) return;
    setIsAccepting(true);
    setError(null);
    try {
      const res = await fetch(`/api/offers/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept", offerId: offer.offerId }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/apply/${sessionId}/disbursement`);
      } else {
        setError("Failed to accept offer");
      }
    } catch (err) {
      setError("Failed to accept offer");
    } finally {
      setIsAccepting(false);
    }
  };

  const isExpired = offer && new Date(offer.validUntil) < new Date();
  const isAccepted = offer?.status === "ACCEPTED";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
          <ProgressTracker
            sessionId={sessionId}
            currentStep="OFFER"
            lastCompletedStep="RISK"
          />
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
      <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
        <ProgressTracker
          sessionId={sessionId}
          currentStep="OFFER"
          lastCompletedStep="RISK"
        />
        <h1 className="text-2xl font-bold text-black dark:text-white mb-2">
          Your Loan Offer
        </h1>
        {offer ? (
          <>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
              {isAccepted
                ? "Offer accepted"
                : isExpired
                ? "Offer expired"
                : `Offer valid until ${new Date(offer.validUntil).toLocaleString("en-IN")}`}
            </p>
            <div className="space-y-4">
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Loan Amount</p>
                <p className="text-2xl font-bold text-black dark:text-white">
                  ₹{offer.loanAmount.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                  <p className="text-xs text-zinc-500 mb-1">Tenure</p>
                  <p className="font-semibold text-black dark:text-white">{offer.tenureMonths} months</p>
                </div>
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                  <p className="text-xs text-zinc-500 mb-1">Interest Rate</p>
                  <p className="font-semibold text-black dark:text-white">{offer.interestRate}% p.a.</p>
                </div>
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg col-span-2">
                  <p className="text-xs text-zinc-500 mb-1">Monthly EMI</p>
                  <p className="text-xl font-bold text-green-600">
                    ₹{offer.emiAmount.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
              {isAccepted ? (
                <button
                  onClick={() => router.push(`/apply/${sessionId}/disbursement`)}
                  className="w-full py-3 bg-green-600 text-white rounded-lg font-semibold"
                >
                  Continue to Disbursement
                </button>
              ) : !isExpired ? (
                <button
                  onClick={acceptCurrentOffer}
                  disabled={isAccepting}
                  className="w-full py-3 bg-zinc-900 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {isAccepting ? "Accepting..." : "Accept Offer"}
                </button>
              ) : (
                <button
                  onClick={generateNewOffer}
                  disabled={isLoading}
                  className="w-full py-3 bg-zinc-900 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {isLoading ? "Generating..." : "Generate New Offer"}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="p-8 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-center">
              <p className="text-zinc-500 dark:text-zinc-400 mb-4">
                No offer available. Generate an offer to continue.
              </p>
              <button
                onClick={generateNewOffer}
                disabled={isLoading}
                className="px-6 py-2 bg-zinc-900 text-white rounded-lg font-medium disabled:opacity-50"
              >
                {isLoading ? "Generating..." : "Generate Offer"}
              </button>
            </div>
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}