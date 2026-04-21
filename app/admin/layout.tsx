export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-lg font-semibold text-black dark:text-white">Admin Portal</h1>
          <nav className="flex gap-6 text-sm">
            <a href="/admin" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">
              Dashboard
            </a>
            <a href="/admin/review" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">
              Review Queue
            </a>
            <a href="/admin/config" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">
              Configuration
            </a>
            <a href="/admin/users" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">
              Users
            </a>
            <a href="/admin/audit" className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-400 hover:text-black dark:hover:text-white">
              Audit Log
            </a>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto p-6">{children}</main>
    </div>
  );
}
