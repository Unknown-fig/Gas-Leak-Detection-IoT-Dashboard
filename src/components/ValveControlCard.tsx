import React from 'react';
import {
  Power,
  Gauge,
  Zap,
  Timer,
  Lock,
  RotateCcw,
  AlertTriangle,
  Loader2,
  Key,
  Unlock,
  AlertOctagon,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { cn } from '@/lib/utils';

export const ValveControlCard: React.FC = () => {
  const {
    valve,
    gasReading,
    requestValveAction,
    emergencyDirectTrip,
    holdProgress,
    startHoldToCutoff,
    cancelHoldToCutoff,
    toggleLoto,
    toggleMaintenanceKey,
  } = useIoT();

  const isOpen = valve.status === 'OPEN';
  const isPpmOverCutoff = gasReading.ppm >= 650;
  const isActuating = valve.actuationStage === 'ACTUATING';
  const isHolding = valve.actuationStage === 'HOLDING' && holdProgress > 0;
  const isLotoEngaged = valve.lotoEngaged;
  const isMaintenanceKeyTurned = valve.maintenanceKeyTurned;

  // Pressure Dial Calculations (0 to 100 PSI scale, nominal ~44 PSI)
  const pressureClamped = Math.min(100, Math.max(0, valve.pressureLinePsi));
  const pressureRatio = pressureClamped / 100;
  const dialRadius = 38;
  const dialCircumference = Math.PI * dialRadius;
  const dialFilledLength = dialCircumference * pressureRatio;
  const dialOffset = dialCircumference - dialFilledLength;

  return (
    <div className={cn(
      "scada-panel rounded-xl p-5 transition-all duration-200 relative overflow-hidden bg-slate-900 border",
      isOpen ? "border-slate-800" : "border-rose-900/80"
    )}>
      
      {/* 1. Header Toolbar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className={cn(
            "p-2 rounded bg-slate-950 border font-mono text-xs font-bold",
            isOpen ? "border-slate-700 text-slate-200" : "border-rose-800 text-rose-400"
          )}>
            <Power className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-mono font-bold text-slate-100 text-sm sm:text-base flex items-center gap-2 tracking-tight">
              ELECTROMECHANICAL SOLENOID INTERLOCK
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                12V DC • SIL-2
              </span>
            </h3>
            <p className="text-[11px] font-mono text-slate-400">
              High-Pressure Fuel Header Isolation Actuator
            </p>
          </div>
        </div>

        {/* Real-time Cutoff Benchmark Tag */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
          <Timer className="w-3.5 h-3.5 text-slate-400" />
          <span className="tabular-nums">{valve.tripLatencyMs}ms Latency</span>
        </div>
      </div>

      {/* 2. Rigid Mechanical Relay State Display */}
      <div className="my-3 px-3 py-2 rounded bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className={cn(
            "w-2.5 h-2.5 rounded-sm shrink-0",
            isOpen ? "bg-emerald-500" : "bg-rose-500"
          )} />
          <span className="text-[11px] font-bold tracking-wide">
            {isOpen ? (
              <span className="text-emerald-400">
                MECHANICAL STATUS: SOLENOID RELAY ENERGIZED // 12V DC // FLOW ACTIVE
              </span>
            ) : (
              <span className="text-rose-400">
                MECHANICAL STATUS: SOLENOID RELAY DE-ENERGIZED // 0.0V // SPRING-RETURN SEATED
              </span>
            )}
          </span>
        </div>
        <div className="text-[10px] text-slate-400 tabular-nums">
          Trips: <span className="text-slate-200 font-bold">{valve.totalTripsCount}</span> | Last: <span className="text-slate-200">{valve.lastActuatedAt}</span>
        </div>
      </div>

      {/* 3. Manifold Pressure Drop Alert Banner (When Valve is Tripped/Closed) */}
      {!isOpen && (
        <div className="mb-3 px-3 py-2 rounded bg-rose-950/40 border border-rose-900/60 flex items-center justify-between text-xs font-mono text-rose-300">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              <strong>MANIFOLD DEPRESSURIZATION CONFIRMED:</strong> Line vented to 0.4 PSI. Downstream burner manifold isolated.
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold text-rose-400 px-1.5 py-0.5 rounded bg-rose-950 border border-rose-800 shrink-0">
            ISOLATED
          </span>
        </div>
      )}

      {/* 4. Grounded Matte SVG Pipe Valve Schematic */}
      <div className="p-3 rounded bg-slate-950 border border-slate-800 relative overflow-hidden">
        <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-900 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Supply Line Ingress
          </span>
          <span className="font-semibold text-slate-300">
            {isActuating ? (
              <span className="text-amber-400 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> DEPRESSURIZING...
              </span>
            ) : isHolding ? (
              <span className="text-rose-400">HOLDING ({holdProgress}%)</span>
            ) : isOpen ? (
              <span className="text-emerald-400 font-bold">VALVE OPEN (ENERGIZED)</span>
            ) : (
              <span className="text-rose-400 font-bold">VALVE CLOSED (SEALED)</span>
            )}
          </span>
          <span className="flex items-center gap-1">
            <span className={cn("w-1.5 h-1.5 rounded-full", isOpen ? "bg-amber-400" : "bg-slate-600")} />
            Burner Manifold Egress
          </span>
        </div>

        {/* Schematic SVG Diagram (Industrial Technical Blueprint Style) */}
        <div className="w-full relative">
          <svg viewBox="0 0 540 100" className="w-full h-auto">
            <defs>
              <linearGradient id="scadaPipeGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="50%" stopColor="#0f172a" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
            </defs>

            {/* Ingress Pipe Section */}
            <rect x="20" y="38" width="180" height="24" rx="2" fill="url(#scadaPipeGradient)" stroke="#334155" strokeWidth="1" />
            <rect x="15" y="32" width="8" height="36" rx="1" fill="#334155" stroke="#475569" strokeWidth="1" />

            {/* Ingress Flow Line */}
            <line
              x1="26"
              y1="50"
              x2="198"
              y2="50"
              stroke={isOpen ? "#10b981" : "#475569"}
              strokeWidth="4"
              strokeDasharray="8 6"
              className={isOpen ? "animate-pipe-flow" : ""}
            />
            <text x="75" y="32" fill="#64748b" fontSize="8" fontFamily="monospace">
              HEADER 44 PSI
            </text>

            {/* Central Solenoid Valve Housing */}
            <g transform="translate(200, 10)">
              {/* Valve Body Shell */}
              <path d="M 0,28 L 35,46 L 35,68 L 0,86 Z" fill="#0f172a" stroke="#475569" strokeWidth="1" />
              <path d="M 70,28 L 35,46 L 35,68 L 70,86 Z" fill="#0f172a" stroke="#475569" strokeWidth="1" />

              {/* Electromagnetic Coil Actuator Housing */}
              <rect
                x="20"
                y="0"
                width="30"
                height="28"
                rx="2"
                fill={isOpen ? "#064e3b" : "#450a0a"}
                stroke={isOpen ? "#059669" : "#e11d48"}
                strokeWidth="1"
              />
              <line x1="24" y1="8" x2="46" y2="8" stroke={isOpen ? "#34d399" : "#fca5a5"} strokeWidth="1" strokeDasharray="3 2" />
              <line x1="24" y1="16" x2="46" y2="16" stroke={isOpen ? "#34d399" : "#fca5a5"} strokeWidth="1" strokeDasharray="3 2" />

              {/* Plunger & Barrier Mechanism */}
              {isOpen ? (
                <g>
                  <rect x="32" y="28" width="6" height="14" fill="#94a3b8" />
                  <line x1="25" y1="50" x2="45" y2="50" stroke="#10b981" strokeWidth="4" className="animate-pipe-flow" strokeDasharray="6 4" />
                </g>
              ) : (
                <g>
                  <rect x="32" y="28" width="6" height="26" fill="#e11d48" />
                  <rect x="28" y="44" width="14" height="24" rx="1" fill="#991b1b" stroke="#fecdd3" strokeWidth="1.5" />
                  <line x1="30" y1="50" x2="40" y2="62" stroke="#ffffff" strokeWidth="1.5" />
                  <line x1="40" y1="50" x2="30" y2="62" stroke="#ffffff" strokeWidth="1.5" />
                </g>
              )}
            </g>

            {/* Egress Pipe Section */}
            <rect x="270" y="38" width="180" height="24" rx="2" fill="url(#scadaPipeGradient)" stroke="#334155" strokeWidth="1" />

            {/* Egress Flow Line */}
            {isOpen ? (
              <line
                x1="272"
                y1="50"
                x2="450"
                y2="50"
                stroke="#10b981"
                strokeWidth="4"
                strokeDasharray="8 6"
                className="animate-pipe-flow"
              />
            ) : (
              <line
                x1="272"
                y1="50"
                x2="450"
                y2="50"
                stroke="#1e293b"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            )}
            <text x="320" y="32" fill={isOpen ? "#10b981" : "#64748b"} fontSize="8" fontFamily="monospace">
              {isOpen ? "FLOW ACTIVE • 44 PSI" : "DEPRESSURIZED • 0.4 PSI"}
            </text>

            {/* Terminal: Industrial Burner Nozzle */}
            <g transform="translate(450, 30)">
              <rect x="0" y="8" width="10" height="24" rx="1" fill="#334155" stroke="#475569" strokeWidth="1" />
              <path d="M 10,13 L 26,16 L 26,24 L 10,27 Z" fill="#1e293b" stroke="#334155" strokeWidth="1" />

              {isOpen ? (
                <g>
                  <path d="M 26,20 C 34,12 42,8 50,16 C 54,20 50,26 42,26 C 38,26 34,23 26,20 Z" fill="#f59e0b" />
                  <path d="M 26,20 C 30,16 35,15 38,19 C 40,21 38,23 34,23 C 31,23 28,22 26,20 Z" fill="#38bdf8" />
                  <text x="24" y="36" fill="#f59e0b" fontSize="7" fontFamily="monospace" fontWeight="bold">
                    COMBUSTION
                  </text>
                </g>
              ) : (
                <g>
                  <circle cx="32" cy="20" r="2.5" fill="#475569" />
                  <text x="18" y="36" fill="#64748b" fontSize="7" fontFamily="monospace">
                    NOZZLE COLD
                  </text>
                </g>
              )}
            </g>

            {/* Coil Voltage Tag */}
            <text
              x="235"
              y="94"
              textAnchor="middle"
              fill={isOpen ? "#10b981" : "#e11d48"}
              fontSize="8"
              fontFamily="monospace"
              fontWeight="bold"
            >
              {isOpen ? "SOLENOID COIL: 12.1V DC // ENERGIZED" : "SOLENOID COIL: 0.0V // DE-ENERGIZED"}
            </text>
          </svg>
        </div>
      </div>

      {/* 5. Transducer Dial & Electrical Parameters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-3">
        
        {/* Line Pressure Transducer */}
        <div className="p-3 rounded bg-slate-950 border border-slate-800 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1 font-semibold">
              <Gauge className="w-3.5 h-3.5 text-slate-400" />
              Line Transducer (CH35)
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className={cn(
                "text-2xl font-mono font-bold tabular-nums",
                isOpen ? "text-slate-100" : "text-rose-400"
              )}>
                {valve.pressureLinePsi.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-400">PSI</span>
            </div>
            <span className={cn(
              "text-[10px] font-mono block",
              isOpen ? "text-slate-400" : "text-amber-400 font-semibold"
            )}>
              {isOpen ? "Nominal Manifold Pressure" : "Depressurized / Bleed Complete"}
            </span>
          </div>

          {/* Semi-Circle Dial Visualizer */}
          <div className="relative w-20 h-14 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 100 60" className="w-full h-full">
              <path
                d="M 12,50 A 38,38 0 0,1 88,50"
                fill="none"
                stroke="#1e293b"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 12,50 A 38,38 0 0,1 88,50"
                fill="none"
                stroke="#334155"
                strokeWidth="6"
                strokeOpacity="0.4"
                strokeDasharray={`${dialCircumference * 0.2} ${dialCircumference}`}
                strokeDashoffset={-dialCircumference * 0.35}
              />
              <path
                d="M 12,50 A 38,38 0 0,1 88,50"
                fill="none"
                stroke={isOpen ? "#94a3b8" : "#e11d48"}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${dialCircumference} ${dialCircumference}`}
                strokeDashoffset={dialOffset}
                className="transition-all duration-300 ease-out"
              />
            </svg>
            <span className="absolute bottom-0 font-mono text-[8px] text-slate-400 tabular-nums">
              0–100 PSI
            </span>
          </div>
        </div>

        {/* Coil Electrical Health */}
        <div className="p-3 rounded bg-slate-950 border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono text-[10px] uppercase flex items-center gap-1">
              <Zap className="w-3 h-3 text-slate-400" /> Coil Bus
            </span>
            <span className="font-mono font-bold text-slate-200 tabular-nums">
              {isOpen ? `${valve.coilVoltageVolts}V DC` : '0.0V (Isolated)'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-900">
            <span className="text-slate-400 font-mono text-[10px] uppercase">Safety Interlock</span>
            <span className="font-mono text-slate-300">&ge; 650 PPM Autonomous</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-900">
            <span className="text-slate-400 font-mono text-[10px] uppercase">Response Tier</span>
            <span className="font-mono text-slate-200 font-semibold">SIL-2 Hard Realtime</span>
          </div>
        </div>

      </div>

      {/* 6. Industrial Interlocks: Physical LOTO Cover & Keyed Maintenance Switch */}
      <div className="p-3 rounded bg-slate-950 border border-slate-800 mb-3 space-y-2.5">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-900">
          
          {/* LOTO Safety Guard Switch */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLoto}
              className={cn(
                "px-2.5 py-1 rounded border font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors",
                isLotoEngaged
                  ? "bg-amber-950/80 border-amber-600 text-amber-300"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800"
              )}
              title="Toggle Physical Lockout-Tagout (LOTO) Hinged Safety Cover"
            >
              {isLotoEngaged ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5 text-slate-400" />}
              <span>{isLotoEngaged ? 'LOTO COVER DOWN (ENGAGED)' : 'FLIP LOTO COVER DOWN'}</span>
            </button>
            <span className="text-[10px] font-mono text-slate-400">
              ISO 14118 Guard
            </span>
          </div>

          {/* Keyed Maintenance Switch */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMaintenanceKey}
              className={cn(
                "px-2.5 py-1 rounded border font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors",
                isMaintenanceKeyTurned
                  ? "bg-purple-950/80 border-purple-600 text-purple-300"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800"
              )}
              title="Turn physical maintenance key to toggle service bypass lock"
            >
              <Key className="w-3.5 h-3.5 text-slate-400" />
              <span>{isMaintenanceKeyTurned ? 'KEY: SERVICE MODE' : 'KEY: RUN POSITION'}</span>
            </button>
          </div>

        </div>

        {/* LOTO Guard Warning when engaged */}
        {isLotoEngaged && (
          <div className="p-2 rounded bg-amber-950/40 border border-amber-700/60 text-amber-200 text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>LOTO SAFETY INTERLOCK ACTIVE:</strong> Actuator switch locked under mechanical hinged cover. Disengage LOTO guard before operating fuel valve.
            </span>
          </div>
        )}

        {/* Hold-to-trip visual feedback bar */}
        {isHolding && (
          <div className="space-y-1 animate-fadeIn">
            <div className="flex justify-between text-[11px] font-mono text-rose-300">
              <span>Hold 1.5s to trigger solenoid cutoff...</span>
              <span className="tabular-nums">{holdProgress}%</span>
            </div>
            <div className="w-full h-2 rounded bg-slate-900 border border-rose-900 overflow-hidden">
              <div
                className="h-full bg-rose-600 transition-all duration-75"
                style={{ width: `${holdProgress}%` }}
              />
            </div>
          </div>
        )}

      </div>

      {/* 7. Industrial Heavy-Duty Actuator Controls */}
      <div className="relative">
        
        {/* If LOTO is engaged, render tactile physical lock overlay */}
        {isLotoEngaged ? (
          <div className="p-4 rounded bg-slate-950 border border-amber-800/80 text-center space-y-2 select-none">
            <div className="flex items-center justify-center gap-2 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              <span>PHYSICAL LOTO LOCKOUT ENGAGED // ACTUATORS SECURED</span>
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              Fuel line valve controls locked under physical hinged safety plate. Click 'LOTO COVER DOWN' above to disengage.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {isOpen ? (
              <div className="flex flex-col sm:flex-row items-center gap-2">
                {/* Hold to Trip Heavy Pushbutton */}
                <button
                  onMouseDown={startHoldToCutoff}
                  onMouseUp={cancelHoldToCutoff}
                  onMouseLeave={cancelHoldToCutoff}
                  onTouchStart={startHoldToCutoff}
                  onTouchEnd={cancelHoldToCutoff}
                  className={cn(
                    "w-full sm:w-2/3 py-2.5 px-4 rounded border font-mono font-bold text-xs uppercase flex items-center justify-center gap-2 transition-all select-none",
                    isHolding
                      ? "bg-rose-700 text-white border-rose-400 scale-[0.99]"
                      : "bg-rose-900/60 hover:bg-rose-800 text-rose-100 border-rose-700"
                  )}
                >
                  <Power className="w-4 h-4" />
                  <span>{isHolding ? `HOLDING (${holdProgress}%)...` : 'HOLD 1.5s FOR EMERGENCY TRIP'}</span>
                </button>

                {/* ATM PIN Authenticated Modal Trigger */}
                <button
                  onClick={() => requestValveAction('CLOSED')}
                  className="w-full sm:w-1/3 py-2.5 px-3 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>ATM PIN AUTH</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => requestValveAction('OPEN')}
                disabled={isPpmOverCutoff}
                className={cn(
                  "w-full py-2.5 px-4 rounded border font-mono font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors",
                  isPpmOverCutoff
                    ? "bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed"
                    : "bg-emerald-950/80 hover:bg-emerald-900 border-emerald-700 text-emerald-200"
                )}
                title={isPpmOverCutoff ? 'Gas level exceeds 650 PPM. Reset locked.' : 'Authorize supply re-opening with ATM PIN'}
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {isPpmOverCutoff ? 'RE-OPENING LOCKED (GAS HAZARD ACTIVE)' : 'RESET & ENERGIZE SOLENOID (REQUIRES PIN)'}
                </span>
              </button>
            )}

            {/* Direct SIL-2 Hard Killswitch Trigger */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] font-mono text-slate-400">
                SIL-2 MASTER RELAY TRIP:
              </span>
              <button
                onClick={emergencyDirectTrip}
                disabled={!isOpen}
                className={cn(
                  "px-3 py-1 rounded border text-[11px] font-mono font-bold uppercase flex items-center gap-1.5 transition-colors",
                  isOpen
                    ? "bg-slate-950 border-rose-800 text-rose-400 hover:bg-rose-950"
                    : "bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed"
                )}
              >
                <AlertTriangle className="w-3 h-3 text-rose-400" />
                <span>FORCE DIRECT CUTOFF</span>
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
