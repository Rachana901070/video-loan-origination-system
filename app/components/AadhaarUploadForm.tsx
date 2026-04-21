"use client";

import { useState, useRef } from "react";

interface AadhaarResult {
  success: boolean;
  status: string;
  data?: { name?: string; aadhaarNumber?: string };
  error?: string;
  mismatchDetected?: boolean;
}

export default function AadhaarUploadForm({
  sessionId,
  onVerified,
}: {
  sessionId: string;
  onVerified: (data: AadhaarResult["data"]) => void;
}) {
  const [shareCode, setShareCode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AadhaarResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || shareCode.length !== 8) return;
    setLoading(true);
    setResult(null);

    try {
      const fd = new FormData();
      fd.append("documentType", "AADHAAR_XML");
      fd.append("file", file);
      fd.append("shareCode", shareCode.toUpperCase());

      const res = await fetch(`/api/kyc/${sessionId}`, {
        method: "POST",
        body: fd,
      });

      const data: AadhaarResult = await res.json();
      setResult(data);

      if (data.success || data.status === "VERIFIED") {
        onVerified(data.data);
      }
    } catch {
      setResult({ success: false, status: "ERROR", error: "Upload failed. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && (dropped.type === "text/xml" || dropped.name.endsWith(".xml"))) {
      setFile(dropped);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          eAadhaar XML File
        </label>
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            dragOver
              ? "border-black dark:border-white bg-zinc-50 dark:bg-zinc-800"
              : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xml,text/xml"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <div className="text-3xl mb-2">📄</div>
          {file ? (
            <p className="text-sm font-medium text-black dark:text-white">{file.name}</p>
          ) : (
            <>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Drag and drop your eAadhaar XML file here, or click to browse
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Download from uidai.gov.in &rarr; My Aadhaar &rarr; Download Aadhaar
              </p>
            </>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
          Aadhaar Share Code (8 characters)
        </label>
        <input
          type="text"
          maxLength={8}
          placeholder="e.g. XXXX1234"
          value={shareCode}
          onChange={(e) => setShareCode(e.target.value.toUpperCase())}
          className="w-full px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white font-mono text-lg tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
        <p className="text-xs text-zinc-500 mt-1">
          Found in your eAadhaar PDF under &quot;Share Code&quot;
        </p>
      </div>

      {result && (
        <div
          className={`p-4 rounded-lg text-sm ${
            result.success || result.status === "VERIFIED"
              ? "bg-green-50 dark:bg-green-950 border border-green-300 dark:border-green-700 text-green-800 dark:text-green-200"
              : "bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200"
          }`}
        >
          {result.success || result.status === "VERIFIED" ? (
            <p className="font-medium">
              ✓ Aadhaar verified — Name: {result.data?.name ?? "—"}
            </p>
          ) : (
            <p className="font-medium">{result.error ?? "Verification failed."}</p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!file || shareCode.length !== 8 || loading}
        className="w-full py-3 bg-black dark:bg-white text-white dark:text-black rounded-lg font-semibold hover:opacity-80 transition-opacity disabled:opacity-40"
      >
        {loading ? "Verifying..." : "Upload & Verify Aadhaar"}
      </button>
    </div>
  );
}
