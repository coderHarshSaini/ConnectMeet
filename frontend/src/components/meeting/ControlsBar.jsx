import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  MessageSquare,
  Users,
  PhoneOff,
  Info,
  MoreVertical,
  Settings,
} from 'lucide-react';

export default function ControlsBar({
  isMuted = false,
  isVideoOff = false,
  isScreenSharing = false,
  isChatOpen = false,
  isParticipantsOpen = false,
  isInfoOpen = false,
  unreadCount = 0,
  participantCount = 1,
  onToggleMic,
  onToggleVideo,
  onToggleScreenShare,
  onToggleChat,
  onToggleParticipants,
  onToggleInfo,
  onLeaveMeeting,
}) {
  return (
    <footer className="h-20 bg-meetDark-surface/95 backdrop-blur-lg border-t border-meetDark-border px-4 sm:px-8 flex items-center justify-between text-white transition-all select-none">
      {/* Left: Meeting Time & Info */}
      <div className="hidden md:flex items-center space-x-3">
        <button
          onClick={onToggleInfo}
          className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
            isInfoOpen
              ? 'bg-brand-600/20 border-brand-500 text-brand-300'
              : 'border-meetDark-border text-gray-300 hover:bg-meetDark-tile'
          }`}
          title="Meeting details"
        >
          <Info className="w-4 h-4" />
          <span>Meeting details</span>
        </button>
      </div>

      {/* Center: Main Media Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3 mx-auto md:mx-0">
        {/* Mic Toggle */}
        <button
          onClick={onToggleMic}
          className={`p-3.5 rounded-2xl transition-all shadow-md ${
            isMuted
              ? 'bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-500/20'
              : 'bg-meetDark-tile hover:bg-gray-700 text-white border border-meetDark-border'
          }`}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-emerald-400" />}
        </button>

        {/* Camera Toggle */}
        <button
          onClick={onToggleVideo}
          className={`p-3.5 rounded-2xl transition-all shadow-md ${
            isVideoOff
              ? 'bg-rose-600 hover:bg-rose-700 text-white ring-4 ring-rose-500/20'
              : 'bg-meetDark-tile hover:bg-gray-700 text-white border border-meetDark-border'
          }`}
          title={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
        >
          {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5 text-emerald-400" />}
        </button>

        {/* Screen Share Toggle */}
        <button
          onClick={onToggleScreenShare}
          className={`p-3.5 rounded-2xl transition-all shadow-md ${
            isScreenSharing
              ? 'bg-brand-600 hover:bg-brand-700 text-white ring-4 ring-brand-500/20'
              : 'bg-meetDark-tile hover:bg-gray-700 text-white border border-meetDark-border'
          }`}
          title={isScreenSharing ? 'Stop screen sharing' : 'Share entire screen or window'}
        >
          {isScreenSharing ? <MonitorOff className="w-5 h-5 text-amber-300" /> : <MonitorUp className="w-5 h-5" />}
        </button>

        {/* Leave Meeting (Red Button) */}
        <button
          onClick={onLeaveMeeting}
          className="px-5 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-medium flex items-center space-x-2 shadow-lg shadow-rose-600/30 transition-all hover:scale-105 active:scale-95"
          title="Leave call"
        >
          <PhoneOff className="w-5 h-5" />
          <span className="hidden sm:inline text-sm font-semibold">Leave</span>
        </button>
      </div>

      {/* Right: Side Panel Controls (Chat & Participants) */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Participants Panel Button */}
        <button
          onClick={onToggleParticipants}
          className={`relative p-3 rounded-2xl border transition-colors ${
            isParticipantsOpen
              ? 'bg-brand-600 border-brand-500 text-white'
              : 'bg-meetDark-tile border-meetDark-border text-gray-300 hover:bg-gray-700'
          }`}
          title="Show participants"
        >
          <Users className="w-5 h-5" />
          {participantCount > 0 && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-brand-500 text-white border-2 border-meetDark-surface">
              {participantCount}
            </span>
          )}
        </button>

        {/* In-Meeting Chat Button */}
        <button
          onClick={onToggleChat}
          className={`relative p-3 rounded-2xl border transition-colors ${
            isChatOpen
              ? 'bg-brand-600 border-brand-500 text-white'
              : 'bg-meetDark-tile border-meetDark-border text-gray-300 hover:bg-gray-700'
          }`}
          title="In-meeting chat"
        >
          <MessageSquare className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-500 text-white animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>
    </footer>
  );
}

