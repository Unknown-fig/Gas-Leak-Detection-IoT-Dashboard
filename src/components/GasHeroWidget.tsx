import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Flame,
  ShieldAlert,
  Gauge,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { cn } from '@/lib/utils';

export const GasHeroWidget: React.FC = () => {
  const { gasReading } = useIoT();
  const { ppm, rocPerSec, hazardLevel, lelPercentage, peakPpmToday, adcRaw, sensorVoltage } = gasReading;

  // Arc Gauge Geometry Calculations (260 degree sweep)
  const radius = 105;
  const cx = 150;
  const cy = 135;
  const strokeWidth = 14;

  const circumference = 2 * Math.PI * radius;
  const totalArcRatio = 260 / 360;
  const totalArcLength = circumference * totalArcRatio;

  // Scale Segments (0 to 2000 PPM):
  const safeArcLength = totalArcLength * (249 / 2000);
  const warnArcLength = totalArcLength * (400 / 2000);
  const critArcLength = totalArcLength * (1351 / 2000);

  const clampedPpm = Math.min(2000, Math.max(0, ppm));
  const valueRatio = clampedPpm / 2000;
  const filledArcLength = totalArcLength * valueRatio;
  const strokeDashoffset = totalArcLength - filledArcLength;

  const isWarning = hazardLevel === 'WARNING';
  const isCritical = hazardLevel === 'CRITICAL';

  // Strict Functional Color Signaling
  const activeColor = isCritical ? '#e11d48' : isWarning ? '#f59e0b' : '#10b981';

  return (
    <div className={cn(
      "scada-panel rounded-xl p-5 transition-all duration-200 relative bg-slate-900 border",
      isCritical
        ? "border-rose-700 safety-crimson-strobe"
        : isWarning
        ? "border-amber-700/80"
        : "border-slate-800"
    )}>
      
      {/* 1. Header Toolbar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className={cn(
            "p-2 rounded bg-slate-950 border text-xs font-mono font-bold",
            isCritical
              ? "border-rose-700 text-rose-300"
              : isWarning
              ? "border-amber-700 text-amber-300"
              : "border-slate-800 text-slate-300"
          )}>
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-mono font-bold text-slate-100 text-sm sm:text-base flex items-center gap-2 tracking-tight">
              GAS CONCENTRATION MONITOR
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                MQ-6 • GPIO 34
              </span>
            </h2>
            <p className="text-[11px] font-mono text-slate-400">
              Calibrated Liquefied Petroleum Gas (LPG) Density
            </p>
          </div>
        </div>

        {/* 3-Tier State Badge (Color used strictly as alarm indicator) */}
        <div className={cn(
          "flex items-center gap-1.5 px-2.5 py-1 rounded border text-xs font-mono font-bold uppercase",
          isCritical
            ? "bg-rose-950 border-rose-600 text-rose-200"
            : isWarning
            ? "bg-amber-950/80 border-amber-600 text-amber-200"
            : "bg-slate-950 border-slate-800 text-slate-300"
        )}>
          {isCritical ? (
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          ) : isWarning ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          )}
          <span>{hazardLevel}</span>
        </div>
      </div>

      {/* 2. Utilitarian Matte Arc Instrument */}
      <div className="flex flex-col items-center justify-center my-3 relative">
        <div className="relative w-72 h-56 flex items-center justify-center">
          
          <svg className="w-full h-full" viewBox="0 0 300 220">
            {/* Background Muted Track */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#090e17"
              strokeWidth={strokeWidth}
              strokeDasharray={`${totalArcLength} ${circumference}`}
              strokeLinecap="butt"
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Segment Zone 1: Safe Band (0–249 PPM) */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#1e293b"
              strokeWidth={strokeWidth - 4}
              strokeDasharray={`${safeArcLength} ${circumference}`}
              strokeDashoffset={0}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Segment Zone 2: Warning Band (250–649 PPM) */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#334155"
              strokeWidth={strokeWidth - 4}
              strokeDasharray={`${warnArcLength} ${circumference}`}
              strokeDashoffset={-safeArcLength}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Segment Zone 3: Critical Cutoff Band (650–2000 PPM) */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#1e293b"
              strokeWidth={strokeWidth - 4}
              strokeDasharray={`${critArcLength} ${circumference}`}
              strokeDashoffset={-(safeArcLength + warnArcLength)}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Precise Scale Reference Tick: 250 PPM (Warning Threshold) */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#d97706"
              strokeWidth={strokeWidth + 2}
              strokeDasharray={`3 ${circumference}`}
              strokeDashoffset={-safeArcLength}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Precise Scale Reference Tick: 650 PPM (Cutoff Threshold) */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#e11d48"
              strokeWidth={strokeWidth + 4}
              strokeDasharray={`4 ${circumference}`}
              strokeDashoffset={-(safeArcLength + warnArcLength)}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Dynamic Telemetry Sweeping Arc */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={activeColor}
              strokeWidth={strokeWidth}
              strokeDasharray={`${totalArcLength} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="butt"
              transform={`rotate(140 ${cx} ${cy})`}
              className="transition-all duration-300 ease-out"
            />
          </svg>

          {/* Central Digital Readout (Strict Tabular Digits) */}
          <div className="absolute top-[62px] flex flex-col items-center justify-center text-center select-none">
            <span className="text-[10px] font-mono tracking-wider text-slate-400 uppercase font-semibold flex items-center gap-1">
              <Gauge className="w-3 h-3 text-slate-400" /> CONCENTRATION
            </span>
            <div className="flex items-baseline gap-1 my-0.5">
              <span className={cn(
                "text-5xl sm:text-6xl font-bold font-mono tracking-tight tabular-nums",
                isCritical ? "text-rose-400" : isWarning ? "text-amber-400" : "text-slate-100"
              )}>
                {ppm}
              </span>
              <span className="text-sm font-bold text-slate-400 font-mono">PPM</span>
            </div>
            
            {/* Rate of Change Pill (Tabular Figures) */}
            <div className="mt-1">
              {Math.abs(rocPerSec) <= 0.1 ? (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 font-mono text-[11px] tabular-nums">
                  <Minus className="w-3 h-3 text-slate-500" />
                  <span>0.0 PPM/s</span>
                  <span className="text-[10px] text-slate-400">(Steady)</span>
                </div>
              ) : rocPerSec > 0 ? (
                <div className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-mono text-[11px] font-bold border tabular-nums",
                  rocPerSec > 5
                    ? "bg-rose-950 border-rose-700 text-rose-300"
                    : "bg-amber-950/60 border-amber-800 text-amber-300"
                )}>
                  <TrendingUp className="w-3 h-3" />
                  <span>+{rocPerSec.toFixed(1)} PPM/s</span>
                  <span className="text-[10px] opacity-80">{rocPerSec > 5 ? "(Rapid Leak)" : "(Rising)"}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[11px] font-semibold tabular-nums">
                  <TrendingDown className="w-3 h-3 text-slate-400" />
                  <span>{rocPerSec.toFixed(1)} PPM/s</span>
                  <span className="text-[10px] text-slate-400">(Venting)</span>
                </div>
              )}
            </div>
          </div>

          {/* Scale Markings */}
          <div className="absolute bottom-2 left-5 text-[10px] font-mono text-slate-400 tabular-nums">
            0 <span className="text-slate-400 font-normal">SAFE</span>
          </div>
          <div className="absolute bottom-9 left-14 text-[10px] font-mono text-amber-400 font-bold tabular-nums">
            250 <span className="text-[8px] text-slate-400">WARN</span>
          </div>
          <div className="absolute top-1 text-[10px] font-mono text-rose-400 font-bold bg-slate-950 px-2 py-0.5 rounded border border-rose-900 tabular-nums">
            650 <span className="text-[8px]">CUTOFF</span>
          </div>
          <div className="absolute bottom-2 right-5 text-[10px] font-mono text-slate-400 tabular-nums">
            2000 <span className="text-slate-400 font-normal">MAX</span>
          </div>

        </div>
      </div>

      {/* 3. Safety Matrix Status Ribbon (Utilitarian Dividing Lines) */}
      <div className="grid grid-cols-3 divide-x divide-slate-800 mb-3 py-1.5 px-2 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-center">
        <div className="flex items-center gap-1.5 justify-center text-slate-300">
          <span className="w-2 h-2 rounded-full bg-slate-400" />
          <span>NOMINAL (0–249)</span>
        </div>
        <div className="flex items-center gap-1.5 justify-center text-slate-300">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span>ELEVATED (250–649)</span>
        </div>
        <div className="flex items-center gap-1.5 justify-center text-rose-300">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          <span>EMERGENCY (&ge;650)</span>
        </div>
      </div>

      {/* 4. Functional Alarm Banner (Displays only on Warning or Critical) */}
      {(isCritical || isWarning) && (
        <div className={cn(
          "rounded p-2.5 mb-3 border text-xs font-mono",
          isCritical
            ? "bg-rose-950/80 border-rose-700 text-rose-200"
            : "bg-amber-950/60 border-amber-700 text-amber-200"
        )}>
          <div className="flex items-center gap-2">
            {isCritical ? (
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span className="font-bold">
              {isCritical
                ? 'EMERGENCY: GAS CEILING BREACHED (≥ 650 PPM). AUTONOMOUS SOLENOID CUTOFF TRIP ENGAGED.'
                : 'WARNING: HYDROCARBON ACCUMULATION DETECTED (≥ 250 PPM). VENTILATION ENGAGED.'}
            </span>
          </div>
        </div>
      )}

      {/* 5. Lower Metrics Strip: LEL%, Today Peak, Cutoff Margin, Raw ADC (Rigid Tabular Grid) */}
      <div className="grid grid-cols-4 gap-2 pt-2.5 border-t border-slate-800 text-center font-mono">
        
        <div className="p-2 rounded bg-slate-950 border border-slate-800">
          <span className="text-[9px] uppercase text-slate-400 block">L.E.L.</span>
          <span className="text-sm font-bold text-slate-200 tabular-nums block">
            {lelPercentage.toFixed(1)}%
          </span>
          <span className="text-[9px] text-slate-400 block">Lower Expl.</span>
        </div>

        <div className="p-2 rounded bg-slate-950 border border-slate-800">
          <span className="text-[9px] uppercase text-slate-400 block">Peak 24h</span>
          <span className="text-sm font-bold text-amber-400 tabular-nums block">
            {peakPpmToday} <span className="text-[9px]">PPM</span>
          </span>
          <span className="text-[9px] text-slate-400 block">Maximum</span>
        </div>

        <div className="p-2 rounded bg-slate-950 border border-slate-800">
          <span className="text-[9px] uppercase text-slate-400 block">Cutoff Delta</span>
          <span className={cn(
            "text-sm font-bold tabular-nums block",
            ppm >= 650 ? "text-rose-400" : "text-emerald-400"
          )}>
            {ppm >= 650 ? 'TRIPPED' : `-${650 - ppm} PPM`}
          </span>
          <span className="text-[9px] text-slate-400 block">Threshold 650</span>
        </div>

        <div className="p-2 rounded bg-slate-950 border border-slate-800">
          <span className="text-[9px] uppercase text-slate-400 block">ADC Voltage</span>
          <span className="text-sm font-bold text-slate-200 tabular-nums block">
            {sensorVoltage ? sensorVoltage.toFixed(2) : '1.18'}V
          </span>
          <span className="text-[9px] text-slate-400 block">Raw {adcRaw || 549}</span>
        </div>

      </div>

    </div>
  );
};
