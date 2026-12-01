import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Loader2 } from 'lucide-react';
import VideoGrid from '../components/meeting/VideoGrid';
import ControlsBar from '../components/meeting/ControlsBar';
import ChatPanel from '../components/meeting/ChatPanel';
import ParticipantList from '../components/meeting/ParticipantList';
import MeetingInfoModal from '../components/meeting/MeetingInfoModal';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import meetingService from '../services/meetingService';
import useWebRTC from '../hooks/useWebRTC';
import useChat from '../hooks/useChat';

export default function MeetingRoomPage() {
  const { id: meetingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Meeting Metadata
  const [meeting, setMeeting] = useState(null);
  const [loadingMeeting, setLoadingMeeting] = useState(true);
  const [roomError, setRoomError] = useState('');

  // Real WebRTC & Screen Sharing Hook
  const {
    localStream,
    peers,
    peerConnections,
    isMuted,
    isVideoOff,
    permissionError,
    screenStream,
    isScreenSharing,
    screenPresenter,
    toggleAudio,
    toggleVideo,
    toggleScreenShare,
    stopScreenShare,
    leaveMeeting,
  } = useWebRTC({ roomId: meetingId, user });

  // Socket connection
  const { socket } = useSocket();

  // UI Panels & Modals
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [pinnedPeerId, setPinnedPeerId] = useState(null);

  // Real-time chat via Socket.io + REST history
  const { messages, unreadCount, sendMessage, isLoadingHistory } = useChat({
    roomId: meetingId,
    user,
    socket,
    isChatOpen,
  });

  // 1. Fetch & Join Meeting from Database
  useEffect(() => {
    let mounted = true;

    async function initRoom() {
      try {
        setLoadingMeeting(true);
        const data = await meetingService.joinMeeting(meetingId);
        if (mounted) {
          setMeeting(data.meeting);
          setLoadingMeeting(false);
        }
      } catch (err) {
        if (mounted) {
          setRoomError(err.response?.data?.message || 'Could not connect to meeting room.');
          setLoadingMeeting(false);
        }
      }
    }

    initRoom();
    return () => {
      mounted = false;
    };
  }, [meetingId]);

  // handleSendMessage delegates to real Socket.io via useChat
  const handleSendMessage = (text) => {
    sendMessage(text);
  };

  // Leave Call
  const handleLeaveMeeting = () => {
    leaveMeeting();
    navigate('/dashboard');
  };

  // Host Action: End Meeting for Everyone
  const handleEndMeeting = async () => {
    try {
      await meetingService.endMeeting(meetingId);
    } catch (err) {
      console.warn('End meeting note:', err.message);
    }
    handleLeaveMeeting();
  };

  const isHost = meeting?.host?._id === user?._id || meeting?.host === user?._id;

  // Unified list of participants for People panel
  const allParticipants = [
    {
      id: user?._id || 'usr_local',
      name: user?.name || 'You',
      isLocal: true,
      isHost: isHost,
      isMuted: isMuted,
      isVideoOff: isVideoOff,
    },
    ...peers.map((p) => ({
      id: p.id || p.socketId,
      name: p.name,
      isLocal: false,
      isHost: false,
      isMuted: p.isMuted,
      isVideoOff: p.isVideoOff,
    })),
  ];

  if (loadingMeeting) {
    return (
      <div className="h-screen w-screen bg-meetDark-bg text-gray-100 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-brand-500 animate-spin mb-4" />
        <h2 className="text-lg font-semibold">Connecting to {meetingId}...</h2>
        <p className="text-xs text-gray-400 mt-1">Establishing encrypted WebRTC peer connection</p>
      </div>
    );
  }

  if (roomError) {
    return (
      <div className="h-screen w-screen bg-meetDark-bg text-gray-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-950/60 text-rose-400 border border-rose-800 flex items-center justify-center mb-4">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-gray-100">Unable to Join Call</h2>
        <p className="text-sm text-gray-400 max-w-md mt-2">{roomError}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-6 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-meetDark-bg text-gray-100 flex flex-col overflow-hidden select-none">
      {/* Top Bar */}
      <header className="h-14 bg-meetDark-surface/80 border-b border-meetDark-border px-4 sm:px-6 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          <button
            onClick={handleLeaveMeeting}
            className="p-1.5 rounded-xl hover:bg-meetDark-tile text-gray-400 hover:text-white transition-colors"
            title="Back to dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center space-x-2">
            <span className="font-bold text-sm text-gray-200 truncate max-w-[150px] sm:max-w-xs">
              {meeting?.title || 'ConnectMeet Conference'}
            </span>
            <span className="text-gray-500 text-xs">|</span>
            <span className="font-mono text-xs text-brand-400 bg-brand-950/60 border border-brand-800/60 px-2 py-0.5 rounded-md">
              {meetingId}
            </span>
          </div>
        </div>

        {permissionError && (
          <div className="hidden sm:flex items-center space-x-2 text-xs text-amber-400 bg-amber-950/40 border border-amber-800/50 px-3 py-1 rounded-xl">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span className="truncate max-w-sm">{permissionError}</span>
          </div>
        )}

        <div className="flex items-center space-x-2">
          {isHost && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Host
            </span>
          )}
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse"></span>
            WebRTC Live ({peers.length + 1})
          </span>
        </div>
      </header>

      {/* Main Video Viewport & Side Panels */}
      <div className="flex-1 flex overflow-hidden relative">
        <main className="flex-1 h-full overflow-hidden bg-meetDark-bg flex flex-col">
          <VideoGrid
            localStream={localStream}
            localUser={user}
            isMuted={isMuted}
            isVideoOff={isVideoOff}
            peers={peers}
            screenStream={screenStream}
            isLocalScreenSharing={isScreenSharing}
            screenPresenter={screenPresenter}
            onStopScreenShare={stopScreenShare}
            pinnedPeerId={pinnedPeerId}
            onTogglePin={(id) => setPinnedPeerId(pinnedPeerId === id ? null : id)}
          />
        </main>

        {/* In-Meeting Chat Drawer */}
        <ChatPanel
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          messages={messages}
          onSendMessage={handleSendMessage}
          currentUserId={user?._id || 'usr_local'}
        />

        {/* Participant List Drawer */}
        <ParticipantList
          isOpen={isParticipantsOpen}
          onClose={() => setIsParticipantsOpen(false)}
          participants={allParticipants}
          hostId={meeting?.host?._id || meeting?.host}
          currentUserId={user?._id || 'usr_local'}
        />
      </div>

      {/* Controls Bar */}
      <ControlsBar
        isMuted={isMuted}
        isVideoOff={isVideoOff}
        isScreenSharing={isScreenSharing}
        isChatOpen={isChatOpen}
        isParticipantsOpen={isParticipantsOpen}
        isInfoOpen={isInfoOpen}
        unreadCount={unreadCount}
        participantCount={allParticipants.length}
        onToggleMic={toggleAudio}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={toggleScreenShare}
        onToggleChat={() => {
          setIsChatOpen(!isChatOpen);
          if (isParticipantsOpen) setIsParticipantsOpen(false);
        }}
        onToggleParticipants={() => {
          setIsParticipantsOpen(!isParticipantsOpen);
          if (isChatOpen) setIsChatOpen(false);
        }}
        onToggleInfo={() => setIsInfoOpen(!isInfoOpen)}
        onLeaveMeeting={isHost ? handleEndMeeting : handleLeaveMeeting}
      />

      {/* Meeting Info Modal */}
      <MeetingInfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
        meetingId={meetingId}
        title={meeting?.title || 'ConnectMeet Conference'}
      />
    </div>
  );
}
