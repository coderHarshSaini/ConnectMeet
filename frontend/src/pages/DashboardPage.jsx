import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Video,
  Plus,
  Keyboard,
  Calendar,
  Clock,
  ArrowRight,
  Copy,
  Check,
  Users,
  AlertCircle,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import { useAuth } from '../context/AuthContext';
import meetingService from '../services/meetingService';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meetingCode, setMeetingCode] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [upcomingMeetings, setUpcomingMeetings] = useState([]);
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [loadingAction, setLoadingAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Real-time clock update
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch real user meetings from backend
  useEffect(() => {
    async function loadMeetings() {
      try {
        const data = await meetingService.getUserMeetings();
        if (data.upcoming) setUpcomingMeetings(data.upcoming);
        if (data.recent) setRecentMeetings(data.recent);
      } catch (err) {
        console.warn('Could not load user meetings from server:', err.message);
      }
    }
    loadMeetings();
  }, []);

  // Create real Instant Meeting
  const handleInstantMeeting = async () => {
    setErrorMsg('');
    setLoadingAction(true);
    try {
      const data = await meetingService.createInstantMeeting({
        title: `${user?.name || 'My'}'s Instant Meeting`,
      });
      if (data.meeting?.meetingId) {
        navigate(`/meeting/${data.meeting.meetingId}`);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to create instant meeting.');
      setLoadingAction(false);
    }
  };

  // Join Existing Meeting
  const handleJoinMeeting = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!meetingCode.trim()) return;

    let cleanCode = meetingCode.trim();
    if (cleanCode.includes('/meeting/')) {
      cleanCode = cleanCode.split('/meeting/')[1];
    }
    cleanCode = cleanCode.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();

    setLoadingAction(true);
    try {
      // Validate meeting exists on backend
      const data = await meetingService.getMeetingById(cleanCode);
      if (data.meeting?.meetingId) {
        navigate(`/meeting/${data.meeting.meetingId}`);
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || `Meeting room "${cleanCode}" could not be found or has ended.`
      );
      setLoadingAction(false);
    }
  };

  const handleCopyLink = (id) => {
    const url = `${window.location.origin}/meeting/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 text-gray-900 dark:bg-meetDark-bg dark:text-gray-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 w-full">
        {/* Welcome & Time Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-8 border-b border-gray-200 dark:border-meetDark-border gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Good day, {user?.name || 'Explorer'} 👋
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Create an instant meeting, schedule for later, or join an ongoing call.
            </p>
          </div>

          <div className="flex items-center space-x-3 text-right">
            <div className="p-3 rounded-2xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border shadow-sm flex items-center space-x-3">
              <Clock className="w-5 h-5 text-brand-500" />
              <div>
                <p className="text-base font-bold font-mono">
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </p>
                <p className="text-[11px] text-gray-500">
                  {currentTime.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center space-x-3 text-sm text-rose-700 dark:text-rose-300 animate-in fade-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Action Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8 items-stretch">
          {/* Quick Actions Panel */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Fast & Secure
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold mt-1 tracking-tight">
                Premium Video Meetings. Free for Everyone.
              </h2>
              <p className="mt-3 text-base text-gray-600 dark:text-gray-400 max-w-xl">
                Encrypted WebRTC peer-to-peer conferencing with high-definition audio, crystal video, and seamless presentation sharing.
              </p>
            </div>

            {/* Instant Meeting & Join Controls */}
            <div className="flex flex-col sm:flex-row items-stretch gap-3 pt-2">
              <button
                onClick={handleInstantMeeting}
                disabled={loadingAction}
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 flex items-center justify-center space-x-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                <Plus className="w-5 h-5" />
                <span>{loadingAction ? 'Creating...' : 'New Meeting'}</span>
              </button>

              <form onSubmit={handleJoinMeeting} className="flex-1 flex items-center space-x-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <Keyboard className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    value={meetingCode}
                    onChange={(e) => setMeetingCode(e.target.value)}
                    placeholder="Enter a code or link (e.g. abc-defg-hij)"
                    className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border rounded-2xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!meetingCode.trim() || loadingAction}
                  className="px-5 py-3.5 rounded-2xl bg-gray-900 hover:bg-black dark:bg-meetDark-tile dark:hover:bg-gray-700 text-white font-semibold text-sm disabled:opacity-40 transition-all"
                >
                  Join
                </button>
              </form>
            </div>

            <div className="flex items-center space-x-4 pt-2">
              <Link
                to="/schedule"
                className="inline-flex items-center space-x-2 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline"
              >
                <Calendar className="w-4 h-4" />
                <span>Schedule a meeting for later</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Illustration / Visual Card */}
          <div className="lg:col-span-5 p-8 rounded-3xl bg-gradient-to-br from-brand-600/10 via-indigo-600/5 to-purple-600/10 border border-brand-500/20 dark:border-meetDark-border flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center mb-4 shadow-md shadow-brand-500/30">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold">Persistent Meetings Hub</h3>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                Every instant or scheduled meeting is indexed in MongoDB Atlas with real participant history and permission checks.
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-brand-200/50 dark:border-meetDark-border/60 relative z-10 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>Host Controls Protected</span>
              <span className="font-semibold text-brand-600 dark:text-brand-400">WebRTC Ready</span>
            </div>
          </div>
        </div>

        {/* Upcoming Meetings Section */}
        <section className="mt-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2.5">
              <Calendar className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <h2 className="text-xl font-bold">Your Active & Upcoming Meetings</h2>
            </div>
            <Link to="/schedule" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
              Schedule New &rarr;
            </Link>
          </div>

          {upcomingMeetings.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border text-gray-500">
              <Calendar className="w-10 h-10 mx-auto mb-2 text-gray-400 stroke-1" />
              <p className="text-sm font-semibold">No active or upcoming meetings</p>
              <p className="text-xs text-gray-400 mt-1">Create an instant meeting or schedule one above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingMeetings.map((m) => {
                const isHost = m.host?._id === user?._id || m.host === user?._id;
                return (
                  <div
                    key={m._id || m.meetingId}
                    className="p-5 rounded-2xl bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-900/60">
                          Status: <span className="capitalize">{m.status}</span>
                        </span>
                        {isHost && (
                          <span className="text-[11px] font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                            Host
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-lg mt-3 text-gray-900 dark:text-gray-100">{m.title}</h3>
                      <p className="text-xs font-mono text-gray-500 mt-1">ID: {m.meetingId}</p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-100 dark:border-meetDark-border flex items-center justify-between">
                      <button
                        onClick={() => handleCopyLink(m.meetingId)}
                        className="inline-flex items-center space-x-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400"
                      >
                        {copiedId === m.meetingId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === m.meetingId ? 'Copied' : 'Copy Invitation'}</span>
                      </button>

                      <button
                        onClick={() => navigate(`/meeting/${m.meetingId}`)}
                        className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors flex items-center space-x-1.5"
                      >
                        <span>Join Call</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
