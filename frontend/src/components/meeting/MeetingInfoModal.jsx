import React, { useState } from 'react';
import { X, Copy, Check, Link2, Shield, Calendar } from 'lucide-react';

export default function MeetingInfoModal({
  isOpen = false,
  onClose,
  meetingId,
  title = 'ConnectMeet Conference',
}) {
  const [copied, setCopied] = useState(false);
  const shareableUrl = `${window.location.origin}/meeting/${meetingId}`;

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareableUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white dark:bg-meetDark-surface border border-gray-200 dark:border-meetDark-border rounded-3xl shadow-2xl p-6 text-gray-900 dark:text-gray-100">
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-meetDark-border">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-100 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Link2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg">Meeting Details</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-meetDark-tile transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Meeting Title</p>
            <p className="mt-1 text-base font-semibold text-gray-800 dark:text-gray-200">{title}</p>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Meeting ID</p>
            <p className="mt-1 font-mono text-sm px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-meetDark-tile text-brand-600 dark:text-brand-300 inline-block font-bold">
              {meetingId}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Joining Link</p>
            <div className="mt-2 flex items-center space-x-2">
              <input
                type="text"
                readOnly
                value={shareableUrl}
                className="flex-1 text-xs bg-gray-50 dark:bg-meetDark-tile border border-gray-200 dark:border-meetDark-border rounded-xl px-3 py-2.5 text-gray-700 dark:text-gray-300 focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className={`flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shadow-sm ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-500/20'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-brand-50/60 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900/60 flex items-start space-x-3 text-xs text-brand-800 dark:text-brand-300">
            <Shield className="w-4 h-4 flex-shrink-0 mt-0.5 text-brand-600 dark:text-brand-400" />
            <span>People who have this link can join this meeting directly. Only share with intended participants.</span>
          </div>
        </div>

        <div className="pt-3 border-t border-gray-100 dark:border-meetDark-border flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-gray-100 dark:bg-meetDark-tile hover:bg-gray-200 dark:hover:bg-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

