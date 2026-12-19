import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import type {
  GasReading,
  GasHazardLevel,
  ValveTelemetry,
  ValveStatus,
  EnvironmentalTelemetry,
  DeviceHealth,
  IncidentEvent,
  TelemetryDataPoint,
  TimeframeSelection,
  SimulatorPreset,
  TransportMode,
  BuzzerToneMode,
} from '@/types/iot';
import { generateInitialTelemetryHistory, INITIAL_INCIDENT_LOGS, exportTelemetryHistoryToCSV } from '@/utils/mockData';
import { audioAlertEngine } from '@/utils/audioAlert';
import { notificationManager } from '@/utils/notifications';
import { mqttService } from '@/services/mqttService';

export const SIMULATOR_PRESETS: SimulatorPreset[] = [
  {
    id: 'normal',
    label: 'Normal Ambient Air',
    ppm: 85,
    description: 'Clean air baseline, safe kitchen environment',
    hazardLevel: 'SAFE',
  },
  {
    id: 'alcohol',
    label: 'Boiling Alcohol Vapor',
    ppm: 360,
    description: 'Cooking wine / solvent evaporation (Warning band)',
    hazardLevel: 'WARNING',
  },
  {
    id: 'pinhole',
    label: 'Massive Pinhole Leak',
    ppm: 1150,
    description: 'High-pressure fitting failure, immediate trip threshold',
    hazardLevel: 'CRITICAL',
  },
  {
    id: 'rupture',
    label: 'Catastrophic Line Rupture',
    ppm: 1820,
    description: 'Severe pipe rupture nearing LEL ceiling',
    hazardLevel: 'CRITICAL',
  },
];

interface SecurityModalState {
  isOpen: boolean;
  targetAction: ValveStatus;
}

interface IoTContextType {
  // Real-time Telemetry
  gasReading: GasReading;
  valve: ValveTelemetry;
  env: EnvironmentalTelemetry;
  device: DeviceHealth;
  incidents: IncidentEvent[];
  telemetryHistory: {
    live1m: TelemetryDataPoint[];
    min5: TelemetryDataPoint[];
    min15: TelemetryDataPoint[];
    hour1: TelemetryDataPoint[];
  };
  timeframe: TimeframeSelection;
  setTimeframe: (tf: TimeframeSelection) => void;

  // Audio Control & Hardware Piezo Warble
  isSoundMuted: boolean;
  toggleSoundMuted: () => void;
  testPiezoSiren: () => void;
  testHardwareBuzzer: () => void;
  buzzerMode: BuzzerToneMode;
  setBuzzerMode: (mode: BuzzerToneMode) => void;

  // Transport & Connection Fallback
  transportMode: TransportMode;
  toggleTransportMode: () => void;
  setTransportMode: (mode: TransportMode) => void;

  // Fullscreen Critical Alarm Modal
  isCriticalModalOpen: boolean;
  setIsCriticalModalOpen: (open: boolean) => void;

  // Fail-Safe Valve Actuation & Security Modal
  securityModal: SecurityModalState;
  requestValveAction: (action: ValveStatus) => void;
  closeSecurityModal: () => void;
  confirmValveAction: (pin: string) => { success: boolean; error?: string };
  emergencyDirectTrip: () => void;
  resetValveTrip: () => void;
  holdProgress: number; // 0 to 100%
  startHoldToCutoff: () => void;
  cancelHoldToCutoff: () => void;

  // Diagnostics & Warmup
  isDiagnosticsOpen: boolean;
  setIsDiagnosticsOpen: (open: boolean) => void;
  triggerSensorWarmup: () => void;

  // Industrial Interlocks (LOTO & Keyed Switch)
  toggleLoto: () => void;
  toggleMaintenanceKey: () => void;

  // Browser Notifications
  requestNotificationPermission: () => Promise<boolean>;

  // CSV Export
  exportTelemetryCsv: () => void;
  acknowledgeIncident: (id: string) => void;

  // Simulator Controls
  isSimulatorOpen: boolean;
  setIsSimulatorOpen: (open: boolean) => void;
  isLiveStreaming: boolean;
  toggleLiveStreaming: () => void;
  setManualPpm: (ppm: number) => void;
  applyPreset: (preset: SimulatorPreset) => void;
  toggleConnectionStatus: () => void;
  setSimulatedTemperature: (temp: number) => void;
  setSimulatedHumidity: (humidity: number) => void;
}

