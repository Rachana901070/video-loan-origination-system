export default function BlockedPage(_props: {
  searchParams: Promise<{ reason?: string; reset?: string }>;
}) {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black p-6 flex items-center justify-center">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">🚫</span>
        </div>
        <h1 className="text-xl font-bold text-black dark:text-white mb-2">
          Session Restricted
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm mb-4">
          Too many attempts have been made from this phone number. Please wait
          before trying again, or contact support.
        </p>
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          If you believe this is an error, please reach out to our support team.
        </p>
      </div>
    </div>
  );
}
