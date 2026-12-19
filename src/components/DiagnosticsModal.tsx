import React from 'react';
import {
  X,
  Cpu,
  HardDrive,
  Shield,
  Activity,
  Flame,
  Server,
  Zap,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { cn } from '@/lib/utils';

export const DiagnosticsModal: React.FC = () => {
  const { device, isDiagnosticsOpen, setIsDiagnosticsOpen, triggerSensorWarmup } = useIoT();

  if (!isDiagnosticsOpen) return null;

  const { diagnostics, warmup } = device;
  const heapUsagePct = Math.round(((diagnostics.totalHeapKb - diagnostics.freeHeapKb) / diagnostics.totalHeapKb) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0A0A]/50 animate-fadeIn">
      <div className="relative w-full max-w-2xl rounded-xl bg-[#F8F7F4] border border-[#0A0A0A] p-6 overflow-hidden text-[#0A0A0A] shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E5E3DD]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white border border-[#E5E3DD] text-[#0A0A0A]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-mono font-bold text-[#0A0A0A] text-base flex items-center gap-2">
                Hardware &amp; Telemetry Diagnostics
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white border border-[#E5E3DD] text-neutral-700">
                  {device.deviceId}
                </span>
              </h3>
              <p className="text-xs font-mono text-neutral-500">
                Low-level telemetry, memory allocation, and watchdog status
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsDiagnosticsOpen(false)}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-[#0A0A0A] hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-5 space-y-4 max-h-[70vh] overflow-y-auto pr-1 font-mono">
          
          {/* 1. Core Hardware Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-white border border-[#E5E3DD] text-center">
              <span className="text-[10px] uppercase text-neutral-500 block">CPU Clock</span>
              <span className="text-base font-bold text-[#0A0A0A] tabular-nums">{diagnostics.cpuFreqMhz} MHz</span>
              <span className="text-[9px] text-neutral-500 block">Node MCU</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#E5E3DD] text-center">
              <span className="text-[10px] uppercase text-neutral-500 block">Flash Storage</span>
              <span className="text-base font-bold text-[#0A0A0A] tabular-nums">{diagnostics.flashSizeMb} MB</span>
              <span className="text-[9px] text-neutral-500 block">Program Mem</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#E5E3DD] text-center">
              <span className="text-[10px] uppercase text-neutral-500 block">Link RSSI</span>
              <span className="text-base font-bold text-[#0A0A0A] tabular-nums">{device.rssiDbm} dBm</span>
              <span className="text-[9px] text-neutral-500 block">Signal Rail</span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-[#E5E3DD] text-center">
              <span className="text-[10px] uppercase text-neutral-500 block">Uptime</span>
              <span className="text-base font-bold text-[#0A0A0A] tabular-nums">{device.uptimeHours}h</span>
              <span className="text-[9px] text-neutral-500 block">Continuous</span>
            </div>
          </div>

          {/* 2. SRAM Heap Memory Health */}
          <div className="p-4 rounded-lg bg-white border border-[#E5E3DD]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-neutral-700 font-semibold flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-neutral-500" />
                Free Heap RAM Allocation
              </span>
              <span className="text-[#0A0A0A] tabular-nums font-bold">
                {diagnostics.freeHeapKb} KB Free / {diagnostics.totalHeapKb} KB Total ({heapUsagePct}%)
              </span>
            </div>

            <div className="w-full bg-[#F3F2EE] rounded h-2 overflow-hidden border border-[#E5E3DD]">
              <div
                className="bg-[#0A0A0A] h-full transition-all duration-500"
                style={{ width: `${heapUsagePct}%` }}
              />
            </div>

            <div className="flex justify-between text-[10px] text-neutral-500 mt-1.5">
              <span>Heap Fragmentation: 1.4% (Optimal)</span>
              <span>Min Free: 168 KB</span>
            </div>
          </div>

          {/* 3. Watchdog & Network Routing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            <div className="p-3.5 rounded-lg bg-white border border-[#E5E3DD] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Task Watchdog:
                </span>
                <span className="text-[#0A0A0A] font-bold">{diagnostics.taskWdtStatus}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" /> Stale Timeout:
                </span>
                <span className="text-[#0A0A0A] font-bold">&gt; 8000 ms</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Packet Loss:</span>
                <span className="text-[#0A0A0A] tabular-nums">{diagnostics.packetLossPercent}%</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-white border border-[#E5E3DD] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5" /> IP Address:
                </span>
                <span className="text-[#0A0A0A] tabular-nums">{diagnostics.ipAddress}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Sample Rate:
                </span>
                <span className="text-[#0A0A0A]">1.0 Hz Serial / WSS</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Transport:</span>
                <span className="text-[#0A0A0A]">MQTT WSS TLS 1.3</span>
              </div>
            </div>

          </div>

          {/* 4. Sensor Warm-Up Control */}
          <div className="p-4 rounded-lg bg-white border border-[#E5E3DD] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#0A0A0A] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-neutral-500" />
                MQ Heating Element Warm-Up Cycle
              </div>
              <p className="text-[11px] text-neutral-500 mt-0.5">
                {warmup.isWarmingUp
                  ? `Pre-heat calibration active: ${warmup.warmupSecondsRemaining}s remaining...`
                  : 'Sensors require thermal equilibrium before baseline stabilizes.'}
              </p>
            </div>

            <button
              onClick={triggerSensorWarmup}
              disabled={warmup.isWarmingUp}
              className={cn(
                "px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 border",
                warmup.isWarmingUp
                  ? "bg-[#0A0A0A] text-white border-[#0A0A0A] animate-pulse cursor-not-allowed"
                  : "bg-[#F8F7F4] hover:bg-[#F3F2EE] text-[#0A0A0A] border-[#D8D5CE]"
              )}
            >
              {warmup.isWarmingUp ? `WARMING UP (${warmup.warmupSecondsRemaining}s)` : 'Simulate Warm-Up'}
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-[#E5E3DD] flex justify-end">
          <button
            onClick={() => setIsDiagnosticsOpen(false)}
            className="px-4 py-2 rounded-lg bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-mono font-bold transition-colors"
          >
            Close Diagnostics
          </button>
        </div>

      </div>
    </div>
  );
};