const IoTContext = createContext<IoTContextType | undefined>(undefined);

export const IoTProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialHistory = useRef(generateInitialTelemetryHistory());

  // 1. Gas Reading
  const [gasReading, setGasReading] = useState<GasReading>({
    ppm: 124,
    adcRaw: 549, // 12-bit raw analog count (0 - 4095) on GPIO 34
    sensorVoltage: 1.18, // 0 - 3.30V analog rail
    rateOfChange: 0,
    rocPerSec: 0,
    hazardLevel: 'SAFE',
    timestamp: new Date().toISOString(),
    lelPercentage: parseFloat(((124 / 20000) * 100).toFixed(2)),
    peakPpmToday: 785,
  });

  const prevPpmRef = useRef<number>(124);
  const prevTimeRef = useRef<number>(Date.now());
  const smoothedRocRef = useRef<number>(0);
  const prevHazardRef = useRef<GasHazardLevel>('SAFE');

  // 2. Valve Telemetry
  const [valve, setValve] = useState<ValveTelemetry>({
    status: 'OPEN',
    actuationStage: 'IDLE',
    tripLatencyMs: 118,
    coilVoltageVolts: 12.1,
    pressureLinePsi: 44.2,
    lastActuatedAt: new Date(Date.now() - 1000 * 60 * 35).toLocaleTimeString(),
    isAutoTripped: false,
    autoCutoffThresholdPpm: 650,
    totalTripsCount: 4,
    lotoEngaged: false,
    maintenanceKeyTurned: false,
    mechanicalRelayState: 'ENERGIZED_NOMINAL',
  });

  // Hold-to-actuate state
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const holdTimerRef = useRef<number | null>(null);

  // 3. Environmental Telemetry
  const [env, setEnv] = useState<EnvironmentalTelemetry>({
    temperature: 24.6,
    humidity: 49.2,
    rsRoRatio: 1.14,
    rsRoStatus: 'OPTIMAL',
    sensorPreheatHours: 142.5,
    exhaustFanSpeedPercent: 0,
    exhaustFanActive: false,
  });

  // 4. Device Health & Diagnostics
  const [device, setDevice] = useState<DeviceHealth>({
    deviceId: import.meta.env.VITE_DEVICE_ID || 'ESP32-GAS-NODE-01',
    location: import.meta.env.VITE_DEVICE_LOCATION || 'Main Commercial Kitchen - Burner Header A',
    firmwareVersion: 'v2.4.1-ota',
    connectionStatus: 'ONLINE',
    transportProtocol: 'WebSocket / MQTT 8883 (TLS 1.3)',
    transportMode: 'MQTT_WSS',
    rssiDbm: -64,
    lastHeartbeatSecondsAgo: 0,
    lastPacketTimestamp: Date.now(),
    powerSource: 'MAINS',
    batteryPercent: 98,
    mainsVoltage: 230,
    uptimeHours: 318,
    diagnostics: {
      freeHeapKb: 198,
      totalHeapKb: 320,
      cpuFreqMhz: 240,
      flashSizeMb: 16,
      packetLossPercent: 0.04,
      pingRttMs: 18,
      pingJitterMs: 2.1,
      macAddress: '24:6F:28:B4:7A:12',
      reconnectBackoffSeconds: 0,
      taskWdtStatus: 'ACTIVE (NORMAL)',
      ipAddress: '192.168.1.150',
      lastRawPayloadJson: JSON.stringify({
        node_id: 'ESP32-GAS-NODE-01',
        ts: Math.floor(Date.now() / 1000),
        adc_ch34: 549,
        ppm: 124,
        v_sensor: 1.18,
        rs_ro: 1.14,
        solenoid_relay: 1,
        psi_transducer: 44.2,
        rtt_ms: 18,
      }, null, 2),
    },
    warmup: {
      isWarmingUp: false,
      warmupSecondsRemaining: 0,
      totalWarmupSeconds: 30,
    },
  });

  // Fullscreen Critical Alarm Modal State
  const [isCriticalModalOpen, setIsCriticalModalOpen] = useState<boolean>(false);

  // Diagnostics Drawer
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState<boolean>(false);

  // 5. Incident Log
  const [incidents, setIncidents] = useState<IncidentEvent[]>(INITIAL_INCIDENT_LOGS);

  // 6. Telemetry History Buffers (capped ring buffer)
  const [telemetryHistory, setTelemetryHistory] = useState(initialHistory.current);
  const [activeTimeframe, setActiveTimeframe] = useState<TimeframeSelection>('1m');

  // Audio & Notification State
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(true);
  const [buzzerMode, setBuzzerModeState] = useState<BuzzerToneMode>('AUTO');
  const lastBuzzerModeChangeRef = useRef<number>(0);

  // Security Modal State
  const [securityModal, setSecurityModal] = useState<SecurityModalState>({
    isOpen: false,
    targetAction: 'CLOSED',
  });

  // Simulator Drawer State
  const [isSimulatorOpen, setIsSimulatorOpen] = useState<boolean>(false);
  const [isLiveStreaming, setIsLiveStreaming] = useState<boolean>(true);

  // Check ?demo=true URL query parameter on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('demo') === 'true') {
        setIsSimulatorOpen(true);
      }
    }
  }, []);

  const WARNING_THRESHOLD = 250;
  const CRITICAL_THRESHOLD = 650;

  const computeHazardLevel = (ppm: number): GasHazardLevel => {
    if (ppm >= CRITICAL_THRESHOLD) return 'CRITICAL';
    if (ppm >= WARNING_THRESHOLD) return 'WARNING';
    return 'SAFE';
  };

  const lastReconnectAttemptRef = useRef<number>(0);

  // Watchdog timer: checks every 1s for heartbeat, stale threshold (> 8s), and auto-recovers stalled MQTT
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const diffMs = now - device.lastPacketTimestamp;

      // If no packet for > 8s while in MQTT mode, actively trigger WebSocket reconnect (every 10s cooldown)
      if (
        device.transportMode === 'MQTT_WSS' &&
        diffMs > 8000 &&
        now - lastReconnectAttemptRef.current > 10000
      ) {
        lastReconnectAttemptRef.current = now;
        mqttService.connect();
      }

      setDevice((prev) => {
        let connStatus = prev.connectionStatus;
        if (diffMs <= 8000) {
          connStatus = 'ONLINE';
        } else if (connStatus !== 'OFFLINE') {
          connStatus = 'STALE';
        }

        return {
          ...prev,
          connectionStatus: connStatus,
          lastHeartbeatSecondsAgo: Math.min(60, Math.floor(diffMs / 1000)),
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [device.lastPacketTimestamp, device.transportMode]);

  // Warmup countdown timer
  useEffect(() => {
    if (!device.warmup.isWarmingUp) return;

    const timer = setInterval(() => {
      setDevice((prev) => {
        const remaining = prev.warmup.warmupSecondsRemaining - 1;
        if (remaining <= 0) {
          return {
            ...prev,
            warmup: { ...prev.warmup, isWarmingUp: false, warmupSecondsRemaining: 0 },
          };
        }
        return {
          ...prev,
          warmup: { ...prev.warmup, warmupSecondsRemaining: remaining },
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [device.warmup.isWarmingUp]);

  // Trigger Sensor Warm-Up Simulation (30-second cycle)
  const triggerSensorWarmup = () => {
    setDevice((prev) => ({
      ...prev,
      warmup: {
        isWarmingUp: true,
        warmupSecondsRemaining: 30,
        totalWarmupSeconds: 30,
      },
    }));
  };

  // Update telemetry and auto-cutoff logic
  const updatePpmValue = useCallback((newPpm: number, hardwareMeta?: { adcRaw?: number; isUno?: boolean; deviceId?: string }) => {
    const clampedPpm = Math.max(0, Math.min(2000, Math.round(newPpm)));
    const now = Date.now();
    const dtSeconds = Math.max(0.5, (now - prevTimeRef.current) / 1000);
    
    const rawRocPerSec = (clampedPpm - prevPpmRef.current) / dtSeconds;
    smoothedRocRef.current = smoothedRocRef.current * 0.7 + rawRocPerSec * 0.3;
    const finalRocPerSec = Math.round(smoothedRocRef.current * 10) / 10;
    const finalRocPerMin = Math.round(finalRocPerSec * 60 * 10) / 10;

    prevPpmRef.current = clampedPpm;
    prevTimeRef.current = now;

    const hazard = computeHazardLevel(clampedPpm);
    const lel = parseFloat(((clampedPpm / 20000) * 100).toFixed(2));

    let fanSpeed = 0;
    if (hazard === 'CRITICAL') fanSpeed = 100;
    else if (hazard === 'WARNING') fanSpeed = 65;

    const isUno = hardwareMeta?.isUno ?? device.deviceId.startsWith('ARDUINO');
    const maxAdc = isUno ? 1023 : 4095;
    const vRef = isUno ? 5.0 : 3.3;
    const adcRaw = typeof hardwareMeta?.adcRaw === 'number'
      ? Math.min(maxAdc, Math.max(0, Math.round(hardwareMeta.adcRaw)))
      : Math.min(maxAdc, Math.max(0, Math.round(clampedPpm * (isUno ? 0.62 : 1.85) + (isUno ? 34 : 320))));
    const sensorVoltage = parseFloat(((adcRaw / maxAdc) * vRef).toFixed(2));

    setEnv((prev) => ({
      ...prev,
      exhaustFanSpeedPercent: fanSpeed,
      exhaustFanActive: fanSpeed > 0,
      rsRoRatio: parseFloat((1.14 - (clampedPpm / 2000) * 0.45).toFixed(2)),
    }));

    setGasReading((prev) => {
      const newPeak = Math.max(prev.peakPpmToday, clampedPpm);
      return {
        ppm: clampedPpm,
        adcRaw,
        sensorVoltage,
        rateOfChange: finalRocPerMin,
        rocPerSec: finalRocPerSec,
        hazardLevel: hazard,
        timestamp: new Date().toISOString(),
        lelPercentage: lel,
        peakPpmToday: newPeak,
      };
    });

    const wasCritical = prevHazardRef.current === 'CRITICAL';
    prevHazardRef.current = hazard;

    if (hazard === 'CRITICAL' && !wasCritical) {
      setIsCriticalModalOpen(true);
    }

    // AUTO CUTOFF LOGIC: If PPM >= 650, automatically trip valve (side effects outside setValve updater)
    if (clampedPpm >= CRITICAL_THRESHOLD && valve.status === 'OPEN') {
      const tripLatency = 110 + Math.floor(Math.random() * 25);
      audioAlertEngine.playValveActuationSound(false);
      mqttService.publishSolenoidCommand('CUTOFF', 'Autonomous Safety Trip');

      notificationManager.sendHazardNotification(
        'CRITICAL GAS LEAK HAZARD',
        `LPG concentration breached ${clampedPpm} PPM! Solenoid valve cut off fuel supply.`,
        true
      );

      const newIncident: IncidentEvent = {
        id: `INC-${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
        timestamp: new Date().toISOString(),
        ppmPeak: clampedPpm,
        hazardLevel: 'CRITICAL',
        valveResponse: 'TRIPPED_CUTOFF',
        acknowledged: false,
        location: 'Kitchen Header / Solenoid Valve Station',
        durationSeconds: 15,
      };

      setIncidents((prevInc) => [newIncident, ...prevInc]);

      setValve((prevValve) => ({
        ...prevValve,
        status: 'CLOSED',
        actuationStage: 'VERIFIED',
        isAutoTripped: true,
        tripLatencyMs: tripLatency,
        lastActuatedAt: new Date().toLocaleTimeString(),
        pressureLinePsi: 0.4,
        totalTripsCount: prevValve.totalTripsCount + 1,
        mechanicalRelayState: 'DEENERGIZED_ISOLATED',
      }));
    }

    // Tab title alert and sound handling
    if (hazard === 'CRITICAL') {
      audioAlertEngine.startCriticalAlarm();
      notificationManager.startBlinkingTitle(`CRITICAL LEAK: ${clampedPpm} PPM`);
    } else {
      audioAlertEngine.stopCriticalAlarm();
      notificationManager.stopBlinkingTitle();
      if (hazard === 'WARNING' && Math.random() < 0.2) {
        audioAlertEngine.playWarningChirp();
      }
    }

    // Refresh packet timestamp to keep connection ONLINE & update telemetry diagnostics
    const rtt = Math.max(12, Math.round(18 + (Math.random() - 0.5) * 4));
    const jitter = parseFloat((2.1 + (Math.random() - 0.5) * 0.8).toFixed(1));
    const payload = JSON.stringify({
      node_id: hardwareMeta?.deviceId || device.deviceId,
      ts: Math.floor(now / 1000),
      adc_ch: isUno ? 'A0' : 'CH34',
      adc_raw: adcRaw,
      ppm: clampedPpm,
      v_sensor: sensorVoltage,
      rs_ro: parseFloat((1.14 - (clampedPpm / 2000) * 0.45).toFixed(2)),
      solenoid_relay: valve.status === 'OPEN' ? 1 : 0,
      psi_transducer: valve.status === 'OPEN' ? 44.2 : 0.4,
      rtt_ms: rtt
    }, null, 2);

    setDevice((prev) => ({
      ...prev,
      lastPacketTimestamp: now,
      connectionStatus: 'ONLINE',
      diagnostics: {
        ...prev.diagnostics,
        pingRttMs: rtt,
        pingJitterMs: jitter,
        lastRawPayloadJson: payload,
      },
    }));

    // Append to rolling ring buffers for 1m, 5m, 15m, 1h
    setTelemetryHistory((prev) => {
      const nowLabel = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
      const newPoint: TelemetryDataPoint = {
        timestamp: new Date().toISOString(),
        timeLabel: nowLabel,
        ppm: clampedPpm,
        temperature: env.temperature,
        humidity: env.humidity,
        valveStatus: valve.status,
      };

      const updatedLive = [...prev.live1m.slice(1), newPoint];
      const updated5m = [...prev.min5.slice(1), newPoint];
      const updated15m = [...prev.min15.slice(1), newPoint];
      const updated1h = [...prev.hour1.slice(1), newPoint];

      return {
        live1m: updatedLive,
        min5: updated5m,
        min15: updated15m,
        hour1: updated1h,
      };
    });
  }, [env.temperature, env.humidity, valve.status]);

  // Live Simulation Stream Interval (2s ticks)
  useEffect(() => {
    if (!isLiveStreaming) return;

    const interval = setInterval(() => {
      setGasReading((current) => {
        let delta = (Math.random() - 0.48) * 8;
        if (current.hazardLevel === 'CRITICAL' && valve.status === 'CLOSED') {
          delta = -18 - Math.random() * 12;
        }

        const nextPpm = Math.max(45, Math.min(2000, current.ppm + delta));
        updatePpmValue(nextPpm);
        return current;
      });

      setEnv((prev) => ({
        ...prev,
        temperature: parseFloat((prev.temperature + (Math.random() * 0.1 - 0.05)).toFixed(1)),
        humidity: parseFloat((prev.humidity + (Math.random() * 0.2 - 0.1)).toFixed(1)),
      }));

      setDevice((prev) => ({
        ...prev,
        rssiDbm: -64 + Math.floor(Math.random() * 4 - 2),
        diagnostics: {
          ...prev.diagnostics,
          freeHeapKb: Math.max(160, Math.min(240, prev.diagnostics.freeHeapKb + Math.floor(Math.random() * 4 - 2))),
        },
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, [isLiveStreaming, updatePpmValue, valve.status]);

  const updatePpmValueRef = useRef(updatePpmValue);
  useEffect(() => {
    updatePpmValueRef.current = updatePpmValue;
  }, [updatePpmValue]);

  // Live MQTT Telemetry Subscription (Streams from bridge.py / Arduino / ESP32)
  useEffect(() => {
    mqttService.connect();

    const unsubTelemetry = mqttService.onTelemetry((telemetry) => {
      if (!telemetry) return;

      // Real hardware packet received: pause synthetic drift so real sensor has priority
      setIsLiveStreaming(false);

      const isUno = Boolean(telemetry.deviceId && telemetry.deviceId.startsWith('ARDUINO'));

      if (telemetry.deviceId) {
        setDevice((prev) => ({
          ...prev,
          deviceId: telemetry.deviceId,
          rssiDbm: typeof telemetry.rssiDbm === 'number' ? telemetry.rssiDbm : prev.rssiDbm,
          connectionStatus: 'ONLINE',
          lastPacketTimestamp: Date.now(),
        }));
      }

      if (typeof telemetry.gasPpm === 'number') {
        updatePpmValueRef.current(telemetry.gasPpm, {
          adcRaw: telemetry.adcRaw,
          isUno,
          deviceId: telemetry.deviceId,
        });
      }

      if (typeof telemetry.temperature === 'number' || typeof telemetry.humidity === 'number') {
        setEnv((prev) => ({
          ...prev,
          temperature: typeof telemetry.temperature === 'number' ? telemetry.temperature : prev.temperature,
          humidity: typeof telemetry.humidity === 'number' ? telemetry.humidity : prev.humidity,
          rsRoRatio: typeof telemetry.rsRoRatio === 'number' ? telemetry.rsRoRatio : prev.rsRoRatio,
        }));
      }

      if (typeof telemetry.valveOpen === 'boolean') {
        const nextStatus = telemetry.valveOpen ? 'OPEN' : 'CLOSED';
        setValve((prev) => ({
          ...prev,
          status: nextStatus,
          pressureLinePsi: typeof telemetry.pressurePsi === 'number' ? telemetry.pressurePsi : (nextStatus === 'OPEN' ? 44.2 : 0.4),
          mechanicalRelayState: nextStatus === 'OPEN' ? 'ENERGIZED_NOMINAL' : 'DEENERGIZED_ISOLATED',
        }));
      }

      if (telemetry.buzzerMode && Date.now() - lastBuzzerModeChangeRef.current > 2000) {
        setBuzzerModeState(telemetry.buzzerMode);
        audioAlertEngine.setToneMode(telemetry.buzzerMode);
      }
    });

    const unsubStatus = mqttService.onStatusChange((status) => {
      setDevice((prev) => ({
        ...prev,
        connectionStatus:
          status === 'CONNECTED'
            ? prev.lastPacketTimestamp && Date.now() - prev.lastPacketTimestamp <= 8000
              ? 'ONLINE'
              : prev.connectionStatus
            : status === 'RECONNECTING'
            ? 'RECONNECTING'
            : prev.connectionStatus,
      }));
    });

    const handleOnline = () => {
      lastReconnectAttemptRef.current = Date.now();
      mqttService.connect();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('online', handleOnline);
      unsubTelemetry();
      unsubStatus();
    };
  }, []);

  // Fail-Safe Hold-to-Actuate Cutoff Logic (1.5-second hold)
  const startHoldToCutoff = () => {
    if (valve.status === 'CLOSED') return;

    if (holdTimerRef.current !== null) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    setHoldProgress(0);
    setValve((prev) => ({ ...prev, actuationStage: 'HOLDING' }));

    const startTime = Date.now();
    const duration = 1500; // 1.5 seconds

    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setHoldProgress(pct);

      if (pct >= 100) {
        if (holdTimerRef.current !== null) {
          clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
        }

        // Trigger actuation
        setValve((prev) => ({ ...prev, actuationStage: 'ACTUATING' }));
        audioAlertEngine.playValveActuationSound(false);
        mqttService.publishSolenoidCommand('CUTOFF', 'Operator Hold-to-Trigger Cutoff');

        setTimeout(() => {
          setValve((prev) => ({
            ...prev,
            status: 'CLOSED',
            actuationStage: 'VERIFIED',
            pressureLinePsi: 0.3,
            lastActuatedAt: new Date().toLocaleTimeString(),
            totalTripsCount: prev.totalTripsCount + 1,
            mechanicalRelayState: 'DEENERGIZED_ISOLATED',
          }));

          setIncidents((prev) => [
            {
              id: `INC-HLD-${Date.now().toString().slice(-4)}`,
              timestamp: new Date().toISOString(),
              ppmPeak: gasReading.ppm,
              hazardLevel: gasReading.hazardLevel,
              valveResponse: 'TRIPPED_CUTOFF',
              acknowledged: true,
              acknowledgedAt: new Date().toISOString(),
              acknowledgedBy: 'Operator (Hold-to-Actuate Verified)',
              location: 'Header Solenoid Cutoff Button',
              durationSeconds: 0,
            },
            ...prev,
          ]);

          setHoldProgress(0);
        }, 160);
      }
    }, 30);
  };

  const cancelHoldToCutoff = () => {
    if (holdTimerRef.current !== null) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
    setValve((prev) => ({
      ...prev,
      actuationStage: prev.status === 'CLOSED' ? 'VERIFIED' : 'IDLE',
    }));
  };

  // Two-Step Security PIN Modal
  const requestValveAction = (action: ValveStatus) => {
    setSecurityModal({
      isOpen: true,
      targetAction: action,
    });
  };

  const closeSecurityModal = () => {
    setSecurityModal((prev) => ({ ...prev, isOpen: false }));
  };

  const confirmValveAction = (pin: string): { success: boolean; error?: string } => {
    if (pin !== '1234') {
      return { success: false, error: 'Incorrect Authorization PIN. Access Denied.' };
    }

    const target = securityModal.targetAction;
    const latency = 112 + Math.floor(Math.random() * 20);

    setValve((prev) => ({
      ...prev,
      status: target,
      actuationStage: 'VERIFIED',
      tripLatencyMs: latency,
      lastActuatedAt: new Date().toLocaleTimeString(),
      isAutoTripped: false,
      pressureLinePsi: target === 'OPEN' ? 44.2 : 0.8,
      totalTripsCount: target === 'CLOSED' ? prev.totalTripsCount + 1 : prev.totalTripsCount,
      mechanicalRelayState: target === 'OPEN' ? 'ENERGIZED_NOMINAL' : 'DEENERGIZED_ISOLATED',
    }));

    audioAlertEngine.playValveActuationSound(target === 'OPEN');
    mqttService.publishSolenoidCommand(target === 'OPEN' ? 'OPEN' : 'CUTOFF', 'Authorized Operator (PIN Validated)');

    setIncidents((prev) => [
      {
        id: `INC-MAN-${Date.now().toString().slice(-4)}`,
        timestamp: new Date().toISOString(),
        ppmPeak: gasReading.ppm,
        hazardLevel: gasReading.hazardLevel,
        valveResponse: target === 'CLOSED' ? 'MANUAL_OVERRIDE' : 'STANDBY',
        acknowledged: true,
        acknowledgedAt: new Date().toISOString(),
        acknowledgedBy: 'Authorized Operator (PIN Validated)',
        location: 'Manual Remote Command',
        durationSeconds: 0,
      },
      ...prev,
    ]);

    setSecurityModal({ isOpen: false, targetAction: 'CLOSED' });
    return { success: true };
  };

  const emergencyDirectTrip = () => {
    audioAlertEngine.playValveActuationSound(false);
    mqttService.publishSolenoidCommand('CUTOFF', 'Emergency Killswitch Engaged');
    setValve((prev) => ({
      ...prev,
      status: 'CLOSED',
      actuationStage: 'VERIFIED',
      tripLatencyMs: 98,
      lastActuatedAt: new Date().toLocaleTimeString(),
      isAutoTripped: false,
      pressureLinePsi: 0.2,
      totalTripsCount: prev.totalTripsCount + 1,
      mechanicalRelayState: 'DEENERGIZED_ISOLATED',
    }));

    setIncidents((prev) => [
      {
        id: `INC-EMG-${Date.now().toString().slice(-4)}`,
        timestamp: new Date().toISOString(),
        ppmPeak: gasReading.ppm,
        hazardLevel: gasReading.hazardLevel,
        valveResponse: 'TRIPPED_CUTOFF',
        acknowledged: true,
        acknowledgedAt: new Date().toISOString(),
        acknowledgedBy: 'Emergency Kill-Switch Engaged',
        location: 'Header Master Shutoff Panel',
        durationSeconds: 0,
      },
      ...prev,
    ]);
  };

  const toggleLoto = () => {
    setValve((prev) => ({
      ...prev,
      lotoEngaged: !prev.lotoEngaged,
    }));
  };

  const toggleMaintenanceKey = () => {
    setValve((prev) => ({
      ...prev,
      maintenanceKeyTurned: !prev.maintenanceKeyTurned,
    }));
  };

  const resetValveTrip = () => {
    requestValveAction('OPEN');
  };

  const acknowledgeIncident = (id: string) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === id
          ? {
              ...inc,
              acknowledged: true,
              acknowledgedAt: new Date().toISOString(),
              acknowledgedBy: 'Shift Supervisor (Ack via Console)',
            }
          : inc
      )
    );
  };

  const toggleSoundMuted = () => {
    const nextState = !isSoundMuted;
    setIsSoundMuted(nextState);
    audioAlertEngine.setMuted(nextState);
  };

  const testPiezoSiren = () => {
    audioAlertEngine.testPiezoBuzzer();
  };

  const testHardwareBuzzer = () => {
    mqttService.publishSolenoidCommand('TEST', 'Hardware Buzzer Diagnostic');
  };

  const setBuzzerMode = (mode: BuzzerToneMode) => {
    lastBuzzerModeChangeRef.current = Date.now();
    setBuzzerModeState(mode);
    audioAlertEngine.setToneMode(mode);
    mqttService.publishSolenoidCommand(`MODE:${mode}`, 'Operator Tone Mode Selection');
  };

  const toggleTransportMode = () => {
    setDevice((prev) => {
      const nextMode: TransportMode = prev.transportMode === 'MQTT_WSS' ? 'LOCAL_REST' : 'MQTT_WSS';
      const host = import.meta.env.VITE_ESP32_API_HOST || 'http://192.168.1.150';
      if (nextMode === 'MQTT_WSS') {
        mqttService.connect();
      } else {
        mqttService.disconnect();
      }
      return {
        ...prev,
        transportMode: nextMode,
        transportProtocol:
          nextMode === 'LOCAL_REST'
            ? `ESP32 Local REST (${host})`
            : 'WebSocket / MQTT 8883 (TLS 1.3)',
        connectionStatus: 'ONLINE',
      };
    });
  };

  const setTransportMode = (mode: TransportMode) => {
    setDevice((prev) => {
      const host = import.meta.env.VITE_ESP32_API_HOST || 'http://192.168.1.150';
      if (mode === 'MQTT_WSS') {
        mqttService.connect();
      } else {
        mqttService.disconnect();
      }
      return {
        ...prev,
        transportMode: mode,
        transportProtocol:
          mode === 'LOCAL_REST'
            ? `ESP32 Local REST (${host})`
            : 'WebSocket / MQTT 8883 (TLS 1.3)',
        connectionStatus: 'ONLINE',
      };
    });
  };

  const requestNotificationPermission = async () => {
    return await notificationManager.requestPermission();
  };

  const exportTelemetryCsv = () => {
    const activeData =
      activeTimeframe === '1m'
        ? telemetryHistory.live1m
        : activeTimeframe === '5m'
        ? telemetryHistory.min5
        : activeTimeframe === '15m'
        ? telemetryHistory.min15
        : telemetryHistory.hour1;
    exportTelemetryHistoryToCSV(activeData);
  };

  const applyPreset = (preset: SimulatorPreset) => {
    updatePpmValue(preset.ppm);
  };

  const setManualPpm = (ppm: number) => {
    updatePpmValue(ppm);
  };

  const toggleLiveStreaming = () => {
    setIsLiveStreaming((prev) => !prev);
  };

  const toggleConnectionStatus = () => {
    setDevice((prev) => ({
      ...prev,
      connectionStatus: prev.connectionStatus === 'ONLINE' ? 'OFFLINE' : 'ONLINE',
    }));
  };

  const setSimulatedTemperature = (t: number) => {
    setEnv((prev) => ({ ...prev, temperature: t }));
  };

  const setSimulatedHumidity = (h: number) => {
    setEnv((prev) => ({ ...prev, humidity: h }));
  };

  return (
    <IoTContext.Provider
      value={{
        gasReading,
        valve,
        env,
        device,
        incidents,
        telemetryHistory,
        timeframe: activeTimeframe,
        setTimeframe: setActiveTimeframe,
        isSoundMuted,
        toggleSoundMuted,
        testPiezoSiren,
        testHardwareBuzzer,
        buzzerMode,
        setBuzzerMode,
        transportMode: device.transportMode,
        toggleTransportMode,
        setTransportMode,
        isCriticalModalOpen,
        setIsCriticalModalOpen,
        securityModal,
        requestValveAction,
        closeSecurityModal,
        confirmValveAction,
        emergencyDirectTrip,
        resetValveTrip,
        holdProgress,
        startHoldToCutoff,
        cancelHoldToCutoff,
        isDiagnosticsOpen,
        setIsDiagnosticsOpen,
        triggerSensorWarmup,
        toggleLoto,
        toggleMaintenanceKey,
        requestNotificationPermission,
        exportTelemetryCsv,
        acknowledgeIncident,
        isSimulatorOpen,
        setIsSimulatorOpen,
        isLiveStreaming,
        toggleLiveStreaming,
        setManualPpm,
        applyPreset,
        toggleConnectionStatus,
        setSimulatedTemperature,
        setSimulatedHumidity,
      }}
    >
      {children}
    </IoTContext.Provider>
  );
};

export const useIoT = () => {
  const context = useContext(IoTContext);
  if (!context) {
    throw new Error('useIoT must be used within an IoTProvider');
  }
  return context;
};
