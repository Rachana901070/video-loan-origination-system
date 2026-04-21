"use client";

interface RetryBannerProps {
  retryCount: number;
  maxRetries: number;
  canRetry: boolean;
  onRetry?: () => void;
}

export default function RetryBanner({
  retryCount,
  maxRetries,
  canRetry,
  onRetry,
}: RetryBannerProps) {
  const remaining = maxRetries - retryCount;

  if (retryCount === 0) return null;

  return (
    <div
      className={`mb-4 p-4 rounded-lg border ${
        remaining === 0
          ? "bg-red-50 dark:bg-red-950 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200"
          : "bg-yellow-50 dark:bg-yellow-950 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200"
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium text-sm">
            {remaining === 0
              ? "Maximum retries reached. Your application has been flagged for manual review."
              : `${remaining} retry${remaining === 1 ? "" : "s"} remaining out of ${maxRetries}.`}
          </p>
          <p className="text-xs mt-1 opacity-80">
            Video call attempts: {retryCount} / {maxRetries}
          </p>
        </div>
        {canRetry && onRetry && (
          <button
            onClick={onRetry}
            className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black text-sm rounded-lg font-medium hover:opacity-80 transition-opacity"
          >
            Retry Video Call
          </button>
        )}
      </div>
    </div>
  );
}
