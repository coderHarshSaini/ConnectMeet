import React, { useRef, useEffect, useState } from 'react';
import { Mic, MicOff, Pin, PinOff, User, VolumeX } from 'lucide-react';

export default function VideoTile({
  stream,
  streamVersion = 0,
  name = 'Participant',
  isLocal = false,
  isMuted = false,
  isVideoOff = false,
  isPinned = false,
  onTogglePin,
}) {
  const videoRef = useRef(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !stream) return;

    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }

    // Explicitly trigger play so remote streams start reliably across browsers
    const playPromise = videoEl.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          if (!isLocal && videoEl.muted && !autoplayBlocked) {
            videoEl.muted = false;
          }
        })
        .catch((err) => {
          if (err.name === 'NotAllowedError' && !isLocal) {
            // Browser blocked unmuted autoplay: mute temporarily so video plays immediately
            console.warn('[VideoTile] Unmuted autoplay blocked; playing video muted until user interaction.');
            videoEl.muted = true;
            setAutoplayBlocked(true);
            videoEl.play().catch(() => {});
          } else if (err.name !== 'AbortError') {
            console.warn('[VideoTile] Video playback warning:', err.name, err.message);
          }
        });
    }
  }, [stream, streamVersion, isLocal]);

  // Unlock remote audio as soon as the user interacts with the page
  useEffect(() => {
    if (!autoplayBlocked || isLocal) return;

    const unlockAudio = () => {
      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.muted = false;
        videoEl.play().catch(() => {});
      }
      setAutoplayBlocked(false);
    };

    document.addEventListener('click', unlockAudio, { once: true });
    return () => document.removeEventListener('click', unlockAudio);
  }, [autoplayBlocked, isLocal]);

  return (
    <div className="relative group w-full h-full min-h-[180px] bg-meetDark-surface rounded-2xl overflow-hidden border border-gray-700/50 shadow-md flex items-center justify-center transition-all duration-200">
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal || autoplayBlocked} // Always mute local video to avoid acoustic feedback
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          isVideoOff ? 'opacity-0 absolute pointer-events-none' : 'opacity-100'
        } ${isLocal ? 'scale-x-[-1]' : ''}`} // Mirror local camera
      />

      {/* Click-to-unmute indicator if browser blocked unmuted autoplay */}
      {autoplayBlocked && !isLocal && (
        <button
          onClick={() => {
            if (videoRef.current) {
              videoRef.current.muted = false;
              videoRef.current.play().catch(() => {});
            }
            setAutoplayBlocked(false);
          }}
          className="absolute top-3 right-3 z-20 flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold px-3 py-1.5 rounded-xl shadow-lg animate-pulse"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>Click to unmute audio</span>
        </button>
      )}

      {/* Avatar Placeholder when video is off */}
      {isVideoOff && (
        <div className="flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg ring-4 ring-brand-500/20">
            {name ? name[0].toUpperCase() : <User className="w-10 h-10" />}
          </div>
          <p className="mt-3 text-sm font-medium text-gray-300">{name}</p>
        </div>
      )}

      {/* Bottom Information Overlay */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
        <div className="flex items-center space-x-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-white text-xs font-medium">
          <span>{name} {isLocal && '(You)'}</span>
        </div>

        <div className="flex items-center space-x-1.5">
          {/* Mute status badge */}
          <div
            className={`p-1.5 rounded-xl text-white text-xs backdrop-blur-md ${
              isMuted ? 'bg-rose-500/80 border border-rose-400/40' : 'bg-black/60 border border-white/10'
            }`}
          >
            {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-emerald-400" />}
          </div>

          {/* Pin Button (Visible on hover) */}
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              className="pointer-events-auto opacity-0 group-hover:opacity-100 p-1.5 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 text-white transition-opacity"
              title={isPinned ? 'Unpin' : 'Pin tile'}
            >
              {isPinned ? <PinOff className="w-3.5 h-3.5 text-brand-400" /> : <Pin className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
