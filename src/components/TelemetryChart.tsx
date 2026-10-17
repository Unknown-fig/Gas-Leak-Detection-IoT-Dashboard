import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { Activity, Clock, Download, Thermometer, Droplets, Cpu, Sparkles } from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import type { TimeframeSelection } from '@/types/iot';
import { cn } from '@/lib/utils';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    color: string;
    dataKey: string;
  }>;
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;

  const ppmItem = payload.find((p) => p.dataKey === 'ppm');
  const tempItem = payload.find((p) => p.dataKey === 'temperature');
  const humidityItem = payload.find((p) => p.dataKey === 'humidity');

  const ppmVal = ppmItem ? Number(ppmItem.value) : 0;
  const tempVal = tempItem ? Number(tempItem.value) : 0;
  const humidityVal = humidityItem ? Number(humidityItem.value) : 0;

  const isCritical = ppmVal >= 650;
  const isWarning = ppmVal >= 250 && ppmVal < 650;

  // Estimated Rs/Ro resistance ratio at this data point
  const estimatedRsRo = (1.14 - (ppmVal / 2000) * 0.45).toFixed(2);

  return (
    <div className="rounded-2xl glass-panel p-3.5 border border-slate-700/80 shadow-2xl text-xs font-mono min-w-[230px]">
      <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-slate-400">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3 text-cyan-400" />
          {label}
        </span>
        <span className={cn(
          "px-2 py-0.5 rounded text-[10px] font-bold border",
          isCritical
            ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
            : isWarning
            ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
            : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
        )}>
          {isCritical ? 'CRITICAL' : isWarning ? 'WARNING' : 'SAFE'}
        </span>
      </div>

      <div className="mt-2.5 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            LPG Concentration:
          </span>
          <span className={cn(
            "font-bold",
            isCritical ? "text-rose-400" : isWarning ? "text-amber-400" : "text-emerald-400"
          )}>
            {ppmVal} PPM
          </span>
        </div>

        {tempItem && (
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
              DHT22 Temp:
            </span>
            <span className="font-bold text-orange-400">
              {tempVal}°C
            </span>
          </div>
        )}

        {humidityItem && (
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              Rel. Humidity:
            </span>
            <span className="font-bold text-cyan-400">
              {humidityVal}%
            </span>
          </div>
        )}

        <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-purple-300">
          <span className="flex items-center gap-1 text-slate-400">
            <Cpu className="w-3 h-3 text-purple-400" /> Rs/Ro Baseline:
          </span>
          <span className="font-bold font-mono">
            {estimatedRsRo}
          </span>
        </div>
      </div>
    </div>
  );
};

