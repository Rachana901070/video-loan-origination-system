"use client";

import { useState } from "react";

interface EligibilityFormData {
  age: string;
  employmentType: string;
  monthlyIncome: string;
  existingEMIs: string;
  city: string;
}

export default function EligibilityForm({
  sessionId,
}: {
  sessionId: string;
}) {
  const [formData, setFormData] = useState<EligibilityFormData>({
    age: "",
    employmentType: "SALARIED",
    monthlyIncome: "",
    existingEMIs: "0",
    city: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    eligible: boolean;
    reason?: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "advance",
          step: "ELIGIBILITY",
        }),
      });

      if (!res.ok) throw new Error("Failed to update session");

      const checkRes = await fetch(`/api/risk/eligibility`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const checkData = await checkRes.json();

      if (checkRes.ok && checkData.eligible !== false) {
        setResult({ eligible: true });
        setTimeout(
          () => (window.location.href = `/apply/${sessionId}/kyc`),
          1500
        );
      } else {
        setResult({
          eligible: false,
          reason:
            checkData.reasons?.[0] ??
            "You do not meet the eligibility criteria.",
        });
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Your Age
        </label>
        <input
          type="number"
          min="18"
          max="80"
          required
          value={formData.age}
          onChange={(e) => setFormData({ ...formData, age: e.target.value })}
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          placeholder="Enter your age"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Employment Type
        </label>
        <select
          required
          value={formData.employmentType}
          onChange={(e) =>
            setFormData({ ...formData, employmentType: e.target.value })
          }
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        >
          <option value="SALARIED">Salaried</option>
          <option value="SELF_EMPLOYED">Self-employed</option>
          <option value="BUSINESS">Business Owner</option>
          <option value="RETIRED">Retired</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Monthly Income (₹)
        </label>
        <input
          type="number"
          min="0"
          step="1000"
          required
          value={formData.monthlyIncome}
          onChange={(e) =>
            setFormData({ ...formData, monthlyIncome: e.target.value })
          }
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          placeholder="e.g. 50000"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Existing EMIs per Month (₹)
        </label>
        <input
          type="number"
          min="0"
          step="1000"
          required
          value={formData.existingEMIs}
          onChange={(e) =>
            setFormData({ ...formData, existingEMIs: e.target.value })
          }
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          placeholder="0"
        />
        <p className="text-xs text-zinc-500 mt-1">
          Enter 0 if you have no existing loans
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Current City
        </label>
        <input
          type="text"
          required
          value={formData.city}
          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          placeholder="e.g. Mumbai"
        />
      </div>

      {error && (
        <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
      )}

      {result?.eligible && (
        <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-300 dark:border-green-700 rounded-lg text-green-800 dark:text-green-200 text-sm">
          <p className="font-medium">✓ You appear eligible! Redirecting to document upload...</p>
        </div>
      )}

      {result?.eligible === false && (
        <div className="p-4 bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-700 rounded-lg text-red-800 dark:text-red-200 text-sm">
          <p className="font-medium">Ineligible</p>
          <p>{result.reason}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading || result?.eligible === false}
        className="w-full py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity disabled:opacity-50"
      >
        {loading ? "Checking Eligibility..." : "Check Eligibility"}
      </button>
    </form>
  );
}
