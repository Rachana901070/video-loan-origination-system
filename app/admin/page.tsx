"use client";

import { useState, useEffect } from "react";

interface DashboardStats {
  activeSessions: number;
  pendingReview: number;
  approvedToday: number;
  rejectedToday: number;
  completedToday: number;
  totalDisbursed: number;
}

interface RecentActivity {
  sessionId: string | null;
  eventType: string;
  actor: string;
  timestamp: Date;
  payload: string | null;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<RecentActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await fetch("/api/admin/dashboard");
      const data = await res.json();
      if (data.stats) {
        setStats(data.stats);
      }
      if (data.activity) {
        setActivity(data.activity);
      }
    } catch (err) {
      console.error("Error fetching dashboard:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatEventType = (eventType: string): string => {
    return eventType.replace(/_/g, " ");
  };

  const formatTimeAgo = (timestamp: Date): string => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now.getTime() - time.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-black dark:text-white mb-2">Dashboard</h2>
        <p className="text-zinc-600 dark:text-zinc-400">Overview of the loan origination system.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Active Sessions</p>
          <p className="text-3xl font-bold text-blue-600">{stats?.activeSessions ?? 0}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Pending Review</p>
          <p className="text-3xl font-bold text-yellow-600">{stats?.pendingReview ?? 0}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Decisions Today</p>
          <div className="flex gap-4">
            <span className="text-green-600 font-semibold">+{stats?.approvedToday ?? 0}</span>
            <span className="text-red-600 font-semibold">-{stats?.rejectedToday ?? 0}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Completed Today</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{stats?.completedToday ?? 0}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">Total Disbursed</p>
          <p className="text-2xl font-bold text-green-600">
            ₹{((stats?.totalDisbursed ?? 0) / 100000).toFixed(1)}L
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-black dark:text-white mb-4">Recent Activity</h3>
        {activity.length === 0 ? (
          <p className="text-zinc-500 dark:text-zinc-400 text-sm">No recent activity.</p>
        ) : (
          <div className="space-y-3">
            {activity.map((event, idx) => (
              <div key={idx} className="flex justify-between items-start text-sm">
                <div className="flex-1">
                  <span className="font-medium capitalize">
                    {formatEventType(event.eventType)}
                  </span>
                  {event.sessionId && (
                    <span className="text-zinc-400 ml-2 font-mono text-xs">
                      {event.sessionId.slice(0, 8)}...
                    </span>
                  )}
                </div>
                <span className="text-zinc-400 text-xs whitespace-nowrap">
                  {formatTimeAgo(event.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}