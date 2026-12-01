import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Search,
  Calendar,
  Users,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import meetingService from '../services/meetingService';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [meetingHistory, setMeetingHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      try {
        setLoading(true);
        const data = await meetingService.getUserMeetings();
        setMeetingHistory(data.recent || []);
      } catch (err) {
        console.warn('Failed to load meeting history:', err.message);
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, []);

  const calculateDuration = (startedAt, endedAt) => {
    if (!startedAt || !endedAt) return 'Quick session';
    const diffMs = new Date(endedAt) - new Date(startedAt);
    const mins = Math.round(diffMs / 60000);
    return mins <= 0 ? '< 1 min' : `${mins} mins`;
  };

  const filteredHistory = meetingHistory.filter((m) => {
    const matchesSearch =
      (m.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.meetingId || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 dark:bg-meetDark-bg dark:text-gray-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-200 dark:border-meetDark-border gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 mb-1">
              <History className="w-4 h-4" />
              <span>Call Records</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Meeting History</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Review your past video calls, durations, and attendee statistics.
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title or ID..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border rounded-xl text-xs placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-auto px-3 py-2.5 bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* History List Table / Cards */}
        <div className="mt-8 space-y-3">
          {loading ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border text-gray-500">
              <Loader2 className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-2" />
              <p className="text-sm font-medium">Loading call history...</p>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border">
              <History className="w-12 h-12 text-gray-400 mx-auto mb-3 stroke-1" />
              <p className="text-base font-semibold">No past meetings found</p>
              <p className="text-xs text-gray-500 mt-1">
                Completed or cancelled meetings will appear here automatically.
              </p>
            </div>
          ) : (
            filteredHistory.map((item) => {
              const dateDisplay = item.endedAt
                ? new Date(item.endedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : item.startedAt
                ? new Date(item.startedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : new Date(item.createdAt).toLocaleDateString();

              const durationDisplay = calculateDuration(item.startedAt, item.endedAt);
              const participantCount = item.participants ? item.participants.length : 1;

              return (
                <div
                  key={item._id || item.meetingId}
                  className="p-5 rounded-2xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-900/60 px-2 py-0.5 rounded">
                        {item.meetingId}
                      </span>
                      <span
                        className={`inline-flex items-center space-x-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          item.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                        }`}
                      >
                        {item.status === 'completed' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{item.status}</span>
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">{item.title}</h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-1">
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{dateDisplay}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{durationDisplay}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{participantCount} attendee{participantCount !== 1 ? 's' : ''}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <button
                      onClick={() => navigate(`/meeting/${item.meetingId}`)}
                      className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-meetDark-tile hover:bg-brand-600 hover:text-white dark:hover:bg-brand-600 text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors flex items-center space-x-1.5"
                    >
                      <span>Re-open Room</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
