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
  const { gasReading, device } = useIoT();
  const isUno = device.deviceId.startsWith('ARDUINO');
  const { ppm, rocPerSec, hazardLevel, lelPercentage, peakPpmToday, adcRaw, sensorVoltage } = gasReading;

  // Arc Gauge Geometry Calculations (260 degree sweep)
  const radius = 105;
  const cx = 150;
  const cy = 135;
  const strokeWidth = 14;

  const circumference = 2 * Math.PI * radius;
  const totalArcRatio = 260 / 360;
  const totalArcLength = circumference * totalArcRatio;

  const safeArcLength = totalArcLength * (249 / 2000);
  const warnArcLength = totalArcLength * (400 / 2000);
  const critArcLength = totalArcLength * (1351 / 2000);

  const clampedPpm = Math.min(2000, Math.max(0, ppm));
  const valueRatio = clampedPpm / 2000;
  const filledArcLength = totalArcLength * valueRatio;
  const strokeDashoffset = totalArcLength - filledArcLength;

  const isWarning = hazardLevel === 'WARNING';
  const isCritical = hazardLevel === 'CRITICAL';

  return (
    <div className={cn(
      "scada-panel rounded-xl p-5 transition-all duration-200 relative bg-white border",
      isCritical
        ? "border-[#0A0A0A] ring-2 ring-[#0A0A0A]"
        : isWarning
        ? "border-[#0A0A0A]"
        : "border-[#E5E3DD]"
    )}>
      
      {/* 1. Header Toolbar */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E3DD]">
        <div className="flex items-center gap-2.5">
          <div className={cn(
            "p-2 rounded-lg border text-xs font-mono font-bold",
            isCritical ? "bg-[#0A0A0A] border-[#0A0A0A] text-white" : "bg-[#F8F7F4] border-[#E5E3DD] text-[#0A0A0A]"
          )}>
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-mono font-bold text-[#0A0A0A] text-sm sm:text-base flex items-center gap-2 tracking-tight">
              GAS CONCENTRATION MONITOR
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#F3F2EE] border border-[#E5E3DD] text-neutral-700">
                {isUno ? 'MQ-2 • PIN A0' : 'MQ-6 • GPIO 34'}
              </span>
            </h2>
            <p className="text-[11px] font-mono text-neutral-500">
              Calibrated Liquefied Petroleum Gas (LPG) Density
            </p>
          </div>
        </div>

        {/* 3-Tier Monochrome Status Badge */}
        <div className={cn(
          "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold uppercase",
          isCritical
            ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
            : isWarning
            ? "bg-[#F3F2EE] border-[#0A0A0A] text-[#0A0A0A]"
            : "bg-[#F8F7F4] border-[#E5E3DD] text-[#0A0A0A]"
        )}>
          {isCritical ? (
            <ShieldAlert className="w-3.5 h-3.5" />
          ) : isWarning ? (
            <AlertTriangle className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          <span>{hazardLevel}</span>
        </div>
      </div>

      {/* 2. Monochrome Arc Instrument */}
      <div className="flex flex-col items-center justify-center my-3 relative">
        <div className="relative w-72 h-56 flex items-center justify-center">
          
          <svg className="w-full h-full" viewBox="0 0 300 220">
            {/* Background Track */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#F3F2EE"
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
              stroke="#10B981"
              strokeOpacity="0.28"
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
              stroke="#F59E0B"
              strokeOpacity="0.32"
              strokeWidth={strokeWidth - 4}
              strokeDasharray={`${warnArcLength} ${circumference}`}
              strokeDashoffset={-safeArcLength}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Segment Zone 3: Critical Band (650–2000 PPM) */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#F43F5E"
              strokeOpacity="0.25"
              strokeWidth={strokeWidth - 4}
              strokeDasharray={`${critArcLength} ${circumference}`}
              strokeDashoffset={-(safeArcLength + warnArcLength)}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Reference Tick: 250 PPM */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#D97706"
              strokeWidth={strokeWidth + 2}
              strokeDasharray={`3 ${circumference}`}
              strokeDashoffset={-safeArcLength}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Reference Tick: 650 PPM */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#E11D48"
              strokeWidth={strokeWidth + 4}
              strokeDasharray={`4 ${circumference}`}
              strokeDashoffset={-(safeArcLength + warnArcLength)}
              transform={`rotate(140 ${cx} ${cy})`}
            />

            {/* Dynamic Sweeping Arc */}
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={isCritical ? '#E11D48' : isWarning ? '#F59E0B' : '#10B981'}
              strokeWidth={strokeWidth}
              strokeDasharray={`${totalArcLength} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="butt"
              transform={`rotate(140 ${cx} ${cy})`}
              className="transition-all duration-300 ease-out"
            />
          </svg>

          {/* Central Digital Readout */}
          <div className="absolute top-[62px] flex flex-col items-center justify-center text-center select-none">
            <span className="text-[10px] font-mono tracking-wider text-neutral-500 uppercase font-semibold flex items-center gap-1">
              <Gauge className="w-3 h-3 text-neutral-500" /> CONCENTRATION
            </span>
            <div className="flex items-baseline gap-1 my-0.5">
              <span className="text-5xl sm:text-6xl font-bold font-mono tracking-tight tabular-nums text-[#0A0A0A]">
                {ppm}
              </span>
              <span className="text-sm font-bold text-neutral-500 font-mono">PPM</span>
            </div>
            
            {/* Rate of Change Pill */}
            <div className="mt-1">
              {Math.abs(rocPerSec) <= 0.1 ? (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#F8F7F4] border border-[#E5E3DD] text-neutral-600 font-mono text-[11px] tabular-nums">
                  <Minus className="w-3 h-3 text-neutral-500" />
                  <span>0.0 PPM/s</span>
                  <span className="text-[10px] text-neutral-500">(Steady)</span>
                </div>
              ) : rocPerSec > 0 ? (
                <div className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-mono text-[11px] font-bold border tabular-nums",
                  rocPerSec > 5
                    ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                    : "bg-[#F3F2EE] border-[#0A0A0A] text-[#0A0A0A]"
                )}>
                  <TrendingUp className="w-3 h-3" />
                  <span>+{rocPerSec.toFixed(1)} PPM/s</span>
                  <span className="text-[10px] opacity-80">{rocPerSec > 5 ? "(Rapid)" : "(Rising)"}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#F8F7F4] border border-[#E5E3DD] text-[#0A0A0A] font-mono text-[11px] font-semibold tabular-nums">
                  <TrendingDown className="w-3 h-3 text-neutral-500" />
                  <span>{rocPerSec.toFixed(1)} PPM/s</span>
                  <span className="text-[10px] text-neutral-500">(Venting)</span>
                </div>
              )}
            </div>
          </div>

          {/* Scale Markings */}
          <div className="absolute bottom-2 left-5 text-[10px] font-mono text-neutral-600 tabular-nums">
            0 <span className="text-neutral-500 font-normal">SAFE</span>
          </div>
          <div className="absolute bottom-9 left-14 text-[10px] font-mono text-[#0A0A0A] font-bold tabular-nums">
            250 <span className="text-[8px] text-neutral-500">WARN</span>
          </div>
          <div className="absolute top-1 text-[10px] font-mono text-white font-bold bg-[#0A0A0A] px-2 py-0.5 rounded border border-[#0A0A0A] tabular-nums">
            650 <span className="text-[8px]">CUTOFF</span>
          </div>
          <div className="absolute bottom-2 right-5 text-[10px] font-mono text-neutral-600 tabular-nums">
            2000 <span className="text-neutral-500 font-normal">MAX</span>
          </div>

        </div>
      </div>

      {/* 3. Safety Matrix Status Ribbon */}
      <div className="grid grid-cols-3 divide-x divide-[#E5E3DD] mb-3 py-1.5 px-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] text-[10px] font-mono text-center">
        <div className="flex items-center gap-1.5 justify-center text-neutral-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>NOMINAL (0–249)</span>
        </div>
        <div className="flex items-center gap-1.5 justify-center text-neutral-700">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span>ELEVATED (250–649)</span>
        </div>
        <div className="flex items-center gap-1.5 justify-center text-[#0A0A0A] font-bold">
          <span className="w-2 h-2 rounded-full bg-rose-600" />
          <span>EMERGENCY (&ge;650)</span>
        </div>
      </div>

      {/* 4. Functional Alarm Banner */}
      {(isCritical || isWarning) && (
        <div className={cn(
          "rounded-lg p-2.5 mb-3 border text-xs font-mono",
          isCritical
            ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
            : "bg-[#F3F2EE] border-[#0A0A0A] text-[#0A0A0A]"
        )}>
          <div className="flex items-center gap-2">
            {isCritical ? (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-bold">
              {isCritical
                ? 'EMERGENCY: GAS CEILING BREACHED (≥ 650 PPM). AUTONOMOUS SOLENOID CUTOFF TRIP ENGAGED.'
                : 'WARNING: HYDROCARBON ACCUMULATION DETECTED (≥ 250 PPM). VENTILATION ENGAGED.'}
            </span>
          </div>
        </div>
      )}

      {/* 5. Lower Metrics Strip */}
      <div className="grid grid-cols-4 gap-2 pt-2.5 border-t border-[#E5E3DD] text-center font-mono">
        
        <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD]">
          <span className="text-[9px] uppercase text-neutral-500 block">L.E.L.</span>
          <span className="text-sm font-bold text-[#0A0A0A] tabular-nums block">
            {lelPercentage.toFixed(1)}%
          </span>
          <span className="text-[9px] text-neutral-500 block">Lower Expl.</span>
        </div>

        <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD]">
          <span className="text-[9px] uppercase text-neutral-500 block">Peak 24h</span>
          <span className="text-sm font-bold text-[#0A0A0A] tabular-nums block">
            {peakPpmToday} <span className="text-[9px] text-neutral-500">PPM</span>
          </span>
          <span className="text-[9px] text-neutral-500 block">Maximum</span>
        </div>

        <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD]">
          <span className="text-[9px] uppercase text-neutral-500 block">Cutoff Delta</span>
          <span className={cn(
            "text-sm font-bold tabular-nums block",
            ppm >= 650 ? "text-[#0A0A0A] underline" : "text-[#0A0A0A]"
          )}>
            {ppm >= 650 ? 'TRIPPED' : `-${650 - ppm} PPM`}
          </span>
          <span className="text-[9px] text-neutral-500 block">Threshold 650</span>
        </div>

        <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD]">
          <span className="text-[9px] uppercase text-neutral-500 block">ADC Voltage</span>
          <span className="text-sm font-bold text-[#0A0A0A] tabular-nums block">
            {sensorVoltage ? sensorVoltage.toFixed(2) : '1.18'}V
          </span>
          <span className="text-[9px] text-neutral-500 block">Raw {adcRaw || 549}</span>
        </div>

      </div>

    </div>
  );
};
