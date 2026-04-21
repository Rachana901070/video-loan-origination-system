"use client";

import { useState, useEffect } from "react";

interface SessionReview {
  sessionId: string;
  status: string;
  currentStep: string | null;
  lastCompletedStep: string | null;
  borrowerPhone: string | null;
  borrowerEmail: string | null;
  createdAt: Date;
  riskDecision: {
    decisionId: string;
    bureauScore: number;
    rulesScore: number;
    fraudScore: number;
    combinedScore: number;
    riskBand: string;
    outcome: string;
    reasons: string | null;
    decidedAt: Date;
  } | null;
  documents: Array<{
    documentId: string;
    documentType: string;
    verificationStatus: string;
    ocrConfidence: number | null;
  }>;
  videoSessions: Array<{
    videoSessionId: string;
    status: string;
    duration: number | null;
    livenessScore: number | null;
    faceMatchConfidence: number | null;
  }>;
  application: {
    applicationId: string;
    disbursementStatus: string | null;
    disbursementReference: string | null;
  } | null;
  consentRecords: Array<{
    consentId: string;
    consentType: string;
    transcriptExcerpt: string | null;
    confidence: number | null;
  }>;
}

export default function AdminReviewPage() {
  const [reviews, setReviews] = useState<SessionReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<SessionReview | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const res = await fetch("/api/admin/review");
      const data = await res.json();
      if (Array.isArray(data)) {
        setReviews(data);
      }
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDecision = async (sessionId: string, decision: "APPROVED" | "REJECTED") => {
    setIsProcessing(true);
    try {
      const res = await fetch("/api/admin/review", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, decision }),
      });
      const data = await res.json();
      if (data.updated > 0) {
        setReviews((prev) => prev.filter((r) => r.sessionId !== sessionId));
        setSelectedSession(null);
      }
    } catch (err) {
      console.error("Error processing decision:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-black dark:text-white mb-2">Manual Review Queue</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Applications flagged for manual review due to low-confidence signals.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">
            No applications in review queue.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            {reviews.map((review) => (
              <button
                key={review.sessionId}
                onClick={() => setSelectedSession(review)}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  selectedSession?.sessionId === review.sessionId
                    ? "bg-zinc-100 dark:bg-zinc-800 border-zinc-900 dark:border-zinc-500"
                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-mono text-sm text-zinc-500">
                    {review.sessionId.slice(0, 8)}...
                  </span>
                  <span className="text-xs text-zinc-400">
                    {new Date(review.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                {review.riskDecision && (
                  <div className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    review.riskDecision.riskBand === "HIGH"
                      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                  }`}>
                    {review.riskDecision.riskBand} RISK
                  </div>
                )}
              </button>
            ))}
          </div>

          <div className="lg:col-span-2">
            {selectedSession ? (
              <SessionDetails
                session={selectedSession}
                onDecision={handleDecision}
                isProcessing={isProcessing}
              />
            ) : (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-center">
                <p className="text-zinc-500 dark:text-zinc-400">
                  Select an application to view details
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SessionDetails({
  session,
  onDecision,
  isProcessing,
}: {
  session: SessionReview;
  onDecision: (sessionId: string, decision: "APPROVED" | "REJECTED") => void;
  isProcessing: boolean;
}) {
  const rd = session.riskDecision;

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Application Details</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-zinc-500">Session ID</p>
            <p className="font-mono">{session.sessionId}</p>
          </div>
          <div>
            <p className="text-zinc-500">Phone</p>
            <p>{session.borrowerPhone || "N/A"}</p>
          </div>
          <div>
            <p className="text-zinc-500">Email</p>
            <p>{session.borrowerEmail || "N/A"}</p>
          </div>
          <div>
            <p className="text-zinc-500">Current Step</p>
            <p>{session.currentStep || session.lastCompletedStep || "N/A"}</p>
          </div>
        </div>
      </div>

      {rd && (
        <div>
          <h4 className="font-medium mb-3">Risk Assessment</h4>
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <p className="text-xs text-zinc-500">Bureau</p>
              <p className="text-lg font-semibold">{rd.bureauScore}</p>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <p className="text-xs text-zinc-500">Rules</p>
              <p className="text-lg font-semibold">{rd.rulesScore}</p>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <p className="text-xs text-zinc-500">Fraud</p>
              <p className="text-lg font-semibold">{rd.fraudScore}</p>
            </div>
            <div className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <p className="text-xs text-zinc-500">Combined</p>
              <p className="text-lg font-semibold">{rd.combinedScore}</p>
            </div>
          </div>
          {rd.reasons && (
            <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-400">{rd.reasons}</p>
            </div>
          )}
        </div>
      )}

      <div>
        <h4 className="font-medium mb-3">Documents</h4>
        <div className="space-y-2">
          {session.documents.map((doc) => (
            <div key={doc.documentId} className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <span>{doc.documentType}</span>
              <span className={`text-xs px-2 py-1 rounded ${
                doc.verificationStatus === "VERIFIED"
                  ? "bg-green-100 text-green-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}>
                {doc.verificationStatus}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-medium mb-3">Video Sessions</h4>
        <div className="space-y-2">
          {session.videoSessions.map((vs) => (
            <div key={vs.videoSessionId} className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <span>Session {vs.status}</span>
              <span className="text-sm text-zinc-500">
                {vs.duration ? `${Math.round(vs.duration / 60)}min` : "N/A"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-medium mb-3">Consent Records</h4>
        <div className="space-y-2">
          {session.consentRecords.map((cr) => (
            <div key={cr.consentId} className="p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
              <p className="font-medium text-sm">{cr.consentType}</p>
              {cr.transcriptExcerpt && (
                <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{cr.transcriptExcerpt}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-700">
        <button
          onClick={() => onDecision(session.sessionId, "APPROVED")}
          disabled={isProcessing}
          className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium disabled:opacity-50"
        >
          Approve
        </button>
        <button
          onClick={() => onDecision(session.sessionId, "REJECTED")}
          disabled={isProcessing}
          className="flex-1 py-3 bg-red-600 text-white rounded-lg font-medium disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    </div>
  );
}