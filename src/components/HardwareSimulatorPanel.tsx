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
      {/* Floating Edge Tab Handle */}
      {!isSimulatorOpen && (
        <button
          onClick={() => setIsSimulatorOpen(true)}
          className="fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-white hover:bg-[#F3F2EE] border-l border-y border-[#D8D5CE] py-3.5 px-2 rounded-l-lg flex flex-col items-center gap-1.5 text-[#0A0A0A] shadow-sm transition-colors group no-print cursor-pointer"
          title="Open Hardware Simulator Drawer"
        >
          <SlidersHorizontal className="w-4 h-4 group-hover:rotate-45 transition-transform" />
          <span className="text-[10px] font-mono font-bold tracking-widest [writing-mode:vertical-rl] rotate-180 uppercase text-[#0A0A0A]">
            SIMULATOR
          </span>
        </button>
      )}

      {/* Slide-over Side Drawer */}
      {isSimulatorOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden no-print simulator-drawer">
          <div
            onClick={() => setIsSimulatorOpen(false)}
            className="fixed inset-0 bg-[#0A0A0A]/45 transition-opacity animate-fadeIn"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md sm:max-w-lg bg-[#F8F7F4] border-l border-[#E5E3DD] flex flex-col h-full animate-slideInRight shadow-2xl">
              
              {/* Drawer Header */}
              <div className="p-5 border-b border-[#E5E3DD] bg-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-[#F8F7F4] text-[#0A0A0A] border border-[#E5E3DD]">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-mono font-bold text-[#0A0A0A] text-base flex items-center gap-2">
                      Hardware Test Rig
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#F3F2EE] text-neutral-700 border border-[#E5E3DD]">
                        DRAWER
                      </span>
                    </h3>
                    <p className="text-xs font-mono text-neutral-500">
                      Simulate LPG spikes, dropouts, and drift
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsSimulatorOpen(false)}
                  className="p-2 rounded-lg text-neutral-500 hover:text-[#0A0A0A] hover:bg-[#F3F2EE] transition-colors"
                  title="Close Drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs font-mono">
                
                {/* 1. Live Stream Toggle */}
                <div className="p-3.5 rounded-lg bg-white border border-[#E5E3DD] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#0A0A0A] flex items-center gap-1.5">
                      <span>Simulate Brownian Drift Stream</span>
                      {isLiveStreaming && <span className="w-2 h-2 rounded-full bg-[#0A0A0A] animate-ping"></span>}
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      Ticks gas sensor readings every 2.0s
                    </p>
                  </div>

                  <button
                    onClick={toggleLiveStreaming}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border",
                      isLiveStreaming
                        ? "bg-[#0A0A0A] text-white border-[#0A0A0A]"
                        : "bg-[#F8F7F4] text-neutral-600 border-[#D8D5CE] hover:text-[#0A0A0A]"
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

                {/* 2. Manual PPM Slider */}
                <div className="p-4 rounded-lg bg-white border border-[#E5E3DD]">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#0A0A0A] flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-neutral-600" />
                      Manual LPG Slider
                    </label>
                    <span className="font-mono text-sm font-bold text-[#0A0A0A] tabular-nums">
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
                    className="w-full h-2 bg-[#E5E3DD] rounded-lg appearance-none cursor-pointer accent-[#0A0A0A]"
                  />

                  <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-1.5">
                    <span>0 Safe</span>
                    <span>250 Warn</span>
                    <span className="text-[#0A0A0A] font-bold">650 Auto-Trip</span>
                    <span>2000 Peak</span>
                  </div>
                </div>

                {/* 3. Quick Scenario Presets */}
                <div className="space-y-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 block font-semibold">
                    Quick Hazard Presets:
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    {SIMULATOR_PRESETS.map((preset) => {
                      const isCurrent = Math.abs(gasReading.ppm - preset.ppm) < 25;

                      return (
                        <button
                          key={preset.id}
                          onClick={() => applyPreset(preset)}
                          className={cn(
                            "p-2.5 rounded-lg border text-left transition-colors relative",
                            isCurrent
                              ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                              : "border-[#E5E3DD] bg-white hover:bg-[#F3F2EE] hover:border-[#D8D5CE] text-[#0A0A0A]"
                          )}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold">{preset.label}</span>
                            <span className={cn(
                              "text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0",
                              isCurrent ? "bg-white text-[#0A0A0A]" : "bg-[#F8F7F4] text-[#0A0A0A] border border-[#E5E3DD]"
                            )}>
                              {preset.ppm} PPM
                            </span>
                          </div>
                          <p className={cn(
                            "text-[10px] mt-1 line-clamp-1",
                            isCurrent ? "text-neutral-300" : "text-neutral-500"
                          )}>
                            {preset.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Sensor Warm-Up Simulation */}
                <div className="p-3.5 rounded-lg bg-white border border-[#E5E3DD] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#0A0A0A] flex items-center gap-1.5">
                      <Hourglass className="w-3.5 h-3.5 text-neutral-500" />
                      <span>Simulate Sensor Warm-Up (30s)</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {isWarmingUp ? `Stabilizing... ${device.warmup.warmupSecondsRemaining}s` : 'Tests heater baseline stabilization'}
                    </p>
                  </div>

                  <button
                    onClick={triggerSensorWarmup}
                    disabled={isWarmingUp}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors border",
                      isWarmingUp
                        ? "bg-[#0A0A0A] text-white border-[#0A0A0A] animate-pulse cursor-not-allowed"
                        : "bg-[#F8F7F4] hover:bg-[#F3F2EE] text-[#0A0A0A] border-[#D8D5CE]"
                    )}
                  >
                    {isWarmingUp ? `${device.warmup.warmupSecondsRemaining}s` : 'START'}
                  </button>
                </div>

                {/* 5. Ambient Overrides */}
                <div className="p-3.5 rounded-lg bg-white border border-[#E5E3DD] space-y-2.5">
                  <span className="text-[11px] font-mono uppercase text-neutral-500 block font-semibold">
                    Ambient Overrides
                  </span>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-neutral-700 flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5 text-neutral-500" /> Temp
                        </span>
                        <span className="font-mono text-[#0A0A0A] font-bold tabular-nums">{env.temperature.toFixed(1)}°C</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={45}
                        step={0.5}
                        value={env.temperature}
                        onChange={(e) => setSimulatedTemperature(Number(e.target.value))}
                        className="w-full h-1.5 bg-[#E5E3DD] rounded appearance-none cursor-pointer accent-[#0A0A0A]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-neutral-700 flex items-center gap-1">
                          <Droplets className="w-3.5 h-3.5 text-neutral-500" /> Humidity
                        </span>
                        <span className="font-mono text-[#0A0A0A] font-bold tabular-nums">{env.humidity.toFixed(0)}%</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={90}
                        step={1}
                        value={env.humidity}
                        onChange={(e) => setSimulatedHumidity(Number(e.target.value))}
                        className="w-full h-1.5 bg-[#E5E3DD] rounded appearance-none cursor-pointer accent-[#0A0A0A]"
                      />
                    </div>
                  </div>
                </div>

                {/* 6. Connectivity Overrides */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E3DD]">
                  <button
                    onClick={toggleConnectionStatus}
                    className={cn(
                      "p-3 rounded-lg border text-xs font-mono flex items-center justify-center gap-2 transition-colors",
                      device.connectionStatus === 'ONLINE'
                        ? "bg-white border-[#D8D5CE] text-[#0A0A0A] hover:bg-[#F3F2EE]"
                        : "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                    )}
                  >
                    {device.connectionStatus === 'ONLINE' ? (
                      <>
                        <Wifi className="w-3.5 h-3.5" />
                        <span>Simulate Disconnect</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3.5 h-3.5" />
                        <span>Reconnect Node</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={toggleTransportMode}
                    className="p-3 rounded-lg border border-[#D8D5CE] bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] text-xs font-mono flex items-center justify-center gap-2 transition-colors"
                  >
                    <Server className="w-3.5 h-3.5 text-neutral-500" />
                    <span>{transportMode === 'MQTT_WSS' ? 'Switch REST IP' : 'Switch MQTT'}</span>
                  </button>
                </div>

                {/* 7. Quick Valve Authorization */}
                <button
                  onClick={() => requestValveAction(valve.status === 'OPEN' ? 'CLOSED' : 'OPEN')}
                  className="w-full p-3 rounded-lg border border-[#D8D5CE] bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] text-xs font-mono flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Toggle Valve Authorization Modal</span>
                </button>

              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-[#E5E3DD] bg-white flex items-center justify-between text-[11px] font-mono text-neutral-500">
                <span>Hardware Simulation Engine</span>
                <button
                  onClick={() => setIsSimulatorOpen(false)}
                  className="text-[#0A0A0A] hover:text-neutral-600 flex items-center gap-1 font-semibold"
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
