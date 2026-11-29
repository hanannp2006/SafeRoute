import React, { useState } from 'react';
import { ShieldCheck, Clock, AlertTriangle, CheckCircle2, Zap, ChevronDown, ChevronUp, Navigation } from 'lucide-react';

export default function RouteCard({
  route,
  isSelected,
  onSelect,
  isSafest,
  isFastest,
  timeTradeoffMinutes
}) {
  const [showSteps, setShowSteps] = useState(false);
  const safety = route?.safety || {};
  const score = safety.safetyScore || route.safetyScore || 8.0; // 0 to 10 scale
  const counts = safety.counts || {};
  const highlights = Array.isArray(safety.highlights) ? safety.highlights : [];
  const warnings = Array.isArray(safety.warnings) ? safety.warnings : [];

  let scoreBadge = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  let borderGlow = isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-800 hover:border-slate-700';

  if (score >= 8.0) {
    scoreBadge = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  } else if (score >= 5.0) {
    scoreBadge = 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    if (isSelected) borderGlow = 'border-amber-500 ring-2 ring-amber-500/20';
  } else {
    scoreBadge = 'bg-rose-500/15 text-rose-300 border-rose-500/40';
    if (isSelected) borderGlow = 'border-rose-500 ring-2 ring-rose-500/20';
  }

  return (
    <div
      onClick={onSelect}
      className={`rounded-2xl p-4 bg-slate-900/90 backdrop-blur-sm border transition cursor-pointer ${borderGlow}`}
    >
      {/* Top Header: Route Title & 0-10 Safety Score */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            {isSafest ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/40">
                <ShieldCheck className="w-3.5 h-3.5" /> Safest Route
              </span>
            ) : isFastest ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Alternative (Less Safe)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700">
                Alternative
              </span>
            )}

            {isSafest && timeTradeoffMinutes > 0 && (
              <span className="text-[10px] text-slate-400 font-medium">
                +{timeTradeoffMinutes} min for safety
              </span>
            )}
          </div>
          <h4 className="font-bold text-slate-100 text-sm mt-1.5">{route.name}</h4>
        </div>

        {/* Big 0-10 Safety Score Badge */}
        <div className={`flex flex-col items-end px-3 py-1.5 rounded-xl border ${scoreBadge}`}>
          <div className="flex items-baseline gap-0.5">
            <span className="text-xl font-extrabold tracking-tight">{score}</span>
            <span className="text-xs font-semibold opacity-70">/10</span>
          </div>
          <span className="text-[9px] uppercase font-bold tracking-wider opacity-90">
            Safety Index
          </span>
        </div>
      </div>

      {/* Metrics Row: Time & Distance */}
      <div className="flex items-center gap-3 text-xs text-slate-300 mt-2.5 pb-2.5 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-white">{route.durationFormatted}</span>
        </div>
        <div className="text-slate-500">•</div>
        <div>
          <span>{route.distanceFormatted}</span>
        </div>
        <div className="text-slate-500">•</div>
        <div className="text-[11px] text-slate-400">
          {(counts.activeShops > 0 || counts.policeStations > 0)
            ? `${counts.activeShops} open spots • ${counts.policeStations} police hub`
            : (isSafest ? 'Lit Arterial Corridor' : 'Colony Shortcut')}
        </div>
      </div>

      {/* Highlights / Reasons for Safety Score */}
      <div className="mt-3 space-y-1.5 text-xs">
        {highlights.slice(0, 2).map((hl, i) => (
          <div key={i} className="flex items-start gap-1.5 text-emerald-300 text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span>{hl}</span>
          </div>
        ))}

        {warnings.slice(0, 2).map((warn, i) => (
          <div key={i} className="flex items-start gap-1.5 text-amber-300 text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
            <span>{warn}</span>
          </div>
        ))}
      </div>

      {/* Turn-by-Turn Real Street Directions Toggle */}
      {route.steps && route.steps.length > 0 && (
        <div className="mt-3 pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowSteps(!showSteps);
            }}
            className="flex items-center justify-between w-full text-[11px] font-semibold text-slate-400 hover:text-emerald-400 transition"
          >
            <span className="flex items-center gap-1.5">
              <Navigation className="w-3 h-3 text-emerald-400" />
              <span>Turn-by-turn Street Route ({route.steps.length} turns)</span>
            </span>
            {showSteps ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showSteps && (
            <div className="mt-2 space-y-1.5 pl-2 border-l-2 border-slate-700 text-[11px] text-slate-300 animate-in fade-in duration-150">
              {route.steps.map((st, sIdx) => (
                <div key={sIdx} className="flex items-center justify-between py-0.5">
                  <span className="truncate pr-2">• {st.instruction}</span>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">{st.distance}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Safety Breakdown Progress Bars */}
      <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-[10px]">
        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Lighting</span>
            <span className="text-slate-200 font-bold">{safety.metrics.lighting}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 rounded-full"
              style={{ width: `${safety.metrics.lighting * 10}%` }}
            ></div>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Vibrancy</span>
            <span className="text-slate-200 font-bold">{safety.metrics.vibrancy}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-400 rounded-full"
              style={{ width: `${safety.metrics.vibrancy * 10}%` }}
            ></div>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Guardians</span>
            <span className="text-slate-200 font-bold">{safety.metrics.emergencyProximity}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-400 rounded-full"
              style={{ width: `${safety.metrics.emergencyProximity * 10}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
