"use client";

import { useState, useRef } from "react";

interface PANResult {
  success: boolean;
  status: string;
  data?: {
    panNumber?: string;
    match?: boolean;
  };
  error?: string;
  mismatchDetected?: boolean;
}

export default function PANUploadForm({
  sessionId,
  onVerified,
}: {
  sessionId: string;
  onVerified: (data: PANResult["data"]) => void;
}) {
  const [panNumber, setPanNumber] = useState("");
  const [cardImage, setCardImage] = useState<string | null>(null);
  const [cardFile, setCardFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PANResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValidPAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber.toUpperCase());

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setCardFile(f);
    const reader = new FileReader();
    reader.onload = () => setCardImage(reader.result as string);
    reader.readAsDataURL(f);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidPAN) return;
    setLoading(true);
    setResult(null);

    try {
      const fd = new FormData();
      fd.append("documentType", "PAN_NUMBER");
      fd.append("panNumber", panNumber.toUpperCase());
      if (cardFile) {
        fd.append("cardImage", cardFile);
      }

      const res = await fetch(`/api/kyc/${sessionId}`, {
        method: "POST",
        body: fd,
      });

      const data: PANResult = await res.json();
      setResult(data);

      if (!data.error && data.status !== "MISMATCH") {
        onVerified(data.data);
      }
    } catch {
      setResult({ success: false, status: "ERROR", error: "Upload failed. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          PAN Card Number
        </label>
        <input
          type="text"
          maxLength={10}
          placeholder="e.g. ABCDE1234F"
          value={panNumber}
          onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white font-mono text-lg tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
        {panNumber.length > 0 && !isValidPAN && (
          <p className="text-xs text-red-500 mt-1">Format: 5 letters + 4 digits + 1 letter</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          PAN Card Image{" "}
          <span className="text-zinc-400 font-normal">(optional but recommended)</span>
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="hidden"
          onChange={handleFileChange}
        />
        {cardImage ? (
          <div className="relative border border-zinc-300 dark:border-zinc-700 rounded-lg overflow-hidden">
            <img src={cardImage} alt="PAN Card" className="w-full max-h-48 object-contain" />
            <button
              type="button"
              onClick={() => { setCardImage(null); setCardFile(null); }}
              className="absolute top-2 right-2 w-6 h-6 bg-black/60 text-white text-xs rounded-full"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg p-6 text-center hover:border-zinc-400 cursor-pointer transition-colors"
          >
            <div className="text-3xl mb-2">🪪</div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Click to upload a photo of your PAN card
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              OCR will extract and verify the name on your card
            </p>
          </button>
        )}
      </div>

      {result && (
        <div
          className={`p-4 rounded-lg text-sm ${
            result.status === "VERIFIED"
              ? "bg-green-50 dark:bg-green-950 border border-green-300 dark:border-green-700 text-green-800 dark:text-green-200"
              : result.status === "MISMATCH"
              ? "bg-yellow-50 dark:bg-yellow-950 border border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200"
              : "bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200"
          }`}
        >
          {result.status === "VERIFIED" ? (
            <p className="font-medium">
              ✓ PAN verified — Number: {result.data?.panNumber}
            </p>
          ) : result.status === "MISMATCH" ? (
            <p className="font-medium">
              ⚠ Name on PAN card does not match Aadhaar. Application flagged for review.
            </p>
          ) : (
            <p className="font-medium">{result.error ?? "Verification failed."}</p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!isValidPAN || loading}
        className="w-full py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity disabled:opacity-40"
      >
        {loading ? "Verifying..." : "Verify PAN"}
      </button>
    </div>
  );
}
