import React from 'react';
import { X, Users, Mic, MicOff, Video, VideoOff, Crown, Shield } from 'lucide-react';

export default function ParticipantList({
  isOpen = false,
  onClose,
  participants = [],
  hostId,
  currentUserId,
}) {
  if (!isOpen) return null;

  return (
    <aside className="w-full sm:w-80 md:w-96 bg-meetDark-surface border-l border-meetDark-border h-full flex flex-col shadow-2xl z-20 animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="h-16 px-5 border-b border-meetDark-border flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <Users className="w-5 h-5 text-brand-400" />
          <h3 className="font-semibold text-gray-100">
            People ({participants.length})
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-meetDark-tile transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Participant List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {participants.map((p) => {
          const isHost = p.id === hostId || p.isHost;
          const isMe = p.id === currentUserId || p.isLocal;

          return (
            <div
              key={p.id}
              className="flex items-center justify-between p-3 rounded-2xl bg-meetDark-tile/60 hover:bg-meetDark-tile border border-meetDark-border/50 transition-colors"
            >
              <div className="flex items-center space-x-3 truncate">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                  {p.name ? p.name[0].toUpperCase() : 'U'}
                </div>
                <div className="truncate text-left">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-sm font-medium text-gray-200 truncate">
                      {p.name} {isMe && '(You)'}
                    </span>
                    {isHost && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        <Crown className="w-3 h-3 mr-0.5" />
                        Host
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400">
                    {isMe ? 'Meeting attendee (Active)' : 'Attendee'}
                  </p>
                </div>
              </div>

              {/* Status Icons */}
              <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                <div className={`p-1.5 rounded-lg ${p.isMuted ? 'text-rose-400 bg-rose-950/40' : 'text-emerald-400 bg-emerald-950/40'}`}>
                  {p.isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                </div>
                <div className={`p-1.5 rounded-lg ${p.isVideoOff ? 'text-rose-400 bg-rose-950/40' : 'text-emerald-400 bg-emerald-950/40'}`}>
                  {p.isVideoOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

