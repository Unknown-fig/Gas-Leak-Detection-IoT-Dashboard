import React, { useState } from 'react';
import {
  Cpu,
  Radio,
  FileCode2,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Flame,
  AlertTriangle,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { cn } from '@/lib/utils';

export const EnvironmentalCards: React.FC = () => {
  const { env, gasReading, device, triggerSensorWarmup } = useIoT();
  const [showPacketInspector, setShowPacketInspector] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);

  const isFanActive = env.exhaustFanActive;
  const isPreheating = device.warmup.isWarmingUp;
  const preheatRemaining = device.warmup.warmupSecondsRemaining;
  const isReconnecting = device.connectionStatus === 'STALE' || device.connectionStatus === 'OFFLINE';

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(device.diagnostics.lastRawPayloadJson);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  return (
    <div className="scada-panel rounded-xl border border-slate-800 bg-slate-900 overflow-hidden shadow-sm">
      
      {/* 1. Header Toolbar */}
      <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-slate-400"></span>
          <span className="font-mono font-bold tracking-wider text-slate-200 uppercase text-[11px]">
            BUS TELEMETRY // HARDWARE ACQUISITION STRIP
          </span>
          <span className="text-slate-600">|</span>
          <span className="font-mono text-slate-400 text-[11px]">
            NODE: <span className="text-slate-200 font-semibold">{device.deviceId}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* SnO2 Chamber Pre-heat Action Button */}
          <button
            onClick={triggerSensorWarmup}
            disabled={isPreheating}
            className={cn(
              "px-2.5 py-1 rounded border font-mono text-[11px] font-medium transition-colors flex items-center gap-1.5",
              isPreheating
                ? "bg-amber-950/60 border-amber-800 text-amber-300"
                : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
            )}
            title="Trigger SnO2 thermal preheating stabilization cycle (30s)"
          >
            <Flame className={cn("w-3 h-3", isPreheating ? "text-amber-400 animate-pulse" : "text-slate-400")} />
            <span>{isPreheating ? `Preheating (${preheatRemaining}s)` : 'Cycle SnO₂ Heater'}</span>
          </button>

          {/* Raw JSON Packet Inspector Toggle Button */}
          <button
            onClick={() => setShowPacketInspector(!showPacketInspector)}
            className={cn(
              "px-2.5 py-1 rounded border font-mono text-[11px] font-medium transition-colors flex items-center gap-1.5",
              showPacketInspector
                ? "bg-slate-800 border-slate-700 text-slate-100"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850 hover:text-slate-200"
            )}
            title="Inspect raw ESP32 JSON MQTT packet wire payloads"
          >
            <FileCode2 className="w-3 h-3 text-slate-400" />
            <span>Packet Inspector</span>
            {showPacketInspector ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* 2. Hardware Edge Case: SnO2 Heating Chamber Progress Bar */}
      {isPreheating && (
        <div className="px-4 py-2 bg-amber-950/30 border-b border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-200 font-mono text-[11px]">
            <Flame className="w-4 h-4 text-amber-400 animate-pulse shrink-0" />
            <span>
              <strong>SENSOR PREHEATING CHAMBER:</strong> SnO₂ sensing layer thermal ramp active (Target: 400°C) — {preheatRemaining}s remaining. Calibration hold active.
            </span>
          </div>
          <div className="w-full sm:w-48 bg-slate-950 rounded-sm h-2 border border-amber-800/60 overflow-hidden shrink-0">
            <div
              className="bg-amber-500 h-full transition-all duration-1000"
              style={{
                width: `${((30 - preheatRemaining) / 30) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* 3. Hardware Edge Case: MQTT Broker Reconnection Backoff Banner */}
      {isReconnecting && (
        <div className="px-4 py-2 bg-slate-950 border-b border-amber-800/80 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-300 font-mono text-[11px]">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>MQTT BROKER RECONNECTION:</strong> TCP Keep-Alive timeout (&gt;8s). Exponential backoff timer active: retry in <strong>4.2s</strong> (Attempt #2). Local HTTP fallback available.
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 shrink-0">
            <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
            <span>BACKOFF 4s</span>
          </div>
        </div>
      )}

      {/* 4. Dense Utilitarian Telemetry Strip (8-Column Industrial SCADA Grid) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y sm:divide-y-0 divide-slate-800 bg-slate-900/80 text-xs">
        
        {/* Cell 1: ADC Raw Count (GPIO 34) */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>ADC RAW (CH34)</span>
            <span className="text-[9px] text-slate-400 font-mono">12-BIT</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {gasReading.adcRaw}
            </span>
            <span className="text-[10px] font-mono text-slate-400">/ 4095</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            Rail: <span className="text-slate-300 font-semibold">{gasReading.sensorVoltage.toFixed(2)}V</span>
          </div>
        </div>

        {/* Cell 2: Heater Resistance Rs/Ro */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>CORE Rs/Ro</span>
            <span className="text-[9px] text-emerald-400 font-mono">CAL</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {env.rsRoRatio.toFixed(2)}
            </span>
            <span className="text-[10px] font-mono text-slate-400">ratio</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            Preheat: <span className="text-slate-300 font-semibold">{env.sensorPreheatHours}h</span>
          </div>
        </div>

        {/* Cell 3: Ambient Temperature */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>TEMP (DHT22)</span>
            <span className="text-[9px] text-slate-400 font-mono">-0.3°C</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {env.temperature.toFixed(1)}
            </span>
            <span className="text-[10px] font-mono text-slate-400">°C</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            {((env.temperature * 9) / 5 + 32).toFixed(1)}°F (Nominal)
          </div>
        </div>

        {/* Cell 4: Relative Humidity */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>HUMIDITY</span>
            <span className="text-[9px] text-slate-400 font-mono">RH</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {env.humidity.toFixed(1)}
            </span>
            <span className="text-[10px] font-mono text-slate-400">%</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            Dew: <span className="text-slate-300 font-semibold">13.2°C</span>
          </div>
        </div>

        {/* Cell 5: Broker Ping & Jitter */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>PING / JITTER</span>
            <Radio className="w-3 h-3 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {device.diagnostics.pingRttMs}
            </span>
            <span className="text-[10px] font-mono text-slate-400">ms</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            Jitter: <span className="text-slate-300 font-semibold">±{device.diagnostics.pingJitterMs}ms</span>
          </div>
        </div>

        {/* Cell 6: Packet Loss */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>PACKET LOSS</span>
            <span className="text-[9px] text-emerald-400 font-mono">QoS 1</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {device.diagnostics.packetLossPercent.toFixed(2)}
            </span>
            <span className="text-[10px] font-mono text-slate-400">%</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            WDT: <span className="text-slate-300 font-semibold">Normal</span>
          </div>
        </div>

        {/* Cell 7: RTOS Free Heap Memory */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>HEAP / CPU</span>
            <Cpu className="w-3 h-3 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-slate-100 tabular-nums">
              {device.diagnostics.freeHeapKb}
            </span>
            <span className="text-[10px] font-mono text-slate-400">KB</span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums">
            {device.diagnostics.cpuFreqMhz}MHz / {device.diagnostics.totalHeapKb}KB
          </div>
        </div>

        {/* Cell 8: Node Network Address & HVAC */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tight flex items-center justify-between">
            <span>HVAC / IP</span>
            <span className="text-[9px] text-slate-400 font-mono">STA</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className={cn(
              "text-xs font-mono font-bold",
              isFanActive ? "text-amber-400" : "text-slate-300"
            )}>
              {isFanActive ? `FAN ${env.exhaustFanSpeedPercent}%` : 'FAN 0%'}
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate" title={device.diagnostics.ipAddress}>
            {device.diagnostics.ipAddress}
          </div>
        </div>

      </div>

      {/* 5. Collapsible Raw JSON Packet Inspector */}
      {showPacketInspector && (
        <div className="p-4 bg-slate-950 border-t border-slate-800 animate-fadeIn">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-900 text-xs">
            <div className="flex items-center gap-2 font-mono text-slate-300">
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              <span>RAW TELEMETRY PACKET WIRE PAYLOAD (MQTT TOPIC: /esp32/gas/telemetry)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-400">
                Payload Size: {new Blob([device.diagnostics.lastRawPayloadJson]).size} bytes
              </span>
              <button
                onClick={handleCopyPayload}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-mono text-[11px] flex items-center gap-1 transition-colors"
                title="Copy Raw JSON string"
              >
                {copiedPayload ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>

          <pre className="p-3 rounded bg-slate-900/90 border border-slate-800/80 text-[11px] font-mono text-slate-300 overflow-x-auto tabular-nums leading-relaxed">
            {device.diagnostics.lastRawPayloadJson}
          </pre>
        </div>
      )}

    </div>
  );
};
