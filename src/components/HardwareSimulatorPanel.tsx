import React from 'react';
import {
  SlidersHorizontal,
  X,
  Play,
  Pause,
  Wifi,
  WifiOff,
  Flame,
  RotateCcw,
  Thermometer,
  Droplets,
  Hourglass,
  ChevronRight,
  Server,
} from 'lucide-react';
import { useIoT, SIMULATOR_PRESETS } from '@/context/IoTContext';
import { cn } from '@/lib/utils';

export const HardwareSimulatorPanel: React.FC = () => {
  const {
    isSimulatorOpen,
    setIsSimulatorOpen,
    gasReading,
    setManualPpm,
    applyPreset,
    isLiveStreaming,
    toggleLiveStreaming,
    device,
    toggleConnectionStatus,
    env,
    setSimulatedTemperature,
    setSimulatedHumidity,
    valve,
    requestValveAction,
    triggerSensorWarmup,
    transportMode,
    toggleTransportMode,
  } = useIoT();

  const isWarmingUp = device.warmup.isWarmingUp;

  return (
    <>
      {/* Floating Edge Tab Handle (visible when closed, non-obtrusive) */}
      {!isSimulatorOpen && (
        <button
          onClick={() => setIsSimulatorOpen(true)}
          className="fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-slate-900/90 hover:bg-slate-850 border-l border-y border-cyan-500/50 py-3.5 px-2 rounded-l-2xl shadow-2xl flex flex-col items-center gap-1.5 text-cyan-400 hover:text-cyan-300 transition-all group no-print cursor-pointer"
          title="Open Hardware Simulator Drawer"
        >
          <SlidersHorizontal className="w-4 h-4 group-hover:rotate-45 transition-transform" />
          <span className="text-[10px] font-mono font-bold tracking-widest [writing-mode:vertical-rl] rotate-180 uppercase text-slate-300">
            SIMULATOR
          </span>
        </button>
      )}

      {/* Slide-over Side Drawer & Backdrop Overlay */}
      {isSimulatorOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden no-print simulator-drawer">
          {/* Backdrop */}
          <div
            onClick={() => setIsSimulatorOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity animate-fadeIn"
          />

          {/* Slide-over Drawer from Right */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md sm:max-w-lg bg-slate-950/95 border-l border-cyan-500/30 shadow-2xl shadow-cyan-950/90 backdrop-blur-2xl flex flex-col h-full animate-slideInRight">
              
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                    <SlidersHorizontal className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-slate-100 text-base sm:text-lg flex items-center gap-2">
                      Hardware Test Rig
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                        SLIDE-OVER DRAWER
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Simulate LPG spikes, network dropouts, and thermal drift
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsSimulatorOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                  title="Close Drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs font-sans">
                
                {/* 1. Live MQTT Stream Toggle */}
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <span>Simulate Brownian Drift Stream</span>
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Ticks gas sensor readings & drift every 2.0s
                    </p>
                  </div>

                  <button
                    onClick={toggleLiveStreaming}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all",
                      isLiveStreaming
                        ? "bg-emerald-600 text-white shadow-sm shadow-emerald-950"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    )}
                  >
                    {isLiveStreaming ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>STREAMING</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>PAUSED</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 2. Manual PPM Slider (0 - 2000 PPM) */}
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-amber-400" />
                      Manual LPG Concentration Slider
                    </label>
                    <span className="font-mono text-sm font-extrabold text-cyan-300">
                      {gasReading.ppm} PPM
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={2000}
                    step={10}
                    value={gasReading.ppm}
                    onChange={(e) => setManualPpm(Number(e.target.value))}
                    className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />

                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5">
                    <span className="text-emerald-400">0 Safe</span>
                    <span className="text-amber-400 font-semibold">250 Warn</span>
                    <span className="text-rose-400 font-bold">650 Auto-Trip</span>
                    <span className="text-slate-400">2000 Peak</span>
                  </div>
                </div>

                {/* 3. Quick Scenario Presets */}
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block font-semibold">
                    Quick Hazard Presets:
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    {SIMULATOR_PRESETS.map((preset) => {
                      const isCurrent = Math.abs(gasReading.ppm - preset.ppm) < 25;
                      const isCrit = preset.hazardLevel === 'CRITICAL';
                      const isWarn = preset.hazardLevel === 'WARNING';

                      return (
                        <button
                          key={preset.id}
                          onClick={() => applyPreset(preset)}
                          className={cn(
                            "p-2.5 rounded-xl border text-left transition-all relative",
                            isCurrent
                              ? "border-cyan-400 bg-cyan-950/40 text-cyan-200 shadow-sm shadow-cyan-950"
                              : "border-slate-800 bg-slate-900/60 hover:bg-slate-850 hover:border-slate-700 text-slate-300"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold">{preset.label}</span>
                            <span className={cn(
                              "text-[10px] font-mono font-bold px-1.5 py-0.5 rounded",
                              isCrit ? "text-rose-400 bg-rose-950/60" : isWarn ? "text-amber-400 bg-amber-950/60" : "text-emerald-400 bg-emerald-950/60"
                            )}>
                              {preset.ppm} PPM
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                            {preset.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Sensor Warm-Up Simulation */}
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Hourglass className="w-3.5 h-3.5 text-amber-400" />
                      <span>Simulate Sensor Warm-Up (30s)</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {isWarmingUp ? `Thermal baseline stabilizing... ${device.warmup.warmupSecondsRemaining}s` : 'Tests heater coil baseline stabilization'}
                    </p>
                  </div>

                  <button
                    onClick={triggerSensorWarmup}
                    disabled={isWarmingUp}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all",
                      isWarmingUp
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse cursor-not-allowed"
                        : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 active:scale-95"
                    )}
                  >
                    {isWarmingUp ? `${device.warmup.warmupSecondsRemaining}s` : 'START'}
                  </button>
                </div>

                {/* 5. Ambient Telemetry Simulation Sliders */}
                <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                  <span className="text-[11px] font-mono uppercase text-slate-400 block font-semibold">
                    Ambient Temperature & Humidity Overrides
                  </span>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-300 flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5 text-orange-400" /> Temp
                        </span>
                        <span className="font-mono text-cyan-300 font-bold">{env.temperature.toFixed(1)}°C</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={45}
                        step={0.5}
                        value={env.temperature}
                        onChange={(e) => setSimulatedTemperature(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-800 rounded appearance-none cursor-pointer accent-orange-400"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-300 flex items-center gap-1">
                          <Droplets className="w-3.5 h-3.5 text-cyan-400" /> Humidity
                        </span>
                        <span className="font-mono text-cyan-300 font-bold">{env.humidity.toFixed(0)}%</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={90}
                        step={1}
                        value={env.humidity}
                        onChange={(e) => setSimulatedHumidity(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-800 rounded appearance-none cursor-pointer accent-cyan-400"
                      />
                    </div>
                  </div>
                </div>

                {/* 6. Hardware Connectivity & Protocol Overrides */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                  
                  {/* Simulate Offline / Online */}
                  <button
                    onClick={toggleConnectionStatus}
                    className={cn(
                      "p-3 rounded-xl border text-xs font-mono flex items-center justify-center gap-2 transition-all",
                      device.connectionStatus === 'ONLINE'
                        ? "bg-slate-900 border-slate-700 text-slate-300 hover:text-rose-300"
                        : "bg-rose-950/40 border-rose-800 text-rose-300"
                    )}
                  >
                    {device.connectionStatus === 'ONLINE' ? (
                      <>
                        <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Simulate Disconnect</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3.5 h-3.5 text-rose-400" />
                        <span>Reconnect Node</span>
                      </>
                    )}
                  </button>

                  {/* Toggle Transport Mode */}
                  <button
                    onClick={toggleTransportMode}
                    className="p-3 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-mono flex items-center justify-center gap-2 transition-all"
                  >
                    <Server className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{transportMode === 'MQTT_WSS' ? 'Switch REST IP' : 'Switch MQTT'}</span>
                  </button>

                </div>

                {/* 7. Quick Valve Reset / Toggle */}
                <button
                  onClick={() => requestValveAction(valve.status === 'OPEN' ? 'CLOSED' : 'OPEN')}
                  className="w-full p-3 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-mono flex items-center justify-center gap-2 transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Toggle Valve Authorization Modal</span>
                </button>

              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>ESP32 Hardware Simulation Engine</span>
                <button
                  onClick={() => setIsSimulatorOpen(false)}
                  className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
                >
                  <span>Close Drawer</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
};
