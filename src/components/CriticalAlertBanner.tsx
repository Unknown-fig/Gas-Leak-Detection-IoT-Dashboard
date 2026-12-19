import React from 'react';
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

  const isCritical = gasReading.hazardLevel === 'CRITICAL' || gasReading.ppm >= 650;
  if (!isCritical) return null;

  const isClosed = valve.status === 'CLOSED';

  const handleEmergencyAction = () => {
    if (!isClosed) {
      emergencyDirectTrip();
    } else {
      setIsCriticalModalOpen(false);
    }
  };

  return (
    <>
      {/* 1. Persistent Top Monochrome Strobe Banner */}
      <div className="w-full bg-[#0A0A0A] border-b border-[#0A0A0A] text-white px-4 py-2.5 relative z-30">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white text-[#0A0A0A] rounded shrink-0">
              <AlertOctagon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold tracking-wider text-xs px-2 py-0.5 rounded bg-white text-[#0A0A0A] uppercase font-mono">
                  CRITICAL EMERGENCY OVERRIDE
                </span>
                <span className="font-mono text-xs font-bold text-white border border-neutral-600 px-2 py-0.5 rounded">
                  LPG: {gasReading.ppm} PPM ({gasReading.lelPercentage}% LEL)
                </span>
                <span className="font-mono text-xs font-semibold text-neutral-300 border border-neutral-700 px-2 py-0.5 rounded">
                  {gasReading.rocPerSec >= 0 ? `+${gasReading.rocPerSec.toFixed(1)}` : gasReading.rocPerSec.toFixed(1)} PPM/s ▲
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold tracking-wide mt-0.5 text-white">
                HAZARDOUS ATMOSPHERE BREACHED — SOLENOID INTERLOCK{' '}
                {isClosed ? 'TRIPPED (LINE ISOLATED)' : 'TRIGGERING CUTOFF'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <button
              onClick={toggleSoundMuted}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#0A0A0A] hover:bg-neutral-200 rounded text-xs font-mono font-medium transition-colors"
              title="Toggle Acoustic Siren"
            >
              {isSoundMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Siren Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                  <span>Silence Siren</span>
                </>
              )}
            </button>

            {!isCriticalModalOpen && (
              <button
                onClick={() => setIsCriticalModalOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-white text-[#0A0A0A] hover:bg-neutral-200 rounded font-mono text-xs font-semibold transition-colors"
                title="Expand Fullscreen Critical Modal"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Show Takeover View</span>
              </button>
            )}

            <div className="flex items-center gap-1 px-2.5 py-1.5 bg-neutral-900 rounded font-mono text-xs border border-neutral-700 text-white font-semibold">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Cutoff: ~{valve.tripLatencyMs}ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Fullscreen Critical Alarm Takeover Modal Overlay (Off-White & Black) */}
      {isCriticalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0A0A0A]/75 critical-modal-overlay">
          <div className="relative w-full max-w-2xl rounded-xl bg-[#F8F7F4] border-2 border-[#0A0A0A] p-6 sm:p-8 text-[#0A0A0A] overflow-hidden shadow-2xl">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-5 border-b border-[#E5E3DD]">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-lg bg-[#0A0A0A] text-white">
                  <AlertOctagon className="w-8 h-8" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#0A0A0A] text-white font-mono font-extrabold text-xs uppercase tracking-wider">
                      SIL-2 SAFETY CUTOFF
                    </span>
                    <span className="text-xs text-neutral-600 font-mono flex items-center gap-1">
                      <Radio className="w-3.5 h-3.5 animate-ping text-[#0A0A0A]" />
                      Hardware Alarm Active
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-mono font-extrabold text-[#0A0A0A] mt-1 tracking-tight">
                    CRITICAL GAS LEAK ESCAPE DETECTED
                  </h2>
                </div>
              </div>

              <button
                onClick={() => setIsCriticalModalOpen(false)}
                className="p-2 rounded-lg bg-white border border-[#E5E3DD] text-neutral-600 hover:text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
                title="Minimize overlay to monitor telemetry"
              >
                <Minimize2 className="w-5 h-5" />
              </button>
            </div>

            {/* Center Critical Reading HUD */}
            <div className="my-6 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-center font-mono">
              
              <div className="p-4 rounded-lg bg-white border-2 border-[#0A0A0A] flex flex-col items-center justify-center">
                <span className="text-[11px] uppercase text-neutral-600 font-semibold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#0A0A0A]" /> LPG Concentration
                </span>
                <div className="flex items-baseline gap-1 my-1">
                  <span className="text-4xl sm:text-5xl font-extrabold text-[#0A0A0A] tracking-tight tabular-nums">
                    {gasReading.ppm}
                  </span>
                  <span className="text-sm font-bold text-neutral-500">PPM</span>
                </div>
                <span className="text-[10px] text-neutral-500">Threshold: 650 PPM</span>
              </div>

              <div className="p-4 rounded-lg bg-white border border-[#E5E3DD] flex flex-col items-center justify-center">
                <span className="text-[11px] uppercase text-neutral-600 font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-neutral-700" /> Drift Velocity
                </span>
                <div className="my-1">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] tabular-nums">
                    {gasReading.rocPerSec >= 0 ? `+${gasReading.rocPerSec.toFixed(1)}` : gasReading.rocPerSec.toFixed(1)}
                  </span>
                  <span className="text-xs text-neutral-500 ml-1">PPM/s</span>
                </div>
                <span className="text-[10px] text-neutral-500">
                  {gasReading.rocPerSec > 5 ? "Rapid High-Pressure Leak" : "Stabilizing"}
                </span>
              </div>

              <div className="p-4 rounded-lg bg-white border border-[#E5E3DD] flex flex-col items-center justify-center">
                <span className="text-[11px] uppercase text-neutral-600 font-semibold flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5 text-neutral-700" /> Trip Latency
                </span>
                <div className="my-1">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] tabular-nums">
                    {valve.tripLatencyMs}
                  </span>
                  <span className="text-xs text-neutral-500 ml-1">ms</span>
                </div>
                <span className="text-[10px] text-neutral-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> SIL-2 Target &lt; 120ms
                </span>
              </div>

            </div>

            {/* Solenoid Status Callout */}
            <div className={cn(
              "p-4 rounded-lg border mb-6 flex items-center justify-between gap-4 font-mono",
              isClosed
                ? "bg-white border-[#0A0A0A] text-[#0A0A0A]"
                : "bg-[#F3F2EE] border-[#0A0A0A] text-[#0A0A0A]"
            )}>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded border",
                  isClosed ? "bg-[#0A0A0A] text-white border-[#0A0A0A]" : "bg-white text-[#0A0A0A] border-[#0A0A0A]"
                )}>
                  {isClosed ? <CheckCircle2 className="w-5 h-5" /> : <Power className="w-5 h-5 animate-spin" />}
                </div>
                <div>
                  <h4 className="font-bold text-sm">
                    {isClosed ? 'Autonomous Cutoff Triggered — Manifold Isolated' : 'Autonomous Cutoff in Progress...'}
                  </h4>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    {isClosed
                      ? `Solenoid closed at ${valve.lastActuatedAt}. Line pressure dropped to ${valve.pressureLinePsi} PSI.`
                      : 'De-energizing fuel valve to halt continuous gas feed.'}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="text-[10px] uppercase text-neutral-500 block">Line Pressure</span>
                <span className="text-base font-bold text-[#0A0A0A] tabular-nums">
                  {valve.pressureLinePsi} PSI
                </span>
              </div>
            </div>

            {/* Emergency Action & Siren Controls */}
            <div className="flex flex-col sm:flex-row items-center gap-3 font-mono">
              <button
                onClick={handleEmergencyAction}
                className={cn(
                  "w-full sm:w-2/3 py-3.5 px-6 rounded-lg text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors border cursor-pointer active:scale-95",
                  isClosed
                    ? "bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
                    : "bg-rose-600 hover:bg-rose-700 border-rose-600"
                )}
              >
                {isClosed ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <Power className="w-5 h-5 shrink-0" />}
                <span>
                  {isClosed ? 'Autonomous Cutoff Verified — Acknowledge & View Console' : 'Engage Immediate Autonomous Cutoff'}
                </span>
              </button>

              <button
                onClick={toggleSoundMuted}
                className="w-full sm:w-1/3 py-3.5 px-4 rounded-lg bg-white hover:bg-[#F3F2EE] border border-[#D8D5CE] text-[#0A0A0A] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
              >
                {isSoundMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-neutral-500" />
                    <span>Unmute Siren</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 animate-pulse" />
                    <span>Silence Siren</span>
                  </>
                )}
              </button>
            </div>

            {/* Footer Notice */}
            <div className="mt-4 pt-3 border-t border-[#E5E3DD] text-center text-[11px] text-neutral-500 font-mono">
              <span>Industrial Safety Protocol Active • Manual Re-opening requires 4-digit PIN after PPM &lt; 250</span>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
