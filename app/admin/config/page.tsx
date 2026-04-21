"use client";

import { useState, useEffect } from "react";

interface ConfigValue {
  key: string;
  value: Record<string, unknown>;
  updatedAt: string;
}

export default function AdminConfigPage() {
  const [configs, setConfigs] = useState<ConfigValue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      const res = await fetch("/api/admin/config");
      const data = await res.json();
      if (Array.isArray(data)) {
        setConfigs(data);
      }
    } catch (err) {
      console.error("Error fetching configs:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelect = (config: ConfigValue) => {
    setSelectedKey(config.key);
    setEditValue(JSON.stringify(config.value, null, 2));
    setMessage(null);
  };

  const handleSave = async () => {
    if (!selectedKey) return;
    setIsSaving(true);
    setMessage(null);

    try {
      const value = JSON.parse(editValue);
      const res = await fetch(`/api/admin/config/${selectedKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      const data = await res.json();
      if (data.error) {
        setMessage({ type: "error", text: data.error });
      } else {
        setMessage({ type: "success", text: "Configuration saved successfully" });
        fetchConfigs();
      }
    } catch (err) {
      setMessage({ type: "error", text: "Invalid JSON format" });
    } finally {
      setIsSaving(false);
    }
  };

  const getConfigLabel = (key: string): string => {
    const labels: Record<string, string> = {
      eligibility_rules: "Eligibility Rules",
      offer_rules: "Offer Rules",
      rate_tiers: "Interest Rate Tiers",
      notification_settings: "Notification Settings",
      video_settings: "Video Settings",
    };
    return labels[key] || key;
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
        <h2 className="text-2xl font-bold text-black dark:text-white mb-2">Configuration</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Manage loan parameters, rate tiers, and eligibility rules. Changes take effect immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <h3 className="font-medium mb-4">Configuration Keys</h3>
            {configs.length === 0 ? (
              <p className="text-zinc-500 text-sm">No configuration found.</p>
            ) : (
              <div className="space-y-2">
                {configs.map((config) => (
                  <button
                    key={config.key}
                    onClick={() => handleSelect(config)}
                    className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${
                      selectedKey === config.key
                        ? "bg-zinc-100 dark:bg-zinc-800 border border-zinc-900 dark:border-zinc-500"
                        : "bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                    }`}
                  >
                    <span className="font-medium">{getConfigLabel(config.key)}</span>
                    <span className="block text-xs text-zinc-400 font-mono mt-1">{config.key}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedKey ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">{getConfigLabel(selectedKey)}</h3>
                <span className="text-xs text-zinc-400 font-mono">{selectedKey}</span>
              </div>

              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full h-96 p-4 font-mono text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg resize-none"
                spellCheck={false}
              />

              {message && (
                <div
                  className={`p-3 rounded-lg text-sm ${
                    message.type === "success"
                      ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
                      : "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
                  }`}
                >
                  {message.text}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 py-3 bg-zinc-900 text-white rounded-lg font-medium disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Save Configuration"}
                </button>
                <button
                  onClick={() => {
                    setEditValue("");
                    setSelectedKey(null);
                    setMessage(null);
                  }}
                  className="px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg"
                >
                  Cancel
                </button>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700">
                <p className="text-xs text-zinc-500">
                  Last updated:{" "}
                  {configs.find((c) => c.key === selectedKey)?.updatedAt
                    ? new Date(
                        configs.find((c) => c.key === selectedKey)!.updatedAt
                      ).toLocaleString()
                    : "Never"}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-center">
              <p className="text-zinc-500 dark:text-zinc-400">
                Select a configuration key to edit
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}