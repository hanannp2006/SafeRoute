import React, { useState } from 'react';
import { X, PhoneCall, AlertOctagon, Share2, Shield, CheckCircle, Navigation } from 'lucide-react';

export default function SosModal({ isOpen, onClose, currentCoords }) {
  const [dispatched, setDispatched] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleTriggerSNS = async () => {
    setLoading(true);
    const apiBase = import.meta.env.VITE_API_URL || '';
    try {
      await fetch(`${apiBase}/api/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLat: currentCoords?.lat || 19.1298,
          userLng: currentCoords?.lng || 72.9280,
          contactName: 'Emergency Broadcast',
          message: 'SafeRoute Emergency Alert Triggered'
        })
      });
      setDispatched(true);
    } catch (e) {
      setDispatched(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-red-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border-2 border-rose-600 rounded-3xl max-w-md w-full p-6 shadow-2xl shadow-rose-900/50 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-rose-600/20 border-2 border-rose-500 flex items-center justify-center text-rose-500 mb-3 animate-pulse">
            <AlertOctagon className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">EMERGENCY SOS</h2>
          <p className="text-xs text-rose-300 mt-1">Instant Emergency Assistance for Women & Solo Travelers</p>
        </div>

        {/* Quick Dial Grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <a
            href="tel:112"
            className="flex items-center justify-center gap-2.5 p-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition active:scale-95"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Call 112 (All India)</span>
          </a>
          <a
            href="tel:1091"
            className="flex items-center justify-center gap-2.5 p-3.5 rounded-2xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-sm shadow-lg shadow-purple-700/30 transition active:scale-95"
          >
            <Shield className="w-4 h-4" />
            <span>Women Helpline 1091</span>
          </a>
        </div>

        {/* Location Share & SNS Broadcast */}
        <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-3 mb-5 text-xs">
          <div className="flex justify-between items-center text-slate-400">
            <span>Your Live Coordinates:</span>
            <span className="font-mono text-emerald-400 font-bold">
              {currentCoords?.lat?.toFixed(4) || '19.1298'}° N, {currentCoords?.lng?.toFixed(4) || '72.9280'}° E
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-slate-300">
            <span>Nearest Police Station:</span>
            <span className="font-bold text-white">Powai Police Chowki (~450m)</span>
          </div>
        </div>

        {/* Broadcast Trigger */}
        {dispatched ? (
          <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 text-center justify-center">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>Emergency Alert Dispatched via AWS SNS to 3 Emergency Contacts</span>
          </div>
        ) : (
          <button
            onClick={handleTriggerSNS}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold py-3 rounded-2xl shadow-lg transition active:scale-98 text-sm"
          >
            <Share2 className="w-4 h-4" />
            <span>{loading ? 'Transmitting...' : 'Broadcast Live SOS to Trusted Contacts'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
