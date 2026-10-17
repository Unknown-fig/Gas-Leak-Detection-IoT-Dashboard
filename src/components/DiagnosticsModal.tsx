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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl rounded-2xl glass-panel border border-slate-700/80 shadow-2xl p-6 overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-100 text-lg flex items-center gap-2">
                ESP32 Hardware & Telemetry Diagnostics
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  ESP-IDF v5.2
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Low-level RTOS health metrics, memory allocation, and watchdog telemetry
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsDiagnosticsOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-5 space-y-5 max-h-[70vh] overflow-y-auto pr-1">
          
          {/* 1. Core Hardware Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">CPU Clock</span>
              <span className="text-base font-bold font-mono text-cyan-300">{diagnostics.cpuFreqMhz} MHz</span>
              <span className="text-[9px] text-slate-400 block">Dual-Core LX7</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Flash Storage</span>
              <span className="text-base font-bold font-mono text-purple-300">{diagnostics.flashSizeMb} MB</span>
              <span className="text-[9px] text-slate-400 block">Quad SPI NOR</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Wi-Fi RSSI</span>
              <span className="text-base font-bold font-mono text-emerald-400">{device.rssiDbm} dBm</span>
              <span className="text-[9px] text-slate-400 block">802.11 b/g/n</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">Board Uptime</span>
              <span className="text-base font-bold font-mono text-amber-400">{device.uptimeHours}h</span>
              <span className="text-[9px] text-slate-400 block">~13.2 Days</span>
            </div>
          </div>

          {/* 2. SRAM Heap Memory Health */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
            <div className="flex items-center justify-between text-xs font-mono mb-2">
              <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-cyan-400" />
                Free Heap RAM Allocation
              </span>
              <span className="text-cyan-300">
                {diagnostics.freeHeapKb} KB Free / {diagnostics.totalHeapKb} KB Total ({heapUsagePct}% allocated)
              </span>
            </div>

            <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-emerald-500 via-cyan-500 to-amber-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${heapUsagePct}%` }}
              />
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1.5">
              <span>Heap Fragmentation: 1.4% (Optimal)</span>
              <span>Minimum Ever Free: 168 KB</span>
            </div>
          </div>

          {/* 3. Watchdog & Network Routing Diagnostics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" /> Task Watchdog (WDT):
                </span>
                <span className="text-emerald-400 font-bold">{diagnostics.taskWdtStatus}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" /> Stale Watchdog:
                </span>
                <span className="text-cyan-300 font-bold">&gt; 8000 ms Timeout</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Packet Loss Rate:</span>
                <span className="text-slate-200">{diagnostics.packetLossPercent}% (Clean)</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-purple-400" /> IP Address:
                </span>
                <span className="text-purple-300">{diagnostics.ipAddress}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> ADC Sample Rate:
                </span>
                <span className="text-amber-300">100 Hz (10x Oversample)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Transport:</span>
                <span className="text-emerald-400">MQTT 8883 (TLS 1.3)</span>
              </div>
            </div>

          </div>

          {/* 4. Sensor Warm-Up Simulation Control */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                MQ Heating Element Warm-Up Cycle
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {warmup.isWarmingUp
                  ? `Sensor pre-heat calibration in progress: ${warmup.warmupSecondsRemaining}s remaining...`
                  : 'Sensors require 20–60s thermal equilibrium before analog baseline stabilizes.'}
              </p>
            </div>

            <button
              onClick={triggerSensorWarmup}
              disabled={warmup.isWarmingUp}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-mono font-semibold transition-all shrink-0",
                warmup.isWarmingUp
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse cursor-not-allowed"
                  : "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95"
              )}
            >
              {warmup.isWarmingUp ? `WARMING UP (${warmup.warmupSecondsRemaining}s)` : 'Simulate Sensor Warm-Up'}
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => setIsDiagnosticsOpen(false)}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-all"
          >
            Close Diagnostics
          </button>
        </div>

      </div>
    </div>
  );
};
