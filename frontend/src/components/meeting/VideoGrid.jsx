import React from 'react';
import { MonitorUp, Shield, StopCircle } from 'lucide-react';
import VideoTile from './VideoTile';

export default function VideoGrid({
  localStream,
  localUser,
  isMuted,
  isVideoOff,
  peers = [],
  screenStream = null,
  isLocalScreenSharing = false,
  screenPresenter = null,
  onStopScreenShare,
  pinnedPeerId = null,
  onTogglePin,
}) {
  const totalCount = 1 + peers.length;

  // Determine if there is an active presentation (either local or remote)
  const isPresenting = !!(screenStream || screenPresenter);

  // If someone is presenting or a participant is pinned
  if (isPresenting || pinnedPeerId) {
    // Find remote presenter peer stream if presenter is remote
    let spotlightStream = null;
    let spotlightName = '';
    let isSpotlightLocal = false;

    if (screenStream && isLocalScreenSharing) {
      spotlightStream = screenStream;
      spotlightName = 'Your Screen (Presenting to everyone)';
      isSpotlightLocal = false;
    } else if (screenPresenter && !screenPresenter.isLocal) {
      const presenterPeer = peers.find((p) => p.socketId === screenPresenter.socketId);
      spotlightStream = presenterPeer?.stream;
      spotlightName = `${screenPresenter.name}'s Presentation`;
      isSpotlightLocal = false;
    } else if (pinnedPeerId) {
      const pinned = peers.find((p) => p.id === pinnedPeerId || p.socketId === pinnedPeerId);
      spotlightStream = pinned?.stream;
      spotlightName = pinned?.name || 'Pinned Participant';
      isSpotlightLocal = false;
    }

    return (
      <div className="w-full h-full flex flex-col lg:flex-row gap-4 p-3 sm:p-4 overflow-hidden relative">
        {/* Main Spotlight Hero Tile */}
        <div className="flex-1 h-full min-h-[300px] flex flex-col rounded-3xl overflow-hidden shadow-2xl relative bg-meetDark-surface border border-gray-700/60">
          {/* Active Presenter Banner */}
          {isPresenting && (
            <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
              <div className="flex items-center space-x-2 bg-black/70 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/10 text-white text-xs font-semibold">
                <MonitorUp className="w-4 h-4 text-brand-400 animate-pulse" />
                <span>{spotlightName}</span>
              </div>

              {isLocalScreenSharing && onStopScreenShare && (
                <button
                  onClick={onStopScreenShare}
                  className="pointer-events-auto flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-lg transition-all"
                >
                  <StopCircle className="w-4 h-4" />
                  <span>Stop Presenting</span>
                </button>
              )}
            </div>
          )}

          <div className="w-full h-full flex-1">
            <VideoTile
              stream={spotlightStream}
              name={spotlightName}
              isLocal={isSpotlightLocal}
              isMuted={true}
              isVideoOff={!spotlightStream}
            />
          </div>
        </div>

        {/* Side Strip of Participant Webcams */}
        <div className="w-full lg:w-72 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto max-h-full py-1">
          {/* Local User Webcam */}
          <div className="w-48 lg:w-full h-36 flex-shrink-0">
            <VideoTile
              stream={localStream}
              name={localUser?.name || 'You'}
              isLocal={true}
              isMuted={isMuted}
              isVideoOff={isVideoOff}
            />
          </div>

          {/* Remote Peers Webcams */}
          {peers.map((peer) => (
            <div key={peer.socketId || peer.id} className="w-48 lg:w-full h-36 flex-shrink-0">
              <VideoTile
                stream={peer.stream}
                streamVersion={peer.streamVersion}
                name={peer.name}
                isLocal={false}
                isMuted={peer.isMuted}
                isVideoOff={peer.isVideoOff}
                isPinned={peer.id === pinnedPeerId}
                onTogglePin={() => onTogglePin?.(peer.id)}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Standard Balanced Grid (when no screen presentation is active)
  const getGridClasses = () => {
    if (totalCount === 1) {
      return 'grid grid-cols-1 max-w-4xl max-h-[80vh] mx-auto w-full h-full';
    }
    if (totalCount === 2) {
      return 'grid grid-cols-1 md:grid-cols-2 gap-4 max-w-6xl w-full h-full';
    }
    if (totalCount <= 4) {
      return 'grid grid-cols-1 sm:grid-cols-2 gap-4 w-full h-full';
    }
    return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full h-full';
  };

  return (
    <div className="w-full h-full p-4 flex items-center justify-center overflow-auto">
      <div className={`${getGridClasses()} items-center justify-center place-content-center`}>
        {/* Local User Tile */}
        <div className="w-full h-full min-h-[220px]">
          <VideoTile
            stream={localStream}
            name={localUser?.name || 'You'}
            isLocal={true}
            isMuted={isMuted}
            isVideoOff={isVideoOff}
          />
        </div>

        {/* Remote Peers Tiles */}
        {peers.map((peer) => (
          <div key={peer.socketId || peer.id} className="w-full h-full min-h-[220px]">
            <VideoTile
              stream={peer.stream}
              streamVersion={peer.streamVersion}
              name={peer.name}
              isLocal={false}
              isMuted={peer.isMuted}
              isVideoOff={peer.isVideoOff}
              isPinned={peer.id === pinnedPeerId}
              onTogglePin={() => onTogglePin?.(peer.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
