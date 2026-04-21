"use client";

import { useState, useEffect, useCallback } from "react";

interface RiskDecision {
  decisionId: string;
  bureauScore: number;
  rulesScore: number;
  fraudScore: number;
  combinedScore: number;
  riskBand: "LOW" | "MEDIUM" | "HIGH";
  outcome: "APPROVED" | "REVIEW" | "REJECTED";
  reasons: string[];
}

interface RiskAssessmentProps {
  sessionId: string;
  onComplete?: () => void;
}

export default function RiskAssessment({
  sessionId,
  onComplete,
}: RiskAssessmentProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [decision, setDecision] = useState<RiskDecision | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDecision();
  }, [sessionId]);

  const fetchDecision = async () => {
    try {
      setIsFetching(true);
      const res = await fetch(`/api/risk/${sessionId}`);
      const data = await res.json();
      if (data.decision) {
        setDecision(data.decision);
      }
    } catch (err) {
      setError("Failed to fetch risk decision");
    } finally {
      setIsFetching(false);
    }
  };

  const runAssessment = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/risk/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assess" }),
      });

      const data = await res.json();
      if (data.success && data.decision) {
        setDecision(data.decision);
        if (data.decision.outcome === "APPROVED") {
          onComplete?.();
        }
      } else {
        setError("Risk assessment failed");
      }
    } catch (err) {
      setError("Failed to run risk assessment");
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, onComplete]);

  const getScoreColor = (score: number): string => {
    if (score >= 70) return "text-green-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreLabel = (score: number): string => {
    if (score >= 70) return "Excellent";
    if (score >= 40) return "Fair";
    return "Poor";
  };

  const getBandColor = (band: string): string => {
    if (band === "LOW") return "bg-green-100 text-green-800";
    if (band === "MEDIUM") return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const getOutcomeMessage = (outcome: string): string => {
    if (outcome === "APPROVED") return "Congratulations! Your loan has been approved.";
    if (outcome === "REVIEW") return "Your application is under manual review.";
    return "Unfortunately, your application was not approved.";
  };

  if (isFetching) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
      </div>
    );
  }

  if (!decision) {
    return (
      <div className="text-center space-y-6">
        <div>
          <h3 className="text-lg font-semibold">Risk Assessment</h3>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2">
            We will evaluate your credit profile to determine your loan eligibility.
          </p>
        </div>
        <button
          onClick={runAssessment}
          disabled={isLoading}
          className="px-6 py-3 bg-zinc-900 text-white rounded-lg font-medium disabled:opacity-50"
        >
          {isLoading ? "Assessing..." : "Run Assessment"}
        </button>
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Risk Assessment Results</h3>
        
        <div className={`mt-4 p-4 rounded-lg ${getBandColor(decision.riskBand)}`}>
          <p className="font-medium">{decision.riskBand} RISK</p>
          <p className="text-sm mt-1">{getOutcomeMessage(decision.outcome)}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Credit Bureau Score</span>
            <span className={`text-lg font-bold ${getScoreColor(decision.bureauScore)}`}>
              {decision.bureauScore}/100
            </span>
          </div>
          <p className="text-sm text-zinc-500 mt-1">{getScoreLabel(decision.bureauScore)}</p>
        </div>

        <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Eligibility Score</span>
            <span className={`text-lg font-bold ${getScoreColor(decision.rulesScore)}`}>
              {decision.rulesScore}/100
            </span>
          </div>
          <p className="text-sm text-zinc-500 mt-1">{getScoreLabel(decision.rulesScore)}</p>
        </div>

        <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Verification Score</span>
            <span className={`text-lg font-bold ${getScoreColor(decision.fraudScore)}`}>
              {decision.fraudScore}/100
            </span>
          </div>
          <p className="text-sm text-zinc-500 mt-1">{getScoreLabel(decision.fraudScore)}</p>
        </div>

        <div className="p-4 bg-zinc-900 text-white rounded-lg">
          <div className="flex justify-between items-center">
            <span className="font-medium">Combined Score</span>
            <span className="text-2xl font-bold">{decision.combinedScore}/100</span>
          </div>
        </div>
      </div>

      {decision.reasons.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium">Reasons:</h4>
          <ul className="list-disc list-inside text-sm text-zinc-600 dark:text-zinc-400">
            {decision.reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      {decision.outcome === "APPROVED" && (
        <button
          onClick={onComplete}
          className="w-full py-3 bg-zinc-900 text-white rounded-lg font-medium"
        >
          Continue to Offer
        </button>
      )}

      {decision.outcome === "REVIEW" && (
        <div className="text-center p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
          <p className="text-zinc-600 dark:text-zinc-400">
            Our team will review your application. You will be notified of the decision via SMS.
          </p>
        </div>
      )}
    </div>
  );
}