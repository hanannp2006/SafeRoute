import React from 'react';
import { AlertCircle, PhoneCall, Sparkles, MapPin } from 'lucide-react';

export default function Navbar({ onOpenSos, onOpenReport, destinationName }) {
  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40 px-4 py-3 sm:px-6">
      <div className="w-full flex items-center justify-between gap-3 relative">
        {/* Logo and Branding */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <img
            src="/logo.png"
            alt="SafeRoute Logo"
            className="h-10 w-10 rounded-xl object-cover shadow-lg shadow-emerald-500/20 border border-emerald-500/30"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                SafeRoute
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <Sparkles className="w-3 h-3" /> Bharat Safety Index
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Navigation prioritized by safety (0–10 score), not just fastest time
            </p>
          </div>
        </div>

        {/* User Destination Card & Actions - Centered in Navbar */}
        <div className="flex-1 flex items-center justify-center gap-2 sm:gap-4 px-2">
          {/* User Active Destination Card */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs sm:text-sm text-slate-200 max-w-[220px] sm:max-w-xs shadow-inner">
            <MapPin className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block leading-none">Destination</span>
              <span className="font-semibold text-slate-100 truncate block">
                {destinationName?.trim() ? destinationName : 'Set Destination'}
              </span>
            </div>
          </div>

          {/* Report Hazard button */}
          <button
            onClick={onOpenReport}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition"
            title="Report a dark stretch or safety incident"
          >
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>Report Hazard</span>
          </button>

          {/* SOS Trigger Button */}
          <button
            onClick={onOpenSos}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-rose-600/30 transition active:scale-95 animate-pulse"
          >
            <PhoneCall className="w-4 h-4" />
            <span>SOS</span>
          </button>
        </div>
      </div>
    </header>
  );
}
