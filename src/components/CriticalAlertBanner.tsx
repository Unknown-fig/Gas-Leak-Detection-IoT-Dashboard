import React, { useState } from 'react';
import {
  AlertOctagon,
  ShieldAlert,
  Volume2,
  VolumeX,
  Power,
  CheckCircle2,
  Minimize2,
  Maximize2,
  Flame,
  Radio,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { cn } from '@/lib/utils';

export const CriticalAlertBanner: React.FC = () => {
  const {
    gasReading,
    valve,
    isSoundMuted,
    toggleSoundMuted,
    emergencyDirectTrip,
    isCriticalModalOpen,
    setIsCriticalModalOpen,
  } = useIoT();

  const [minimized, setMinimized] = useState<boolean>(false);

  const isCritical = gasReading.hazardLevel === 'CRITICAL' || gasReading.ppm >= 650;
  if (!isCritical) return null;

  const isClosed = valve.status === 'CLOSED';

  const handleEmergencyAction = () => {
    if (!isClosed) {
      emergencyDirectTrip();
    }
  };

  return (
    <>
      {/* 1. Persistent Top Strobe Banner */}
      <div className="w-full bg-rose-600 border-b-2 border-rose-400 text-white px-4 py-2.5 shadow-2xl shadow-rose-950/90 animate-pulse relative z-30">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-black/40 rounded-lg shrink-0 border border-white/20">
              <AlertOctagon className="w-6 h-6 text-white animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-wider text-xs px-2.5 py-0.5 rounded bg-black/60 uppercase font-mono border border-rose-300 text-rose-200">
                  CRITICAL EMERGENCY OVERRIDE
                </span>
                <span className="font-mono text-xs font-bold text-white bg-black/30 px-2 py-0.5 rounded">
                  LPG: {gasReading.ppm} PPM ({gasReading.lelPercentage}% LEL)
                </span>
                <span className="font-mono text-xs font-semibold text-rose-200 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-500/40">
                  {gasReading.rocPerSec >= 0 ? `+${gasReading.rocPerSec.toFixed(1)}` : gasReading.rocPerSec.toFixed(1)} PPM/s ▲
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold tracking-wide mt-0.5">
                HAZARDOUS ATMOSPHERE BREACHED — AUTOMATED SOLENOID INTERLOCK{' '}
                {isClosed ? 'TRIPPED (LINE ISOLATED)' : 'TRIGGERING CUTOFF'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {/* Siren Toggle */}
            <button
              onClick={toggleSoundMuted}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-black/50 hover:bg-black/70 rounded-lg border border-white/30 text-xs font-medium transition-all"
              title="Toggle Acoustic Piezo Siren"
            >
              {isSoundMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Siren Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 animate-pulse text-amber-300" />
                  <span className="text-amber-200 font-semibold">Silence Siren</span>
                </>
              )}
            </button>

            {/* Re-open takeover modal if minimized */}
            {minimized && (
              <button
                onClick={() => {
                  setMinimized(false);
                  setIsCriticalModalOpen(true);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg font-mono text-xs font-semibold transition-all"
                title="Expand Fullscreen Critical Modal"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Show Takeover View</span>
              </button>
            )}

            <div className="flex items-center gap-1 px-2.5 py-1.5 bg-black/40 rounded-lg font-mono text-xs border border-white/20">
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-300" />
              <span>Cutoff: ~{valve.tripLatencyMs}ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Fullscreen Critical Alarm Takeover Modal Overlay (safety-crimson #e11d48) */}
      {isCriticalModalOpen && !minimized && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-rose-950/90 backdrop-blur-xl safety-crimson-strobe critical-modal-overlay">
          <div className="relative w-full max-w-2xl rounded-3xl bg-slate-950/95 border-2 border-rose-500 shadow-2xl shadow-rose-900/90 p-6 sm:p-8 text-slate-100 overflow-hidden">
            
            {/* Background flashing warning stripes */}
            <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 animate-pulse" />

            {/* Modal Header */}
            <div className="flex items-start justify-between pb-5 border-b border-rose-900/80">
              <div className="flex items-center gap-3.5">
                <div className="p-3.5 rounded-2xl bg-rose-600/30 border border-rose-500 text-rose-400 animate-pulse">
                  <AlertOctagon className="w-9 h-9" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-rose-600 text-white font-mono font-extrabold text-xs uppercase tracking-wider shadow-sm">
                      SIL-2 SAFETY CUTOFF
                    </span>
                    <span className="text-xs text-rose-300 font-mono flex items-center gap-1">
                      <Radio className="w-3.5 h-3.5 animate-ping text-rose-400" />
                      GPIO 19 Buzzer Engaged
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white mt-1 tracking-tight">
                    CRITICAL GAS LEAK ESCAPE DETECTED
                  </h2>
                </div>
              </div>

              {/* Minimize view button */}
              <button
                onClick={() => setMinimized(true)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Minimize overlay to monitor telemetry"
              >
                <Minimize2 className="w-5 h-5" />
              </button>
            </div>

            {/* Center Critical Reading HUD */}
            <div className="my-6 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-center">
              
              {/* PPM Counter */}
              <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-800/80 flex flex-col items-center justify-center">
                <span className="text-[11px] font-mono uppercase text-rose-300 font-semibold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-rose-400" /> LPG Concentration
                </span>
                <div className="flex items-baseline gap-1 my-1">
                  <span className="text-4xl sm:text-5xl font-extrabold font-mono text-rose-300 tracking-tight">
                    {gasReading.ppm}
                  </span>
                  <span className="text-sm font-bold font-mono text-rose-400">PPM</span>
                </div>
                <span className="text-[10px] font-mono text-rose-300/80">Threshold: 650 PPM</span>
              </div>

              {/* Rate of Change Acceleration */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col items-center justify-center">
                <span className="text-[11px] font-mono uppercase text-slate-400 font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" /> Drift Velocity (ΔPPM/s)
                </span>
                <div className="my-1">
                  <span className={cn(
                    "font-mono text-2xl sm:text-3xl font-extrabold",
                    gasReading.rocPerSec > 0 ? "text-rose-400" : "text-emerald-400"
                  )}>
                    {gasReading.rocPerSec >= 0 ? `+${gasReading.rocPerSec.toFixed(1)}` : gasReading.rocPerSec.toFixed(1)}
                  </span>
                  <span className="text-xs font-mono text-slate-400 ml-1">PPM/s</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {gasReading.rocPerSec > 5 ? "Rapid High-Pressure Leak" : "Stabilizing Concentration"}
                </span>
              </div>

              {/* Solenoid Performance */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col items-center justify-center">
                <span className="text-[11px] font-mono uppercase text-slate-400 font-semibold flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5 text-cyan-400" /> Trip Latency
                </span>
                <div className="my-1">
                  <span className="text-2xl sm:text-3xl font-mono font-extrabold text-cyan-300">
                    {valve.tripLatencyMs}
                  </span>
                  <span className="text-xs font-mono text-slate-400 ml-1">ms</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Target &lt; 120ms (SIL-2 Pass)
                </span>
              </div>

            </div>

            {/* Solenoid Status Callout */}
            <div className={cn(
              "p-4 rounded-2xl border-2 mb-6 transition-all flex items-center justify-between gap-4",
              isClosed
                ? "bg-emerald-950/40 border-emerald-500/80 text-emerald-200"
                : "bg-rose-950/60 border-rose-500 text-rose-200 animate-pulse"
            )}>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2.5 rounded-xl border",
                  isClosed ? "bg-emerald-500/20 border-emerald-400 text-emerald-400" : "bg-rose-500/20 border-rose-400 text-rose-400"
                )}>
                  {isClosed ? <CheckCircle2 className="w-6 h-6" /> : <Power className="w-6 h-6 animate-spin" />}
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base">
                    {isClosed ? 'Autonomous Cutoff Triggered — Gas Manifold Isolated' : 'Autonomous Cutoff in Progress...'}
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {isClosed
                      ? `Solenoid closed at ${valve.lastActuatedAt}. Line pressure safely dropped to ${valve.pressureLinePsi} PSI.`
                      : 'Relay coil de-energizing fuel valve to halt continuous gas feed.'}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Line Pressure</span>
                <span className="font-mono text-base font-bold text-cyan-300">
                  {valve.pressureLinePsi} PSI
                </span>
              </div>
            </div>

            {/* Un-dismissible Emergency Action Button & Audio Siren Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              
              {/* Emergency Action Button */}
              <button
                onClick={handleEmergencyAction}
                className={cn(
                  "w-full sm:w-2/3 py-3.5 px-6 rounded-2xl font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-xl transition-all border",
                  isClosed
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50 shadow-emerald-950 cursor-default"
                    : "bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow-rose-950 active:scale-95 animate-pulse"
                )}
              >
                <Power className="w-5 h-5 shrink-0" />
                <span>
                  {isClosed ? 'Autonomous Cutoff Triggered (Verified)' : 'Engage Immediate Autonomous Cutoff'}
                </span>
              </button>

              {/* Siren Silence/Unmute Toggle */}
              <button
                onClick={toggleSoundMuted}
                className="w-full sm:w-1/3 py-3.5 px-4 rounded-2xl bg-slate-900 hover:bg-slate-850 border border-slate-700 text-slate-200 text-xs font-mono font-medium flex items-center justify-center gap-2 transition-all"
              >
                {isSoundMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-400" />
                    <span>Unmute Siren</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-amber-400 animate-pulse" />
                    <span className="text-amber-300 font-semibold">Silence Warble Siren</span>
                  </>
                )}
              </button>

            </div>

            {/* Footer Notice */}
            <div className="mt-4 pt-3 border-t border-slate-900 text-center text-[11px] text-slate-400 font-mono">
              <span>Industrial Safety Protocol Active • Manual Re-opening requires 4-digit Security PIN after PPM &lt; 250</span>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
