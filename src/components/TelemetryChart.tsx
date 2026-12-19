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
import { Activity, Clock, Download, Thermometer, Droplets, Cpu } from 'lucide-react';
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
  const estimatedRsRo = (1.14 - (ppmVal / 2000) * 0.45).toFixed(2);

  return (
    <div className="rounded-lg bg-white p-3 border border-[#D8D5CE] shadow-md text-xs font-mono min-w-[220px] text-[#0A0A0A]">
      <div className="flex items-center justify-between pb-2 border-b border-[#E5E3DD] text-neutral-500">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {label}
        </span>
        <span className={cn(
          "px-2 py-0.5 rounded text-[10px] font-bold border",
          isCritical
            ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
            : isWarning
            ? "bg-[#F3F2EE] text-[#0A0A0A] border-[#0A0A0A]"
            : "bg-[#F8F7F4] text-[#0A0A0A] border-[#E5E3DD]"
        )}>
          {isCritical ? 'CRITICAL' : isWarning ? 'WARNING' : 'SAFE'}
        </span>
      </div>

      <div className="mt-2.5 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-neutral-700">
            <span className="w-2.5 h-0.5 bg-[#059669] inline-block" />
            LPG Concentration:
          </span>
          <span className="font-bold text-[#0A0A0A]">{ppmVal} PPM</span>
        </div>

        {tempItem && (
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-neutral-600">
              <span className="w-2.5 h-0.5 bg-[#EA580C] inline-block" />
              DHT22 Temp:
            </span>
            <span className="font-bold text-[#0A0A0A]">{tempVal}°C</span>
          </div>
        )}

        {humidityItem && (
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-neutral-500">
              <span className="w-2.5 border-b border-dashed border-[#0284C7] inline-block" />
              Rel. Humidity:
            </span>
            <span className="font-bold text-neutral-700">{humidityVal}%</span>
          </div>
        )}

        <div className="pt-1.5 border-t border-[#E5E3DD] flex items-center justify-between text-[11px] text-neutral-600">
          <span className="flex items-center gap-1">
            <Cpu className="w-3 h-3" /> Rs/Ro Baseline:
          </span>
          <span className="font-bold text-[#0A0A0A]">{estimatedRsRo}</span>
        </div>
      </div>
    </div>
  );
};

