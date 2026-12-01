import React from 'react';
import { Video, Heart, Shield, Github } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-meetDark-border bg-white dark:bg-meetDark-surface transition-colors py-10 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white">
              <Video className="w-4 h-4" />
            </div>
            <span className="font-bold text-gray-900 dark:text-gray-100">ConnectMeet</span>
            <span className="text-xs text-gray-400">&bull; Secure WebRTC Conferencing</span>
          </div>

          <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
            <Link to="/dashboard" className="hover:text-brand-600 transition-colors">Dashboard</Link>
            <Link to="/schedule" className="hover:text-brand-600 transition-colors">Schedule</Link>
            <Link to="/history" className="hover:text-brand-600 transition-colors">History</Link>
            <span className="inline-flex items-center text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
              <Shield className="w-3 h-3 mr-1" />
              End-to-End Encrypted
            </span>
          </div>

          <div className="text-xs text-gray-400 dark:text-gray-500">
            &copy; {new Date().getFullYear()} ConnectMeet Platform. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}