export const TelemetryChart: React.FC = () => {
  const { telemetryHistory, timeframe, setTimeframe, exportTelemetryCsv, env } = useIoT();

  // Secondary Y-axis DHT22 metric toggles
  const [showTemperature, setShowTemperature] = useState<boolean>(true);
  const [showHumidity, setShowHumidity] = useState<boolean>(true);

  // Pick dataset based on timeframe: 1m, 5m, 15m, 1h
  const chartData =
    timeframe === '1m'
      ? telemetryHistory.live1m
      : timeframe === '5m'
      ? telemetryHistory.min5
      : timeframe === '15m'
      ? telemetryHistory.min15
      : telemetryHistory.hour1;

  const timeOptions: { key: TimeframeSelection; label: string }[] = [
    { key: '1m', label: '1m (Live)' },
    { key: '5m', label: '5m' },
    { key: '15m', label: '15m' },
    { key: '1h', label: '1h' },
  ];

  return (
    <div className="scada-panel rounded-xl p-5 border border-slate-800 bg-slate-900">
      
      {/* Chart Header & Action Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800/60">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-slate-100 text-base sm:text-lg flex items-center gap-2">
                Real-Time Telemetry Trend Graph
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  DUAL-AXIS
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Synchronized LPG Concentration (PPM) vs DHT22 Environmental Telemetry
              </p>
            </div>
          </div>
        </div>

        {/* Timeframe Controls & One-Click CSV Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          
          {/* Time-Window Selectors: 1m, 5m, 15m, 1h */}
          <div className="flex items-center gap-1 p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
            {timeOptions.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setTimeframe(opt.key)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all",
                  timeframe === opt.key
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-850"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Export Telemetry Readings CSV */}
          <button
            onClick={exportTelemetryCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-slate-100 text-xs font-mono font-medium transition-all active:scale-95"
            title="Download continuous rolling readings CSV for current timeframe"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Secondary Y-Axis Toggles & Rs/Ro Correlation Status Banner */}
      <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        
        {/* Toggleable secondary Y-axis metrics */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-400 text-[11px] uppercase">Secondary Y-Axis:</span>
          
          <button
            onClick={() => setShowTemperature(!showTemperature)}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all text-xs",
              showTemperature
                ? "bg-orange-500/15 border-orange-500/40 text-orange-300 shadow-sm shadow-orange-950"
                : "bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300"
            )}
            title="Toggle DHT22 Temperature Curve"
          >
            <Thermometer className="w-3.5 h-3.5 text-orange-400" />
            <span>Temp (°C)</span>
            <span className={cn("w-1.5 h-1.5 rounded-full", showTemperature ? "bg-orange-400" : "bg-slate-600")} />
          </button>

          <button
            onClick={() => setShowHumidity(!showHumidity)}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all text-xs",
              showHumidity
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300 shadow-sm shadow-cyan-950"
                : "bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300"
            )}
            title="Toggle DHT22 Relative Humidity Curve"
          >
            <Droplets className="w-3.5 h-3.5 text-cyan-400" />
            <span>Humidity (%)</span>
            <span className={cn("w-1.5 h-1.5 rounded-full", showHumidity ? "bg-cyan-400" : "bg-slate-600")} />
          </button>
        </div>

        {/* Rs/Ro Sensor Resistance Correlation Pill */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-purple-950/40 border border-purple-800/60 text-purple-200 text-[11px]">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Rs/Ro Ratio: <strong>{env.rsRoRatio.toFixed(2)}</strong></span>
          <span className="text-purple-400/80 hidden sm:inline">(Temp & Humidity Thermal Equilibrium)</span>
        </div>
      </div>

      {/* Threshold Guidelines Note */}
      <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 mb-2 px-1">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-3 h-0.5 bg-emerald-400 inline-block"></span>
            LPG Concentration (PPM)
          </span>
          {showTemperature && (
            <span className="flex items-center gap-1.5 text-orange-400">
              <span className="w-3 h-0.5 bg-orange-400 inline-block"></span>
              Temperature (°C)
            </span>
          )}
          {showHumidity && (
            <span className="flex items-center gap-1.5 text-cyan-400">
              <span className="w-3 h-0.5 bg-cyan-400 inline-block"></span>
              Humidity (%)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-amber-400">
            <span className="w-3 border-b border-dashed border-amber-400 inline-block"></span>
            250 PPM Warn
          </span>
          <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
            <span className="w-3 border-b-2 border-rose-500 inline-block"></span>
            650 PPM Auto-Cutoff
          </span>
        </div>
      </div>

      {/* Main Recharts Container */}
      <div className="h-72 sm:h-80 w-full mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 15, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />

            {/* X Axis */}
            <XAxis
              dataKey="timeLabel"
              stroke="#64748b"
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
              tickLine={{ stroke: '#334155' }}
            />

            {/* Left Y-Axis: Gas PPM */}
            <YAxis
              yAxisId="ppmAxis"
              domain={[0, 1500]}
              stroke="#10b981"
              tick={{ fill: '#10b981', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
              tickLine={{ stroke: '#334155' }}
              unit=" PPM"
            />

            {/* Right Secondary Y-Axis: Temperature / Humidity */}
            {(showTemperature || showHumidity) && (
              <YAxis
                yAxisId="envAxis"
                orientation="right"
                domain={showHumidity ? [10, 100] : [15, 45]}
                stroke="#38bdf8"
                tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
                tickLine={{ stroke: '#334155' }}
              />
            )}

            <Tooltip content={<CustomTooltip />} />

            {/* Horizontal Threshold Guideline: Warning at 250 PPM */}
            <ReferenceLine
              yAxisId="ppmAxis"
              stroke="#f59e0b"
              strokeDasharray="4 4"
              y={250}
              label={{
                value: '250 PPM WARNING',
                fill: '#f59e0b',
                fontSize: 10,
                position: 'insideBottomLeft',
                fontFamily: 'ui-monospace, monospace',
              }}
            />

            {/* Horizontal Threshold Guideline: Critical Cutoff at 650 PPM */}
            <ReferenceLine
              yAxisId="ppmAxis"
              stroke="#f43f5e"
              strokeWidth={2}
              y={650}
              label={{
                value: '650 PPM AUTO-CUTOFF THRESHOLD',
                fill: '#f43f5e',
                fontSize: 10,
                position: 'insideTopRight',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 700,
              }}
            />

            {/* Primary Curve: LPG Gas Concentration */}
            <Line
              yAxisId="ppmAxis"
              type="monotone"
              dataKey="ppm"
              name="LPG Concentration"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
              isAnimationActive={false}
            />

            {/* Secondary Curve: Temperature (°C) */}
            {showTemperature && (
              <Line
                yAxisId="envAxis"
                type="monotone"
                dataKey="temperature"
                name="Ambient Temperature"
                stroke="#fb923c"
                strokeWidth={1.8}
                dot={false}
                activeDot={{ r: 4, fill: '#fb923c', stroke: '#fff', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            )}

            {/* Secondary Curve: Humidity (%) */}
            {showHumidity && (
              <Line
                yAxisId="envAxis"
                type="monotone"
                dataKey="humidity"
                name="Relative Humidity"
                stroke="#38bdf8"
                strokeWidth={1.8}
                strokeDasharray="3 3"
                dot={false}
                activeDot={{ r: 4, fill: '#38bdf8', stroke: '#fff', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
};
