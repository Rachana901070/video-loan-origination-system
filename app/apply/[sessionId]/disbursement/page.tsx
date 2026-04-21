"use client";

import { useState, useEffect } from "react";
import { use } from "react";
import { useRouter } from "next/navigation";
import ProgressTracker from "@/app/components/ProgressTracker";

interface DisbursementStatus {
  status: string | null;
  reference: string | null;
  amount: number | null;
}

interface DisbursementPageProps {
  params: Promise<{ sessionId: string }>;
}

export default function DisbursementPage({ params }: DisbursementPageProps) {
  const { sessionId } = use(params);
  const router = useRouter();
  const [status, setStatus] = useState<DisbursementStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDisbursing, setIsDisbursing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [accountHolder, setAccountHolder] = useState("");

  useEffect(() => {
    fetchStatus();
  }, [sessionId]);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/disbursement/${sessionId}`);
      const data = await res.json();
      if (data.status) {
        setStatus(data.status);
      }
    } catch (err) {
      console.error("Error fetching status:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const saveBankDetails = async () => {
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/disbursement/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_bank_details",
          bankName,
          accountNumber,
          ifscCode,
          accountHolder,
        }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchStatus();
      } else {
        setError("Invalid bank details. Please check IFSC code.");
      }
    } catch (err) {
      setError("Failed to save bank details");
    } finally {
      setIsSaving(false);
    }
  };

  const initiateDisbursement = async () => {
    setIsDisbursing(true);
    setError(null);

    try {
      const res = await fetch(`/api/disbursement/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disburse" }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus({
          status: "SUCCESS",
          reference: data.reference,
          amount: status?.amount ?? null,
        });
      } else {
        setError(data.message || "Disbursement failed");
      }
    } catch (err) {
      setError("Failed to initiate disbursement");
    } finally {
      setIsDisbursing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
          <ProgressTracker
            sessionId={sessionId}
            currentStep="DISBURSEMENT"
            lastCompletedStep="OFFER"
          />
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
          </div>
        </div>
      </div>
    );
  }

  if (status?.status === "SUCCESS") {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black p-4 sm:p-6 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 sm:p-8">
          <ProgressTracker
            sessionId={sessionId}
            currentStep="DISBURSEMENT"
            lastCompletedStep="OFFER"
          />
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl text-green-600">✓</span>
            </div>
            <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
              Disbursement Successful
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 mb-2">
              Reference: {status.reference}
            </p>
            {status.amount && (
              <p className="text-lg font-semibold text-green-600">
                ₹{status.amount.toLocaleString("en-IN")}
              </p>
            )}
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
          currentStep="DISBURSEMENT"
          lastCompletedStep="OFFER"
        />
        <h1 className="text-2xl font-bold text-black dark:text-white mb-2">
          Disbursement
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6">
          Enter your bank details to receive the loan amount.
        </p>

        {!status?.reference ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Bank Name
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g., HDFC Bank"
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Account Number
              </label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="e.g., 1234567890"
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                IFSC Code
              </label>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g., HDFC0001234"
                maxLength={11}
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Account Holder Name
              </label>
              <input
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="e.g., John Doe"
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
              />
            </div>
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
                {error}
              </div>
            )}
            <button
              onClick={saveBankDetails}
              disabled={isSaving || !bankName || !accountNumber || !ifscCode || !accountHolder}
              className="w-full py-3 bg-zinc-900 text-white rounded-lg font-semibold disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Bank Details"}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <p className="text-green-700 dark:text-green-400 font-medium">
                Bank details saved
              </p>
            </div>
            <button
              onClick={initiateDisbursement}
              disabled={isDisbursing}
              className="w-full py-3 bg-green-600 text-white rounded-lg font-semibold disabled:opacity-50"
            >
              {isDisbursing ? "Processing..." : "Initiate Disbursement"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}