export const TelemetryChart: React.FC = () => {
  const { telemetryHistory, timeframe, setTimeframe, exportTelemetryCsv, env } = useIoT();

  const [showTemperature, setShowTemperature] = useState<boolean>(true);
  const [showHumidity, setShowHumidity] = useState<boolean>(true);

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
    <div className="scada-panel rounded-xl p-5 border border-[#E5E3DD] bg-white">
      
      {/* Chart Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#E5E3DD]">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] text-[#0A0A0A]">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-mono font-bold text-[#0A0A0A] text-sm sm:text-base flex items-center gap-2">
                REAL-TIME TELEMETRY TREND GRAPH
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#F3F2EE] border border-[#E5E3DD] text-neutral-700">
                  DUAL-AXIS
                </span>
              </h3>
              <p className="text-[11px] font-mono text-neutral-500">
                Synchronized Gas Concentration (PPM) vs Ambient Telemetry
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#F8F7F4] border border-[#E5E3DD] rounded-lg">
            {timeOptions.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setTimeframe(opt.key)}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors",
                  timeframe === opt.key
                    ? "bg-[#0A0A0A] text-white font-bold"
                    : "text-neutral-600 hover:text-[#0A0A0A]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={exportTelemetryCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D5CE] bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] text-xs font-mono font-medium transition-colors"
            title="Download continuous rolling readings CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Secondary Y-Axis Toggles & Rs/Ro Pill */}
      <div className="mt-4 mb-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-neutral-500 text-[11px] uppercase">Secondary Y-Axis:</span>
          
          <button
            onClick={() => setShowTemperature(!showTemperature)}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors text-xs",
              showTemperature
                ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                : "bg-[#F8F7F4] border-[#E5E3DD] text-neutral-500 hover:text-[#0A0A0A]"
            )}
          >
            <Thermometer className="w-3.5 h-3.5" />
            <span>Temp (°C)</span>
          </button>

          <button
            onClick={() => setShowHumidity(!showHumidity)}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors text-xs",
              showHumidity
                ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                : "bg-[#F8F7F4] border-[#E5E3DD] text-neutral-500 hover:text-[#0A0A0A]"
            )}
          >
            <Droplets className="w-3.5 h-3.5" />
            <span>Humidity (%)</span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] text-neutral-700 text-[11px]">
          <span>Rs/Ro Ratio: <strong className="text-[#0A0A0A]">{env.rsRoRatio.toFixed(2)}</strong></span>
          <span className="text-neutral-500 hidden sm:inline">(Thermal Baseline)</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-neutral-600 mb-2 px-1">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-[#0A0A0A] font-semibold">
            <span className="w-3 h-0.5 bg-[#059669] inline-block"></span>
            LPG Concentration (PPM)
          </span>
          {showTemperature && (
            <span className="flex items-center gap-1.5 text-neutral-600">
              <span className="w-3 h-0.5 bg-[#EA580C] inline-block"></span>
              Temperature (°C)
            </span>
          )}
          {showHumidity && (
            <span className="flex items-center gap-1.5 text-neutral-500">
              <span className="w-3 border-b border-dashed border-[#0284C7] inline-block"></span>
              Humidity (%)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-neutral-600">
            <span className="w-3 border-b border-dashed border-[#D97706] inline-block"></span>
            250 PPM Warn
          </span>
          <span className="flex items-center gap-1.5 text-[#0A0A0A] font-semibold">
            <span className="w-3 border-b-2 border-[#E11D48] inline-block"></span>
            650 PPM Auto-Cutoff
          </span>
        </div>
      </div>

      {/* Main Recharts Container */}
      <div className="h-72 sm:h-80 w-full mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 15, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DD" vertical={false} />

            <XAxis
              dataKey="timeLabel"
              stroke="#737373"
              tick={{ fill: '#525252', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
              tickLine={{ stroke: '#D4D2CC' }}
            />

            <YAxis
              yAxisId="ppmAxis"
              domain={[0, 1500]}
              stroke="#059669"
              tick={{ fill: '#0A0A0A', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
              tickLine={{ stroke: '#D4D2CC' }}
              unit=" PPM"
            />

            {(showTemperature || showHumidity) && (
              <YAxis
                yAxisId="envAxis"
                orientation="right"
                domain={showHumidity ? [10, 100] : [15, 45]}
                stroke="#0284C7"
                tick={{ fill: '#525252', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
                tickLine={{ stroke: '#D4D2CC' }}
              />
            )}

            <Tooltip content={<CustomTooltip />} />

            <ReferenceLine
              yAxisId="ppmAxis"
              stroke="#D97706"
              strokeDasharray="4 4"
              y={250}
              label={{
                value: '250 PPM WARNING',
                fill: '#B45309',
                fontSize: 10,
                position: 'insideBottomLeft',
                fontFamily: 'ui-monospace, monospace',
              }}
            />

            <ReferenceLine
              yAxisId="ppmAxis"
              stroke="#E11D48"
              strokeWidth={1.5}
              y={650}
              label={{
                value: '650 PPM AUTO-CUTOFF THRESHOLD',
                fill: '#E11D48',
                fontSize: 10,
                position: 'insideTopRight',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 700,
              }}
            />

            <Line
              yAxisId="ppmAxis"
              type="monotone"
              dataKey="ppm"
              name="LPG Concentration"
              stroke="#059669"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: '#059669', stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />

            {showTemperature && (
              <Line
                yAxisId="envAxis"
                type="monotone"
                dataKey="temperature"
                name="Ambient Temperature"
                stroke="#EA580C"
                strokeWidth={1.6}
                dot={false}
                activeDot={{ r: 4, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            )}

            {showHumidity && (
              <Line
                yAxisId="envAxis"
                type="monotone"
                dataKey="humidity"
                name="Relative Humidity"
                stroke="#0284C7"
                strokeWidth={1.6}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{ r: 4, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
};
