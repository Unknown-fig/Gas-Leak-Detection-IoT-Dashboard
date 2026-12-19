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
  const isReconnecting = device.connectionStatus === 'STALE' || device.connectionStatus === 'OFFLINE' || device.connectionStatus === 'RECONNECTING';

  const handleCopyPayload = () => {
    navigator.clipboard.writeText(device.diagnostics.lastRawPayloadJson);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  return (
    <div className="scada-panel rounded-xl border border-[#E5E3DD] bg-white overflow-hidden">
      
      {/* 1. Header Toolbar */}
      <div className="px-4 py-2.5 bg-[#F8F7F4] border-b border-[#E5E3DD] flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#0A0A0A]"></span>
          <span className="font-mono font-bold tracking-wider text-[#0A0A0A] uppercase text-[11px]">
            BUS TELEMETRY // HARDWARE ACQUISITION STRIP
          </span>
          <span className="text-neutral-300">|</span>
          <span className="font-mono text-neutral-600 text-[11px]">
            NODE: <span className="text-[#0A0A0A] font-semibold">{device.deviceId}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={triggerSensorWarmup}
            disabled={isPreheating}
            className={cn(
              "px-2.5 py-1 rounded border font-mono text-[11px] font-medium transition-colors flex items-center gap-1.5",
              isPreheating
                ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                : "bg-white border-[#E5E3DD] text-[#0A0A0A] hover:bg-[#F3F2EE]"
            )}
            title="Trigger SnO2 thermal preheating stabilization cycle (30s)"
          >
            <Flame className={cn("w-3 h-3", isPreheating && "animate-pulse")} />
            <span>{isPreheating ? `Preheating (${preheatRemaining}s)` : 'Cycle SnO₂ Heater'}</span>
          </button>

          <button
            onClick={() => setShowPacketInspector(!showPacketInspector)}
            className={cn(
              "px-2.5 py-1 rounded border font-mono text-[11px] font-medium transition-colors flex items-center gap-1.5",
              showPacketInspector
                ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                : "bg-white border-[#E5E3DD] text-neutral-700 hover:bg-[#F3F2EE] hover:text-[#0A0A0A]"
            )}
            title="Inspect raw JSON MQTT packet wire payloads"
          >
            <FileCode2 className="w-3 h-3" />
            <span>Packet Inspector</span>
            {showPacketInspector ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* 2. SnO2 Heating Chamber Progress Bar */}
      {isPreheating && (
        <div className="px-4 py-2 bg-[#F3F2EE] border-b border-[#E5E3DD] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#0A0A0A] font-mono text-[11px]">
            <Flame className="w-4 h-4 animate-pulse shrink-0" />
            <span>
              <strong>SENSOR PREHEATING CHAMBER:</strong> SnO₂ thermal ramp active (Target: 400°C) — {preheatRemaining}s remaining.
            </span>
          </div>
          <div className="w-full sm:w-48 bg-white rounded-sm h-2 border border-[#D4D2CC] overflow-hidden shrink-0">
            <div
              className="bg-[#0A0A0A] h-full transition-all duration-1000"
              style={{
                width: `${((30 - preheatRemaining) / 30) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* 3. MQTT Broker Reconnection Banner */}
      {isReconnecting && (
        <div className="px-4 py-2 bg-[#0A0A0A] border-b border-[#0A0A0A] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-white font-mono text-[11px]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>MQTT BROKER RECONNECTION:</strong> Keep-Alive timeout (&gt;8s). Auto-recovery active.
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-200 shrink-0">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>RECONNECTING</span>
          </div>
        </div>
      )}

      {/* 3b. Open-Ground / Floating Sensor Fault Banner */}
      {gasReading.adcRaw >= 1015 && (
        <div className="px-4 py-2 bg-[#0A0A0A] border-b border-[#0A0A0A] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-white font-mono text-[11px]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>MQ-2 WIRE / GND FAULT (ADC {gasReading.adcRaw} / 5.0V):</strong> Check breadboard GND and A0 jumper connections; false alarm suppressed.
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white text-[#0A0A0A] shrink-0">
            CHK GND / A0
          </span>
        </div>
      )}

      {/* 4. Dense Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y sm:divide-y-0 divide-[#E5E3DD] bg-white text-xs">
        
        {/* Cell 1: ADC Raw Count */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>{device.deviceId.startsWith('ARDUINO') ? 'ADC RAW (A0)' : 'ADC RAW (CH34)'}</span>
            <span className="text-[9px] text-neutral-500 font-mono">
              {device.deviceId.startsWith('ARDUINO') ? '10-BIT' : '12-BIT'}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {gasReading.adcRaw}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">
              / {device.deviceId.startsWith('ARDUINO') ? '1023' : '4095'}
            </span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            Rail: <span className="text-[#0A0A0A] font-semibold">{gasReading.sensorVoltage.toFixed(2)}V</span>
          </div>
        </div>

        {/* Cell 2: Heater Resistance Rs/Ro */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>CORE Rs/Ro</span>
            <span className="text-[9px] text-neutral-600 font-mono">CAL</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {env.rsRoRatio.toFixed(2)}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">ratio</span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            Preheat: <span className="text-[#0A0A0A] font-semibold">{env.sensorPreheatHours}h</span>
          </div>
        </div>

        {/* Cell 3: Ambient Temperature */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>TEMP (DHT22)</span>
            <span className="text-[9px] text-neutral-500 font-mono">-0.3°C</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {env.temperature.toFixed(1)}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">°C</span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            {((env.temperature * 9) / 5 + 32).toFixed(1)}°F (Nominal)
          </div>
        </div>

        {/* Cell 4: Relative Humidity */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>HUMIDITY</span>
            <span className="text-[9px] text-neutral-500 font-mono">RH</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {env.humidity.toFixed(1)}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">%</span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            Dew: <span className="text-[#0A0A0A] font-semibold">13.2°C</span>
          </div>
        </div>

        {/* Cell 5: Broker Ping & Jitter */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>PING / JITTER</span>
            <Radio className="w-3 h-3 text-neutral-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {device.diagnostics.pingRttMs}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">ms</span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            Jitter: <span className="text-[#0A0A0A] font-semibold">±{device.diagnostics.pingJitterMs}ms</span>
          </div>
        </div>

        {/* Cell 6: Packet Loss */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>PACKET LOSS</span>
            <span className="text-[9px] text-neutral-600 font-mono">QoS 1</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {device.diagnostics.packetLossPercent.toFixed(2)}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">%</span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            WDT: <span className="text-[#0A0A0A] font-semibold">Normal</span>
          </div>
        </div>

        {/* Cell 7: RTOS Free Heap Memory */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>HEAP / CPU</span>
            <Cpu className="w-3 h-3 text-neutral-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-mono font-bold text-[#0A0A0A] tabular-nums">
              {device.diagnostics.freeHeapKb}
            </span>
            <span className="text-[10px] font-mono text-neutral-500">KB</span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums">
            {device.diagnostics.cpuFreqMhz}MHz / {device.diagnostics.totalHeapKb}KB
          </div>
        </div>

        {/* Cell 8: Node Network Address & HVAC */}
        <div className="p-3 space-y-1">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight flex items-center justify-between">
            <span>HVAC / IP</span>
            <span className="text-[9px] text-neutral-500 font-mono">STA</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className={cn(
              "text-xs font-mono font-bold",
              isFanActive ? "text-[#0A0A0A] underline" : "text-neutral-700"
            )}>
              {isFanActive ? `FAN ${env.exhaustFanSpeedPercent}%` : 'FAN 0%'}
            </span>
          </div>
          <div className="text-[10px] font-mono text-neutral-500 tabular-nums truncate" title={device.diagnostics.ipAddress}>
            {device.diagnostics.ipAddress}
          </div>
        </div>

      </div>

      {/* 5. Collapsible Raw JSON Packet Inspector */}
      {showPacketInspector && (
        <div className="p-4 bg-[#F8F7F4] border-t border-[#E5E3DD] animate-fadeIn">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E5E3DD] text-xs">
            <div className="flex items-center gap-2 font-mono text-[#0A0A0A]">
              <Terminal className="w-3.5 h-3.5 text-neutral-600" />
              <span>RAW TELEMETRY PACKET WIRE PAYLOAD (MQTT TOPIC: esp32/gas/sentinel/telemetry)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-neutral-500">
                Payload Size: {new Blob([device.diagnostics.lastRawPayloadJson]).size} bytes
              </span>
              <button
                onClick={handleCopyPayload}
                className="px-2 py-0.5 rounded bg-white border border-[#E5E3DD] hover:bg-[#F3F2EE] text-[#0A0A0A] font-mono text-[11px] flex items-center gap-1 transition-colors"
                title="Copy Raw JSON string"
              >
                {copiedPayload ? <Check className="w-3 h-3 text-[#0A0A0A]" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>

          <pre className="p-3 rounded bg-white border border-[#E5E3DD] text-[11px] font-mono text-[#0A0A0A] overflow-x-auto tabular-nums leading-relaxed">
            {device.diagnostics.lastRawPayloadJson}
          </pre>
        </div>
      )}

    </div>
  );
};
