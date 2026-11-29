import React, { useState } from 'react';
import { X, AlertTriangle, Lightbulb, Shield, Send } from 'lucide-react';

export default function ReportModal({ isOpen, onClose, onSubmitReport, defaultCoords }) {
  const [type, setType] = useState('dark_spot');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    await onSubmitReport({
      type,
      title,
      description,
      lat: defaultCoords?.lat || 19.1250,
      lng: defaultCoords?.lng || 72.9150
    });
    setSubmitting(false);
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-100">Report Road Safety Observation</h3>
            <p className="text-xs text-slate-400">Crowdsource real-time street safety for Bharat</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Incident Type Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-2">Category</label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { id: 'dark_spot', label: 'Dark Stretch', icon: Lightbulb },
                { id: 'harassment', label: 'Incident / Alert', icon: AlertTriangle },
                { id: 'safe_haven', label: 'Safe Haven', icon: Shield }
              ].map((cat) => {
                const Icon = cat.icon;
                const isSelected = type === cat.id;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setType(cat.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="font-semibold text-[11px]">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Short Description / Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Broken street lamps for 300m near flyover"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Details */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Additional Details (Optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Narrow deserted road, no open shops after 8:30 PM..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400">
            📍 Report will be pinned to current active map corridor and automatically factored into SafeRoute's 0-10 safety score.
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 transition text-sm disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Broadcasting...' : 'Submit to Community Safety Feed'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
