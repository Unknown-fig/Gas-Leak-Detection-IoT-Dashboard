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
import { cn } from '@/lib/utils';

export const Header: React.FC = () => {
  const {
    device,
    isSoundMuted,
    toggleSoundMuted,
    testPiezoSiren,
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

  const isCritical = gasReading.hazardLevel === 'CRITICAL';
  const isStale = device.connectionStatus === 'STALE';
  const isOffline = device.connectionStatus === 'OFFLINE';
  const isLocalRest = transportMode === 'LOCAL_REST';

  // 4-Bar Signal Strength Meter Calculation
  const getSignalBars = (rssi: number) => {
    if (rssi >= -55) return { bars: 4, label: 'Excellent' };
    if (rssi >= -68) return { bars: 3, label: 'Strong' };
    if (rssi >= -78) return { bars: 2, label: 'Fair' };
    return { bars: 1, label: 'Weak' };
  };

  const signal = getSignalBars(device.rssiDbm);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 space-y-2">
        
        {/* Row 1: Brand / Node Info and Primary Industrial Tooling Controls */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          
          {/* Left: Branding & Station Identification */}
          <div className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded bg-slate-900 border flex items-center justify-center shrink-0",
              isCritical
                ? "border-rose-600 text-rose-400 bg-rose-950"
                : gasReading.hazardLevel === 'WARNING'
                ? "border-amber-600 text-amber-400 bg-amber-950/60"
                : "border-slate-800 text-slate-300"
            )}>
              <Flame className="w-5 h-5" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-mono font-bold text-base sm:text-lg text-slate-100 tracking-tight flex items-center gap-1.5">
                  GAS-SENTINEL SCADA
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                    SIL-2
                  </span>
                </h1>
                <span className="text-slate-600">|</span>
                <span className="text-xs text-slate-400 font-mono">ESP32-S3 CORE</span>
              </div>
              
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5 flex-wrap font-mono">
                <span className="flex items-center gap-1 text-slate-300">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>{device.location}</span>
                </span>
                <span className="text-slate-600">•</span>
                <span className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[11px] text-slate-300">
                  <Cpu className="w-3 h-3 text-slate-400" />
                  <span>{device.deviceId}</span>
                  <button
                    onClick={copyDeviceId}
                    title="Copy Node ID"
                    className="text-slate-500 hover:text-slate-200 ml-0.5"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </span>
              </div>
            </div>
          </div>

          {/* Right Action Controls: Audio, Diagnostics, Simulator, Killswitch */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto text-xs font-mono">
            
            {/* Piezo Siren (GPIO 19) Toggle & Test */}
            <div className="flex items-center rounded bg-slate-900 border border-slate-800 p-0.5">
              <button
                onClick={toggleSoundMuted}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium transition-colors",
                  !isSoundMuted
                    ? "bg-slate-800 text-slate-100 border border-slate-700"
                    : "text-slate-400 hover:text-slate-200"
                )}
                title={isSoundMuted ? "Audio Warble Siren Muted" : "Audio Warble Siren Active on GPIO 19"}
              >
                {isSoundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-rose-400 animate-pulse" />}
                <span className="hidden sm:inline">{isSoundMuted ? "Siren Off" : "Siren On"}</span>
              </button>

              <button
                onClick={handleTestSiren}
                disabled={testingSiren}
                className="px-2 py-1 rounded text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors text-[11px] flex items-center gap-1 border-l border-slate-800"
                title="Test 1.2s ESP32 GPIO 19 Piezo Warble"
              >
                <Play className={cn("w-3 h-3", testingSiren && "animate-spin text-amber-400")} />
                <span>Test Warble</span>
              </button>
            </div>

            {/* Desktop Notification Alert Toggle */}
            <button
              onClick={handleEnableNotification}
              className={cn(
                "p-1.5 rounded border transition-colors",
                notificationEnabled
                  ? "bg-slate-800 border-slate-700 text-slate-200"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
              )}
              title={notificationEnabled ? "Desktop Notifications Enabled" : "Enable Desktop Hazard Notifications"}
            >
              <Bell className="w-3.5 h-3.5" />
            </button>

            {/* RTOS Diagnostics Drawer */}
            <button
              onClick={() => setIsDiagnosticsOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors"
              title="ESP32 RTOS Diagnostics"
            >
              <Activity className="w-3.5 h-3.5 text-slate-400" />
              <span>RTOS</span>
            </button>

            {/* Test Rig / Hardware Simulator Toggle */}
            <button
              onClick={() => setIsSimulatorOpen(!isSimulatorOpen)}
              className={cn(
                "flex items-center gap-1.5 px-2.5 py-1 rounded border font-medium transition-colors",
                isSimulatorOpen
                  ? "bg-slate-800 border-slate-700 text-slate-100"
                  : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <span>SIMULATOR</span>
            </button>

            {/* Emergency Direct Trip Master Button */}
            {valve.status === 'OPEN' && (
              <button
                onClick={emergencyDirectTrip}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white font-bold border border-rose-500 transition-colors"
                title="Immediate Autonomous Cutoff Trip"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>EMERGENCY TRIP</span>
              </button>
            )}

            {valve.status === 'CLOSED' && (
              <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950 border border-rose-800 text-rose-300 font-mono font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>VALVE TRIPPED</span>
              </div>
            )}

          </div>

        </div>

        {/* Row 2: Network Connectivity Strip (MQTT WSS, Direct REST Fallback, Wi-Fi RSSI, Power) */}
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Connection Status Badge */}
            <div className={cn(
              "flex items-center gap-2 px-2.5 py-0.5 rounded border font-medium",
              isLocalRest
                ? "bg-slate-900 border-slate-700 text-slate-200"
                : isOffline
                ? "bg-rose-950 border-rose-800 text-rose-300"
                : isStale
                ? "bg-amber-950 border-amber-800 text-amber-300"
                : "bg-slate-900 border-slate-800 text-slate-300"
            )}>
              <span className={cn(
                "w-2 h-2 rounded-full",
                isLocalRest
                  ? "bg-slate-300"
                  : isOffline
                  ? "bg-rose-500"
                  : isStale
                  ? "bg-amber-500"
                  : "bg-emerald-500"
              )} />
              <span className="flex items-center gap-1">
                <Radio className="w-3 h-3 text-slate-400" />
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
                  ? "bg-slate-800 border-slate-700 text-slate-100"
                  : isOffline || isStale
                  ? "bg-amber-950 border-amber-700 text-amber-300"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
              )}
              title={isLocalRest ? "Switch to MQTT WSS" : "Switch to Direct ESP32 Local HTTP REST Fallback (192.168.1.150)"}
            >
              <Server className="w-3 h-3 text-slate-400" />
              <span>
                {isLocalRest ? "Switch to MQTT" : "Direct Local REST"}
              </span>
              <RefreshCw className="w-3 h-3 text-slate-500 ml-0.5" />
            </button>

            {/* Last Heartbeat Counter */}
            <span className="text-[11px] text-slate-400 hidden lg:inline tabular-nums">
              Heartbeat: {device.lastHeartbeatSecondsAgo}s ago
            </span>

          </div>

          {/* Right Side: Wi-Fi Signal Strength Meter & Power Source */}
          <div className="flex items-center gap-2.5">
            
            {/* 4-Bar Wi-Fi Signal Graphic */}
            <div
              className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
              title={`Wi-Fi Signal: ${signal.label} (${device.rssiDbm} dBm)`}
            >
              <div className="flex items-end gap-0.5 h-3 w-3.5">
                {[1, 2, 3, 4].map((barNum) => {
                  const isActive = signal.bars >= barNum;
                  return (
                    <span
                      key={barNum}
                      className={cn(
                        "w-0.5 rounded-t transition-colors",
                        barNum === 1 && "h-1",
                        barNum === 2 && "h-1.5",
                        barNum === 3 && "h-2",
                        barNum === 4 && "h-3",
                        isActive
                          ? signal.bars >= 3 ? "bg-slate-200" : signal.bars === 2 ? "bg-amber-400" : "bg-rose-400"
                          : "bg-slate-800"
                      )}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-[11px] tabular-nums">{device.rssiDbm} dBm</span>
            </div>

            {/* Power Source Status */}
            <div className="flex items-center gap-2 px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300">
              <span className="flex items-center gap-1 text-[11px] text-slate-300" title="Mains 230V AC Supply">
                <Zap className="w-3 h-3 text-slate-400" />
                <span>230V</span>
              </span>
              <span className="text-slate-600">/</span>
              <span className="flex items-center gap-1 text-[11px] text-slate-300 tabular-nums" title="Battery Backup Ready">
                <BatteryCharging className="w-3 h-3 text-slate-400" />
                <span>{device.batteryPercent}% LiPo</span>
              </span>
            </div>

          </div>

        </div>

      </div>
    </header>
  );
};
