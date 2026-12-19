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
    toggleLoto,
    toggleMaintenanceKey,
  } = useIoT();

  const isOpen = valve.status === 'OPEN';
  const isPpmOverCutoff = gasReading.ppm >= 650;
  const isActuating = valve.actuationStage === 'ACTUATING';
  const isLotoEngaged = valve.lotoEngaged;
  const isMaintenanceKeyTurned = valve.maintenanceKeyTurned;

  const pressureClamped = Math.min(100, Math.max(0, valve.pressureLinePsi));
  const pressureRatio = pressureClamped / 100;
  const dialRadius = 38;
  const dialCircumference = Math.PI * dialRadius;
  const dialFilledLength = dialCircumference * pressureRatio;
  const dialOffset = dialCircumference - dialFilledLength;

  return (
    <div className={cn(
      "scada-panel rounded-xl p-5 transition-all duration-200 relative overflow-hidden bg-white border",
      isOpen ? "border-[#E5E3DD]" : "border-[#0A0A0A]"
    )}>
      
      {/* 1. Header Toolbar */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DD]">
        <div className="flex items-center gap-2.5">
          <div className={cn(
            "p-2 rounded-lg border font-mono text-xs font-bold",
            isOpen ? "bg-[#F8F7F4] border-[#E5E3DD] text-[#0A0A0A]" : "border-[#0A0A0A] bg-[#0A0A0A] text-white"
          )}>
            <Power className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-mono font-bold text-[#0A0A0A] text-sm sm:text-base flex items-center gap-2 tracking-tight">
              ELECTROMECHANICAL SOLENOID INTERLOCK
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#F3F2EE] border border-[#E5E3DD] text-neutral-700">
                12V DC • SIL-2
              </span>
            </h3>
            <p className="text-[11px] font-mono text-neutral-500">
              High-Pressure Fuel Header Isolation Actuator
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] text-xs font-mono text-[#0A0A0A]">
          <Timer className="w-3.5 h-3.5 text-neutral-500" />
          <span className="tabular-nums">{valve.tripLatencyMs}ms Latency</span>
        </div>
      </div>

      {/* 2. Rigid Mechanical Relay State Display */}
      <div className="my-3 px-3 py-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className={cn(
            "w-2.5 h-2.5 rounded-sm shrink-0",
            isOpen ? "bg-[#0A0A0A]" : "border border-[#0A0A0A] bg-white"
          )} />
          <span className="text-[11px] font-bold tracking-wide text-[#0A0A0A]">
            {isOpen
              ? 'MECHANICAL STATUS: SOLENOID RELAY ENERGIZED // 12V DC // FLOW ACTIVE'
              : 'MECHANICAL STATUS: SOLENOID RELAY DE-ENERGIZED // 0.0V // SPRING-RETURN SEATED'}
          </span>
        </div>
        <div className="text-[10px] text-neutral-500 tabular-nums">
          Trips: <span className="text-[#0A0A0A] font-bold">{valve.totalTripsCount}</span> | Last: <span className="text-neutral-700">{valve.lastActuatedAt}</span>
        </div>
      </div>

      {/* 3. Manifold Pressure Drop Alert Banner */}
      {!isOpen && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-[#0A0A0A] border border-[#0A0A0A] flex items-center justify-between text-xs font-mono text-white">
          <div className="flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>
              <strong>MANIFOLD DEPRESSURIZATION CONFIRMED:</strong> Line vented to 0.4 PSI. Downstream isolated.
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-white text-[#0A0A0A] shrink-0">
            ISOLATED
          </span>
        </div>
      )}

      {/* 4. Grounded Monochrome SVG Pipe Valve Schematic */}
      <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] relative overflow-hidden">
        <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-[#E5E3DD] text-[10px] font-mono text-neutral-600">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" />
            Supply Line Ingress
          </span>
          <span className="font-semibold text-[#0A0A0A]">
            {isActuating ? (
              <span className="flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> DEPRESSURIZING...
              </span>
            ) : isOpen ? (
              <span className="font-bold">VALVE OPEN (ENERGIZED)</span>
            ) : (
              <span className="font-bold underline">VALVE CLOSED (SEALED)</span>
            )}
          </span>
          <span className="flex items-center gap-1">
            <span className={cn("w-1.5 h-1.5 rounded-full", isOpen ? "bg-[#0A0A0A]" : "bg-neutral-300")} />
            Burner Manifold Egress
          </span>
        </div>

        <div className="w-full relative">
          <svg viewBox="0 0 540 100" className="w-full h-auto">
            <defs>
              <linearGradient id="scadaPipeGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#F3F2EE" />
                <stop offset="100%" stopColor="#E5E3DD" />
              </linearGradient>
            </defs>

            {/* Ingress Pipe Section */}
            <rect x="20" y="38" width="180" height="24" rx="2" fill="url(#scadaPipeGradient)" stroke="#A3A3A3" strokeWidth="1" />
            <rect x="15" y="32" width="8" height="36" rx="1" fill="#E5E3DD" stroke="#737373" strokeWidth="1" />

            {/* Ingress Flow Line */}
            <line
              x1="26"
              y1="50"
              x2="198"
              y2="50"
              stroke={isOpen ? "#0A0A0A" : "#A3A3A3"}
              strokeWidth="4"
              strokeDasharray="8 6"
              className={isOpen ? "animate-pipe-flow" : ""}
            />
            <text x="75" y="32" fill="#525252" fontSize="8" fontFamily="monospace">
              HEADER 44 PSI
            </text>

            {/* Central Solenoid Valve Housing */}
            <g transform="translate(200, 10)">
              <path d="M 0,28 L 35,46 L 35,68 L 0,86 Z" fill="#FFFFFF" stroke="#737373" strokeWidth="1" />
              <path d="M 70,28 L 35,46 L 35,68 L 70,86 Z" fill="#FFFFFF" stroke="#737373" strokeWidth="1" />

              {/* Electromagnetic Coil Actuator Housing */}
              <rect
                x="20"
                y="0"
                width="30"
                height="28"
                rx="2"
                fill={isOpen ? "#FFFFFF" : "#F3F2EE"}
                stroke="#0A0A0A"
                strokeWidth="1.2"
              />
              <line x1="24" y1="8" x2="46" y2="8" stroke={isOpen ? "#0A0A0A" : "#A3A3A3"} strokeWidth="1" strokeDasharray="3 2" />
              <line x1="24" y1="16" x2="46" y2="16" stroke={isOpen ? "#0A0A0A" : "#A3A3A3"} strokeWidth="1" strokeDasharray="3 2" />

              {/* Plunger & Barrier Mechanism */}
              {isOpen ? (
                <g>
                  <rect x="32" y="28" width="6" height="14" fill="#525252" />
                  <line x1="25" y1="50" x2="45" y2="50" stroke="#0A0A0A" strokeWidth="4" className="animate-pipe-flow" strokeDasharray="6 4" />
                </g>
              ) : (
                <g>
                  <rect x="32" y="28" width="6" height="26" fill="#0A0A0A" />
                  <rect x="28" y="44" width="14" height="24" rx="1" fill="#0A0A0A" stroke="#FFFFFF" strokeWidth="1.5" />
                  <line x1="30" y1="50" x2="40" y2="62" stroke="#FFFFFF" strokeWidth="1.5" />
                  <line x1="40" y1="50" x2="30" y2="62" stroke="#FFFFFF" strokeWidth="1.5" />
                </g>
              )}
            </g>

            {/* Egress Pipe Section */}
            <rect x="270" y="38" width="180" height="24" rx="2" fill="url(#scadaPipeGradient)" stroke="#A3A3A3" strokeWidth="1" />

            {/* Egress Flow Line */}
            {isOpen ? (
              <line
                x1="272"
                y1="50"
                x2="450"
                y2="50"
                stroke="#0A0A0A"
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
                stroke="#D4D4D4"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            )}
            <text x="320" y="32" fill={isOpen ? "#0A0A0A" : "#737373"} fontSize="8" fontFamily="monospace">
              {isOpen ? "FLOW ACTIVE • 44 PSI" : "DEPRESSURIZED • 0.4 PSI"}
            </text>

            {/* Terminal: Industrial Burner Nozzle */}
            <g transform="translate(450, 30)">
              <rect x="0" y="8" width="10" height="24" rx="1" fill="#E5E3DD" stroke="#737373" strokeWidth="1" />
              <path d="M 10,13 L 26,16 L 26,24 L 10,27 Z" fill="#FFFFFF" stroke="#737373" strokeWidth="1" />

              {isOpen ? (
                <g>
                  <path d="M 26,20 C 34,12 42,8 50,16 C 54,20 50,26 42,26 C 38,26 34,23 26,20 Z" fill="#0A0A0A" />
                  <path d="M 26,20 C 30,16 35,15 38,19 C 40,21 38,23 34,23 C 31,23 28,22 26,20 Z" fill="#737373" />
                  <text x="24" y="36" fill="#0A0A0A" fontSize="7" fontFamily="monospace" fontWeight="bold">
                    COMBUSTION
                  </text>
                </g>
              ) : (
                <g>
                  <circle cx="32" cy="20" r="2.5" fill="#A3A3A3" />
                  <text x="18" y="36" fill="#737373" fontSize="7" fontFamily="monospace">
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
              fill={isOpen ? "#0A0A0A" : "#737373"}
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
        
        <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-mono uppercase text-neutral-500 flex items-center gap-1 font-semibold">
              <Gauge className="w-3.5 h-3.5 text-neutral-500" />
              Line Transducer (CH35)
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-bold tabular-nums text-[#0A0A0A]">
                {valve.pressureLinePsi.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-neutral-500">PSI</span>
            </div>
            <span className="text-[10px] font-mono block text-neutral-500">
              {isOpen ? "Nominal Manifold Pressure" : "Depressurized / Bleed Complete"}
            </span>
          </div>

          <div className="relative w-20 h-14 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 100 60" className="w-full h-full">
              <path
                d="M 12,50 A 38,38 0 0,1 88,50"
                fill="none"
                stroke="#E5E3DD"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 12,50 A 38,38 0 0,1 88,50"
                fill="none"
                stroke="#A3A3A3"
                strokeWidth="6"
                strokeOpacity="0.4"
                strokeDasharray={`${dialCircumference * 0.2} ${dialCircumference}`}
                strokeDashoffset={-dialCircumference * 0.35}
              />
              <path
                d="M 12,50 A 38,38 0 0,1 88,50"
                fill="none"
                stroke={isOpen ? "#10B981" : "#E11D48"}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${dialCircumference} ${dialCircumference}`}
                strokeDashoffset={dialOffset}
                className="transition-all duration-300 ease-out"
              />
            </svg>
            <span className="absolute bottom-0 font-mono text-[8px] text-neutral-500 tabular-nums">
              0–100 PSI
            </span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-500 font-mono text-[10px] uppercase flex items-center gap-1">
              <Zap className="w-3 h-3 text-neutral-500" /> Coil Bus
            </span>
            <span className="font-mono font-bold text-[#0A0A0A] tabular-nums">
              {isOpen ? `${valve.coilVoltageVolts}V DC` : '0.0V (Isolated)'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E5E3DD]">
            <span className="text-neutral-500 font-mono text-[10px] uppercase">Safety Interlock</span>
            <span className="font-mono text-neutral-700">&ge; 650 PPM Autonomous</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E5E3DD]">
            <span className="text-neutral-500 font-mono text-[10px] uppercase">Response Tier</span>
            <span className="font-mono text-[#0A0A0A] font-semibold">SIL-2 Hard Realtime</span>
          </div>
        </div>

      </div>

      {/* 6. Industrial Interlocks */}
      <div className="p-3 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] mb-3 space-y-2.5">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E5E3DD]">
          
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLoto}
              className={cn(
                "px-2.5 py-1 rounded border font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors",
                isLotoEngaged
                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                  : "bg-white border-[#D8D5CE] text-[#0A0A0A] hover:bg-[#F3F2EE]"
              )}
              title="Toggle Physical Lockout-Tagout (LOTO) Hinged Safety Cover"
            >
              {isLotoEngaged ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{isLotoEngaged ? 'LOTO COVER DOWN (ENGAGED)' : 'FLIP LOTO COVER DOWN'}</span>
            </button>
            <span className="text-[10px] font-mono text-neutral-500">
              ISO 14118 Guard
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMaintenanceKey}
              className={cn(
                "px-2.5 py-1 rounded border font-mono text-[11px] font-bold flex items-center gap-1.5 transition-colors",
                isMaintenanceKeyTurned
                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                  : "bg-white border-[#D8D5CE] text-[#0A0A0A] hover:bg-[#F3F2EE]"
              )}
              title="Turn physical maintenance key to toggle service bypass lock"
            >
              <Key className="w-3.5 h-3.5" />
              <span>{isMaintenanceKeyTurned ? 'KEY: SERVICE MODE' : 'KEY: RUN POSITION'}</span>
            </button>
          </div>

        </div>

        {isLotoEngaged && (
          <div className="p-2 rounded bg-[#0A0A0A] border border-[#0A0A0A] text-white text-xs font-mono flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>LOTO SAFETY INTERLOCK ACTIVE:</strong> Actuator switch locked under mechanical cover. Disengage LOTO guard before operating fuel valve.
            </span>
          </div>
        )}

      </div>

      {/* 7. Heavy-Duty Actuator Controls */}
      <div className="relative">
        {isLotoEngaged ? (
          <div className="p-4 rounded-lg bg-[#F8F7F4] border-2 border-[#0A0A0A] text-center space-y-2 select-none">
            <div className="flex items-center justify-center gap-2 text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              <span>PHYSICAL LOTO LOCKOUT ENGAGED // ACTUATORS SECURED</span>
            </div>
            <p className="text-[11px] font-mono text-neutral-600">
              Fuel line valve controls locked under physical safety plate. Click &apos;LOTO COVER DOWN&apos; above to disengage.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {isOpen ? (
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <button
                  type="button"
                  onClick={emergencyDirectTrip}
                  className="w-full sm:w-2/3 py-2.5 px-4 rounded-lg border font-mono font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors select-none cursor-pointer bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border-rose-600"
                >
                  <Power className="w-4 h-4" />
                  <span>TRIGGER EMERGENCY TRIP</span>
                </button>

                <button
                  type="button"
                  onClick={() => requestValveAction('CLOSED')}
                  className="w-full sm:w-1/3 py-2.5 px-3 rounded-lg border border-[#D8D5CE] bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] text-xs font-mono font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-neutral-600" />
                  <span>ATM PIN AUTH</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => requestValveAction('OPEN')}
                disabled={isPpmOverCutoff}
                className={cn(
                  "w-full py-2.5 px-4 rounded-lg border font-mono font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors",
                  isPpmOverCutoff
                    ? "bg-[#F3F2EE] border-[#E5E3DD] text-neutral-400 cursor-not-allowed"
                    : "bg-[#0A0A0A] hover:bg-neutral-800 border-[#0A0A0A] text-white"
                )}
                title={isPpmOverCutoff ? 'Gas level exceeds 650 PPM. Reset locked.' : 'Authorize supply re-opening with ATM PIN'}
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {isPpmOverCutoff ? 'RE-OPENING LOCKED (GAS HAZARD ACTIVE)' : 'RESET & ENERGIZE SOLENOID (REQUIRES PIN)'}
                </span>
              </button>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] font-mono text-neutral-500">
                SIL-2 MASTER RELAY TRIP:
              </span>
              <button
                onClick={emergencyDirectTrip}
                disabled={!isOpen}
                className={cn(
                  "px-3 py-1 rounded border text-[11px] font-mono font-bold uppercase flex items-center gap-1.5 transition-colors",
                  isOpen
                    ? "bg-white border-rose-600 text-rose-600 hover:bg-rose-600 hover:text-white"
                    : "bg-[#F8F7F4] border-[#E5E3DD] text-neutral-400 cursor-not-allowed"
                )}
              >
                <AlertTriangle className="w-3 h-3" />
                <span>FORCE DIRECT CUTOFF</span>
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
