import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Video,
  Plus,
  Copy,
  Check,
  ExternalLink,
  Shield,
  Sparkles,
  Loader2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import { useAuth } from '../context/AuthContext';
import meetingService from '../services/meetingService';

export default function SchedulePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [time, setTime] = useState('14:00');
  const [duration, setDuration] = useState('45');
  const [allowChat, setAllowChat] = useState(true);
  const [allowScreenShare, setAllowScreenShare] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  const [scheduledList, setScheduledList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch user's scheduled/upcoming meetings from backend
  const fetchScheduledMeetings = async () => {
    try {
      setLoading(true);
      const data = await meetingService.getUserMeetings();
      // Filter upcoming meetings that are scheduled
      const scheduled = (data.upcoming || []).filter(
        (m) => m.status === 'scheduled' || m.status === 'active'
      );
      setScheduledList(scheduled);
    } catch (err) {
      console.warn('Failed to load scheduled meetings:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScheduledMeetings();
  }, []);

  const handleSchedule = async (e) => {
    e.preventDefault();
    setActionError('');
    setSuccessMsg('');
    if (!title.trim()) return;

    try {
      setSubmitting(true);
      const scheduledDateTime = new Date(`${date}T${time}:00`);

      const res = await meetingService.scheduleMeeting({
        title: title.trim(),
        description: description.trim(),
        scheduledAt: scheduledDateTime.toISOString(),
        allowChat,
        allowScreenShare,
      });

      if (res.meeting) {
        setScheduledList((prev) => [res.meeting, ...prev]);
        setSuccessMsg(`Meeting "${res.meeting.title}" scheduled! ID: ${res.meeting.meetingId}`);
        setTitle('');
        setDescription('');
      }
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || 'Failed to schedule meeting.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelMeeting = async (meetingId) => {
    if (!window.confirm('Are you sure you want to cancel this scheduled meeting?')) return;
    try {
      await meetingService.cancelMeeting(meetingId);
      setScheduledList((prev) => prev.filter((m) => m.meetingId !== meetingId));
      setSuccessMsg('Meeting cancelled successfully');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not cancel meeting');
    }
  };

  const handleCopy = (id) => {
    const url = `${window.location.origin}/meeting/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 dark:bg-meetDark-bg dark:text-gray-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="mb-8">
          <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 mb-1">
            <Calendar className="w-4 h-4" />
            <span>Meeting Management</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Schedule a Meeting</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Set up future video calls with custom settings and shareable invitation links.
          </p>
        </div>

        {actionError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 flex items-center space-x-3 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 flex items-center space-x-3 text-sm">
            <Check className="w-5 h-5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Scheduling Form */}
          <div className="lg:col-span-5 bg-white dark:bg-meetDark-surface p-6 sm:p-8 rounded-3xl border border-gray-200 dark:border-meetDark-border shadow-sm">
            <h2 className="text-lg font-bold mb-4 flex items-center space-x-2">
              <Plus className="w-5 h-5 text-brand-500" />
              <span>Create Schedule</span>
            </h2>

            <form onSubmit={handleSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Meeting Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly Team Sync"
                  className="mt-1 block w-full px-4 py-2.5 bg-gray-50 dark:bg-meetDark-tile border border-gray-200 dark:border-meetDark-border rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional agenda or meeting notes"
                  className="mt-1 block w-full px-4 py-2 bg-gray-50 dark:bg-meetDark-tile border border-gray-200 dark:border-meetDark-border rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 bg-gray-50 dark:bg-meetDark-tile border border-gray-200 dark:border-meetDark-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    Time
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 bg-gray-50 dark:bg-meetDark-tile border border-gray-200 dark:border-meetDark-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Estimated Duration
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mt-1 block w-full px-3 py-2.5 bg-gray-50 dark:bg-meetDark-tile border border-gray-200 dark:border-meetDark-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                  <option value="90">90 minutes</option>
                </select>
              </div>

              <div className="pt-2 space-y-2">
                <label className="flex items-center space-x-2.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowChat}
                    onChange={(e) => setAllowChat(e.target.checked)}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span>Allow in-meeting real-time chat</span>
                </label>

                <label className="flex items-center space-x-2.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowScreenShare}
                    onChange={(e) => setAllowScreenShare(e.target.checked)}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span>Allow participants to share screens</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-4 py-3 px-4 rounded-xl font-semibold text-sm text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 shadow-md shadow-brand-500/20 transition-all flex items-center justify-center space-x-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Scheduling...</span>
                  </>
                ) : (
                  <span>Schedule Meeting</span>
                )}
              </button>
            </form>
          </div>

          {/* Scheduled Meetings List */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-lg font-bold flex items-center space-x-2">
              <Clock className="w-5 h-5 text-brand-500" />
              <span>Upcoming Scheduled Calls ({scheduledList.length})</span>
            </h2>

            {loading ? (
              <div className="p-12 text-center rounded-3xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border text-gray-500">
                <Loader2 className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-2" />
                <p className="text-sm font-medium">Loading scheduled calls...</p>
              </div>
            ) : scheduledList.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border text-gray-500">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3 stroke-1" />
                <p className="text-base font-semibold">No scheduled meetings yet</p>
                <p className="text-xs text-gray-400 mt-1">Fill out the form on the left to schedule your first meeting.</p>
              </div>
            ) : (
              scheduledList.map((m) => {
                const meetingDate = m.scheduledAt ? new Date(m.scheduledAt) : null;
                const isHost = m.host?._id === user?._id || m.host === user?._id;

                return (
                  <div
                    key={m._id || m.meetingId}
                    className="p-5 rounded-2xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-900/60">
                          {meetingDate
                            ? `${meetingDate.toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })} • ${meetingDate.toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : 'Scheduled'}
                        </span>
                        <span className="font-mono text-xs text-gray-500 bg-gray-100 dark:bg-meetDark-tile px-2 py-0.5 rounded">
                          {m.meetingId}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg mt-3 text-gray-900 dark:text-gray-100">{m.title}</h3>
                      {m.description && (
                        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">{m.description}</p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-gray-100 dark:border-meetDark-border flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => handleCopy(m.meetingId)}
                          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400"
                        >
                          {copiedId === m.meetingId ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          <span>{copiedId === m.meetingId ? 'Copied Invitation Link' : 'Copy Invitation'}</span>
                        </button>

                        {isHost && (
                          <button
                            onClick={() => handleCancelMeeting(m.meetingId)}
                            className="inline-flex items-center space-x-1 text-xs text-rose-500 hover:text-rose-600"
                            title="Cancel meeting"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => navigate(`/meeting/${m.meetingId}`)}
                        className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors flex items-center space-x-1.5"
                      >
                        <span>Start Call</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
