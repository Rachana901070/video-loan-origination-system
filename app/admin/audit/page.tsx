"use client";

import { useState, useEffect } from "react";

interface AuditEvent {
  eventId: string;
  sessionId: string | null;
  eventType: string;
  actor: string;
  payload: string | null;
  timestamp: string;
  session: { sessionId: string; borrowerPhone: string | null } | null;
}

export default function AdminAuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    sessionId: "",
    eventType: "",
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    fetchEvents();
  }, [page]);

  const fetchEvents = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: "20" });
      if (filters.sessionId) params.append("sessionId", filters.sessionId);
      if (filters.eventType) params.append("eventType", filters.eventType);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const res = await fetch(`/api/admin/audit?${params}`);
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
        setTotal(data.total || 0);
      }
    } catch (err) {
      console.error("Error fetching audit:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = () => {
    setPage(1);
    fetchEvents();
  };

  const handleExport = async (format: "csv") => {
    const params = new URLSearchParams({ export: format, limit: "10000" });
    if (filters.sessionId) params.append("sessionId", filters.sessionId);
    if (filters.eventType) params.append("eventType", filters.eventType);
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);

    window.open(`/api/admin/audit?${params}`, "_blank");
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-black dark:text-white mb-2">Audit Log</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Searchable, filterable event history for compliance and forensic analysis.
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Session ID</label>
            <input
              type="text"
              value={filters.sessionId}
              onChange={(e) => setFilters({ ...filters, sessionId: e.target.value })}
              placeholder="Search..."
              className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">Event Type</label>
            <input
              type="text"
              value={filters.eventType}
              onChange={(e) => setFilters({ ...filters, eventType: e.target.value })}
              placeholder="Search..."
              className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">From Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-500 mb-1">To Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={handleSearch}
              className="flex-1 px-4 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium"
            >
              Search
            </button>
            <button
              onClick={() => handleExport("csv")}
              className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm"
            >
              Export
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-50 dark:bg-zinc-800">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">Timestamp</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">Session</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">Event</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">Actor</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-zinc-500">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-zinc-900 mx-auto" />
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                    No events found
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.eventId} className="hover:bg-zinc-50 dark:hover:bg-zinc-800">
                    <td className="px-4 py-3 text-sm text-zinc-500 whitespace-nowrap">
                      {new Date(event.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono">
                      {event.sessionId?.slice(0, 8) || "-"}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {event.eventType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-500">{event.actor}</td>
                    <td className="px-4 py-3 text-sm text-zinc-500 max-w-xs truncate">
                      {event.payload ? JSON.stringify(JSON.parse(event.payload)) : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
            <span className="text-sm text-zinc-500">
              Showing {(page - 1) * 20 + 1}-{Math.min(page * 20, total)} of {total}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 border border-zinc-300 dark:border-zinc-700 rounded text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1 border border-zinc-300 dark:border-zinc-700 rounded text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}