"use client";

import { useState, useEffect } from "react";
import AadhaarUploadForm from "@/app/components/AadhaarUploadForm";
import PANUploadForm from "@/app/components/PANUploadForm";

interface Document {
  documentType: string;
  verificationStatus: string;
  ocrConfidence: number | null;
  parsedData: Record<string, unknown>;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  MISMATCH: "Mismatch",
  REVIEW: "Review Required",
};

export default function KycForm({ sessionId }: { sessionId: string }) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeTab, setActiveTab] = useState<"aadhaar" | "pan">("aadhaar");
  const [aadhaarData, setAadhaarData] = useState<Record<string, unknown> | null>(null);
  const [panData, setPanData] = useState<Record<string, unknown> | null>(null);
  const [mismatchError, setMismatchError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadDocuments() {
    try {
      const res = await fetch(`/api/kyc/${sessionId}/documents`);
      const data = await res.json();
      setDocuments(data.documents ?? []);
      const aadhaar = (data.documents ?? []).find(
        (d: Document) => d.documentType === "AADHAAR_XML"
      );
      const pan = (data.documents ?? []).find(
        (d: Document) => d.documentType === "PAN_NUMBER"
      );
      if (aadhaar?.parsedData) setAadhaarData(aadhaar.parsedData);
      if (pan?.parsedData) setPanData(pan.parsedData);
    } catch {
      // ignore
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void loadDocuments(); }, [sessionId]);

  const aadhaarDoc = documents.find((d) => d.documentType === "AADHAAR_XML");
  const panDoc = documents.find((d) => d.documentType === "PAN_NUMBER");
  const aadhaarVerified = aadhaarDoc?.verificationStatus === "VERIFIED";
  const panVerified = panDoc?.verificationStatus === "VERIFIED";
  const bothVerified = aadhaarVerified && panVerified;
  const hasMismatch =
    aadhaarDoc?.verificationStatus === "MISMATCH" ||
    panDoc?.verificationStatus === "MISMATCH";

  async function handleAdvance() {
    setLoading(true);
    setMismatchError(null);

    const res = await fetch(`/api/kyc/${sessionId}/documents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "advance" }),
    });

    const data = await res.json();

    if (!res.ok) {
      setMismatchError(data.error ?? "Could not proceed. Please try again.");
      setLoading(false);
      return;
    }

    window.location.href = `/apply/${sessionId}/video`;
  }

  return (
    <div className="space-y-6">
      {mismatchError && (
        <div className="p-4 bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-700 rounded-lg text-red-800 dark:text-red-200 text-sm">
          {mismatchError}
        </div>
      )}

      <div className="flex gap-2 border-b border-zinc-200 dark:border-zinc-700">
        {[
          { key: "aadhaar", label: "Aadhaar", doc: aadhaarDoc },
          { key: "pan", label: "PAN Card", doc: panDoc },
        ].map(({ key, label, doc }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key as "aadhaar" | "pan")}
            className={`pb-3 px-1 text-sm font-medium border-b-2 -mb-px transition-colors flex items-center gap-2 ${
              activeTab === key
                ? "border-black dark:border-white text-black dark:text-white"
                : "border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
            }`}
          >
            {label}
            {doc && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  doc.verificationStatus === "VERIFIED"
                    ? "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300"
                    : doc.verificationStatus === "MISMATCH"
                    ? "bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300"
                    : "bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300"
                }`}
              >
                {STATUS_LABELS[doc.verificationStatus] ?? doc.verificationStatus}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="min-h-[300px]">
        {activeTab === "aadhaar" && (
          <AadhaarUploadForm
            sessionId={sessionId}
            onVerified={(data) => {
              setAadhaarData(data ?? null);
              loadDocuments();
            }}
          />
        )}
        {activeTab === "pan" && (
          <PANUploadForm
            sessionId={sessionId}
            onVerified={(data) => {
              setPanData(data ?? null);
              loadDocuments();
            }}
          />
        )}
      </div>

      {aadhaarVerified && (
        <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
          <p className="text-xs text-green-600 dark:text-green-400 font-medium mb-1">
            Aadhaar Verified
          </p>
          <p className="text-sm font-medium text-green-800 dark:text-green-200">
            {String(aadhaarData?.name ?? "").replace(/,/g, ", ")}
          </p>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">
            Aadhaar: ****{String(aadhaarData?.aadhaarNumber ?? "").slice(-4)}
          </p>
        </div>
      )}

      {panVerified && (
        <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
          <p className="text-xs text-green-600 dark:text-green-400 font-medium mb-1">
            PAN Verified
          </p>
          <p className="text-sm font-medium text-green-800 dark:text-green-200">
            {String(panData?.panNumber ?? "").replace(/,/g, ", ")}
          </p>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => (window.location.href = `/apply/${sessionId}/eligibility`)}
          className="flex-1 py-3 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={handleAdvance}
          disabled={!bothVerified || hasMismatch || loading}
          className="flex-1 py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {loading ? "Checking..." : hasMismatch ? "Flagged for Review" : bothVerified ? "Continue →" : "Complete Both Documents"}
        </button>
      </div>

      {hasMismatch && (
        <p className="text-xs text-center text-zinc-500">
          A mismatch was detected. Our team will review your application manually.
        </p>
      )}
    </div>
  );
}
