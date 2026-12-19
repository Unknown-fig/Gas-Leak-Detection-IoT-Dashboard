import React, { useState } from 'react';
import {
  Radio,
  Zap,
  BatteryCharging,
  Cpu,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Flame,
  ShieldAlert,
  Copy,
  Check,
  AlertTriangle,
  Bell,
  Activity,
  MapPin,
  RefreshCw,
  Server,
  Play,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import type { BuzzerToneMode } from '@/types/iot';
import { cn } from '@/lib/utils';

export const Header: React.FC = () => {
  const {
    device,
    isSoundMuted,
    toggleSoundMuted,
    testPiezoSiren,
    testHardwareBuzzer,
    buzzerMode,
    setBuzzerMode,
    transportMode,
    toggleTransportMode,
    isSimulatorOpen,
    setIsSimulatorOpen,
    emergencyDirectTrip,
    valve,
    gasReading,
    setIsDiagnosticsOpen,
    requestNotificationPermission,
  } = useIoT();

  const [copied, setCopied] = useState(false);
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [testingSiren, setTestingSiren] = useState(false);
  const [testingHwBuzzer, setTestingHwBuzzer] = useState(false);

  const copyDeviceId = () => {
    navigator.clipboard.writeText(device.deviceId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEnableNotification = async () => {
    const granted = await requestNotificationPermission();
    setNotificationEnabled(granted);
  };

  const handleTestSiren = () => {
    testPiezoSiren();
    setTestingSiren(true);
    setTimeout(() => setTestingSiren(false), 1300);
  };

  const handleTestHwBuzzer = () => {
    testHardwareBuzzer();
    setTestingHwBuzzer(true);
    setTimeout(() => setTestingHwBuzzer(false), 1800);
  };

  const isCritical = gasReading.hazardLevel === 'CRITICAL';
  const isStale = device.connectionStatus === 'STALE' || device.connectionStatus === 'RECONNECTING';
  const isOffline = device.connectionStatus === 'OFFLINE';
  const isLocalRest = transportMode === 'LOCAL_REST';

  const getSignalBars = (rssi: number) => {
    if (rssi >= -55) return { bars: 4, label: 'Excellent' };
    if (rssi >= -68) return { bars: 3, label: 'Strong' };
    if (rssi >= -78) return { bars: 2, label: 'Fair' };
    return { bars: 1, label: 'Weak' };
  };

  const signal = getSignalBars(device.rssiDbm);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E5E3DD] bg-[#F8F7F4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 space-y-2">
        
        {/* Row 1: Brand / Node Info and Primary Controls */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          
          {/* Left: Branding & Station Identification */}
          <div className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded-lg border flex items-center justify-center shrink-0",
              isCritical
                ? "bg-[#0A0A0A] border-[#0A0A0A] text-[#F8F7F4]"
                : "bg-white border-[#E5E3DD] text-[#0A0A0A]"
            )}>
              <Flame className="w-5 h-5" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-mono font-bold text-base sm:text-lg text-[#0A0A0A] tracking-tight flex items-center gap-1.5">
                  GAS-SENTINEL
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-white text-[#0A0A0A] border border-[#D8D5CE]">
                    SIL-2
                  </span>
                </h1>
                <span className="text-neutral-300">|</span>
                <span className="text-xs text-neutral-600 font-mono">
                  {device.deviceId.startsWith('ARDUINO') ? 'UNO R3 USB BRIDGE' : 'ESP32-S3 CORE'}
                </span>
              </div>
              
              <div className="flex items-center gap-2 text-xs text-neutral-600 mt-0.5 flex-wrap font-mono">
                <span className="flex items-center gap-1 text-neutral-700">
                  <MapPin className="w-3 h-3 text-neutral-500 shrink-0" />
                  <span>{device.location}</span>
                </span>
                <span className="text-neutral-400">•</span>
                <span className="inline-flex items-center gap-1 bg-white border border-[#E5E3DD] rounded px-1.5 py-0.5 text-[11px] text-[#0A0A0A]">
                  <Cpu className="w-3 h-3 text-neutral-500" />
                  <span>{device.deviceId}</span>
                  <button
                    onClick={copyDeviceId}
                    title="Copy Node ID"
                    className="text-neutral-400 hover:text-[#0A0A0A] ml-0.5"
                  >
                    {copied ? <Check className="w-3 h-3 text-[#0A0A0A]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto text-xs font-mono">
            
            {/* Buzzer & Siren Controls */}
            <div className="flex items-center rounded-lg bg-white border border-[#E5E3DD] p-0.5">
              <button
                onClick={toggleSoundMuted}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium transition-colors",
                  !isSoundMuted
                    ? "bg-[#0A0A0A] text-white font-bold"
                    : "text-neutral-600 hover:text-[#0A0A0A]"
                )}
                title={isSoundMuted ? "Browser Audio Siren Muted" : "Browser Audio Siren Active"}
              >
                {isSoundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isSoundMuted ? "Siren Off" : "Siren On"}</span>
              </button>

              <button
                onClick={handleTestSiren}
                disabled={testingSiren}
                className="px-2 py-1 rounded text-neutral-700 hover:text-[#0A0A0A] hover:bg-[#F3F2EE] transition-colors text-[11px] flex items-center gap-1 border-l border-[#E5E3DD]"
                title="Test 1.2s Browser Web Audio Siren"
              >
                <Play className={cn("w-3 h-3", testingSiren && "animate-spin text-[#0A0A0A]")} />
                <span>Test Warble</span>
              </button>

              <button
                onClick={handleTestHwBuzzer}
                disabled={testingHwBuzzer}
                className={cn(
                  "px-2.5 py-1 rounded transition-colors text-[11px] flex items-center gap-1 border-l border-[#E5E3DD] font-semibold",
                  testingHwBuzzer
                    ? "bg-[#0A0A0A] text-white"
                    : "text-[#0A0A0A] hover:bg-[#F3F2EE]"
                )}
                title="Trigger Physical Arduino Uno Buzzer (Pin D8) & Red LED (Pin D9)"
              >
                <Volume2 className={cn("w-3 h-3", testingHwBuzzer && "animate-pulse")} />
                <span>{testingHwBuzzer ? "Buzzing D8..." : "Test Buzzer (D8)"}</span>
              </button>

              <select
                aria-label="Hardware Buzzer Tone Mode"
                value={buzzerMode}
                onChange={(e) => setBuzzerMode(e.target.value as BuzzerToneMode)}
                className="bg-white text-[#0A0A0A] text-[11px] font-mono px-2 py-1 rounded border-l border-[#E5E3DD] focus:outline-none focus:ring-1 focus:ring-[#0A0A0A] cursor-pointer"
                title="Select Physical Buzzer Tone Pattern (D8)"
              >
                <option value="AUTO">Tone: AUTO</option>
                <option value="SIREN">Tone: SIREN</option>
                <option value="PULSE">Tone: PULSE</option>
                <option value="STEADY">Tone: STEADY</option>
                <option value="MUTE">Tone: MUTE</option>
              </select>
            </div>

            {/* Desktop Notification Alert Toggle */}
            <button
              onClick={handleEnableNotification}
              className={cn(
                "p-1.5 rounded-lg border transition-colors",
                notificationEnabled
                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                  : "bg-white border-[#E5E3DD] text-neutral-600 hover:text-[#0A0A0A]"
              )}
              title={notificationEnabled ? "Desktop Notifications Enabled" : "Enable Desktop Hazard Notifications"}
            >
              <Bell className="w-3.5 h-3.5" />
            </button>

            {/* RTOS Diagnostics Drawer */}
            <button
              onClick={() => setIsDiagnosticsOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E5E3DD] bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] transition-colors"
              title="Hardware Diagnostics"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>RTOS</span>
            </button>

            {/* Test Rig / Hardware Simulator Toggle */}
            <button
              onClick={() => setIsSimulatorOpen(!isSimulatorOpen)}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium transition-colors",
                isSimulatorOpen
                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                  : "bg-white border-[#E5E3DD] text-[#0A0A0A] hover:bg-[#F3F2EE]"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>SIMULATOR</span>
            </button>

            {/* Emergency Direct Trip Master Button */}
            {valve.status === 'OPEN' ? (
              <button
                onClick={emergencyDirectTrip}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold border border-rose-600 transition-colors"
                title="Immediate Autonomous Cutoff Trip"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>EMERGENCY TRIP</span>
              </button>
            ) : (
              <div className="flex items-center gap-1 px-3 py-1 rounded-lg bg-rose-600 border border-rose-600 text-white font-mono font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>VALVE TRIPPED</span>
              </div>
            )}

          </div>

        </div>

        {/* Row 2: Network Connectivity Strip */}
        <div className="pt-2 border-t border-[#E5E3DD] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Connection Status Badge */}
            <div className={cn(
              "flex items-center gap-2 px-2.5 py-0.5 rounded border font-medium",
              isOffline
                ? "bg-white border-neutral-300 text-neutral-500"
                : isStale
                ? "bg-[#0A0A0A] border-[#0A0A0A] text-white"
                : "bg-white border-[#E5E3DD] text-[#0A0A0A]"
            )}>
              <span className={cn(
                "w-2 h-2 rounded-full",
                isOffline
                  ? "border border-neutral-400 bg-white"
                  : isStale
                  ? "bg-white animate-pulse"
                  : "bg-[#0A0A0A]"
              )} />
              <span className="flex items-center gap-1">
                <Radio className={cn("w-3 h-3", isStale ? "text-white" : "text-neutral-500")} />
                {isLocalRest
                  ? "Direct Local REST (192.168.1.150)"
                  : isOffline
                  ? "Offline (Disconnected)"
                  : isStale
                  ? "Reconnecting (>8s Timeout)"
                  : "Connected (MQTT WSS TLS 1.3)"}
              </span>
            </div>

            {/* Direct Local Fallback Button */}
            <button
              onClick={toggleTransportMode}
              className={cn(
                "flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium transition-colors",
                isLocalRest
                  ? "bg-[#0A0A0A] border-[#0A0A0A] text-white font-bold"
                  : "bg-white border-[#E5E3DD] text-neutral-600 hover:text-[#0A0A0A]"
              )}
              title={isLocalRest ? "Switch to MQTT WSS" : "Switch to Direct Local REST Fallback"}
            >
              <Server className="w-3 h-3" />
              <span>
                {isLocalRest ? "Switch to MQTT" : "Direct Local REST"}
              </span>
              <RefreshCw className="w-3 h-3 opacity-70 ml-0.5" />
            </button>

            <span className="text-[11px] text-neutral-500 hidden lg:inline tabular-nums">
              Heartbeat: {device.lastHeartbeatSecondsAgo}s ago
            </span>

          </div>

          {/* Right Side: Wi-Fi Signal Strength & Power */}
          <div className="flex items-center gap-2.5">
            <div
              className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-[#E5E3DD] text-[#0A0A0A]"
              title={`Signal: ${signal.label} (${device.rssiDbm} dBm)`}
            >
              <div className="flex items-end gap-0.5 h-3 w-3.5">
                {[1, 2, 3, 4].map((barNum) => {
                  const isActive = signal.bars >= barNum;
                  return (
                    <span
                      key={barNum}
                      className={cn(
                        "w-0.5 rounded-t",
                        barNum === 1 && "h-1",
                        barNum === 2 && "h-1.5",
                        barNum === 3 && "h-2",
                        barNum === 4 && "h-3",
                        isActive ? "bg-[#0A0A0A]" : "bg-neutral-200"
                      )}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-[11px] tabular-nums">{device.rssiDbm} dBm</span>
            </div>

            <div className="flex items-center gap-2 px-2 py-0.5 rounded bg-white border border-[#E5E3DD] text-[#0A0A0A]">
              <span className="flex items-center gap-1 text-[11px]" title="Mains 230V AC Supply">
                <Zap className="w-3 h-3 text-neutral-500" />
                <span>230V</span>
              </span>
              <span className="text-neutral-300">/</span>
              <span className="flex items-center gap-1 text-[11px] tabular-nums" title="Battery Backup Ready">
                <BatteryCharging className="w-3 h-3 text-neutral-500" />
                <span>{device.batteryPercent}% LiPo</span>
              </span>
            </div>
          </div>

        </div>

      </div>
    </header>
  );
};
