import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-black p-6">
      <div className="max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-black dark:text-white mb-4">
          Video Loan Origination
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 mb-8">
          Apply for a personal loan through a secure video KYC process.
        </p>
        <Link
          href="/admin"
          className="inline-block px-6 py-3 bg-black text-white dark:bg-white dark:text-black rounded-full font-medium hover:opacity-80 transition-opacity"
        >
          Admin Dashboard
        </Link>
      </div>
    </div>
  );
}
