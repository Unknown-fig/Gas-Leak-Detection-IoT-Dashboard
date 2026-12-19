export type GasHazardLevel = 'SAFE' | 'WARNING' | 'CRITICAL';

export type ValveStatus = 'OPEN' | 'CLOSED';

export type ValveActuationStage = 'IDLE' | 'HOLDING' | 'ACTUATING' | 'VERIFIED' | 'FAILED_TIMEOUT';

export type ConnectionStatus = 'ONLINE' | 'DEGRADED' | 'STALE' | 'OFFLINE' | 'RECONNECTING';

export type TransportMode = 'MQTT_WSS' | 'LOCAL_REST';

export type PowerSource = 'MAINS' | 'BATTERY';

export type BuzzerToneMode = 'AUTO' | 'SIREN' | 'PULSE' | 'STEADY' | 'MUTE';

export interface GasReading {
  ppm: number;
  adcRaw: number; // 12-bit raw analog count (0 - 4095) on GPIO 34
  sensorVoltage: number; // 0 - 3.30V analog rail
  rateOfChange: number; // PPM/min
  rocPerSec: number; // Rate of change in PPM/s
  hazardLevel: GasHazardLevel;
  timestamp: string;
  lelPercentage: number; // % of Lower Explosive Limit
  peakPpmToday: number;
}

export interface EnvironmentalTelemetry {
  temperature: number; // °C
  humidity: number; // %
  rsRoRatio: number; // Baseline heating element resistance ratio (MQ-6/MQ-2)
  rsRoStatus: 'OPTIMAL' | 'DRIFT_DETECTED' | 'CALIBRATION_REQUIRED';
  sensorPreheatHours: number;
  exhaustFanSpeedPercent: number; // 0 to 100%
  exhaustFanActive: boolean;
}

export interface ValveTelemetry {
  status: ValveStatus;
  actuationStage: ValveActuationStage;
  tripLatencyMs: number;
  coilVoltageVolts: number;
  pressureLinePsi: number;
  lastActuatedAt: string;
  isAutoTripped: boolean;
  autoCutoffThresholdPpm: number;
  totalTripsCount: number;
  lotoEngaged: boolean; // Physical Lockout-Tagout Safety Guard
  maintenanceKeyTurned: boolean; // Keyed authorization switch
  mechanicalRelayState: 'ENERGIZED_NOMINAL' | 'DEENERGIZED_ISOLATED';
}

export interface Esp32Diagnostics {
  freeHeapKb: number;
  totalHeapKb: number;
  cpuFreqMhz: number;
  flashSizeMb: number;
  packetLossPercent: number;
  pingRttMs: number;
  pingJitterMs: number;
  macAddress: string;
  reconnectBackoffSeconds: number;
  taskWdtStatus: 'ACTIVE (NORMAL)' | 'TRIGGERED';
  ipAddress: string;
  lastRawPayloadJson: string;
}

export interface SensorWarmupState {
  isWarmingUp: boolean;
  warmupSecondsRemaining: number;
  totalWarmupSeconds: number;
}

export interface DeviceHealth {
  deviceId: string;
  location: string;
  firmwareVersion: string;
  connectionStatus: ConnectionStatus;
  transportProtocol: string;
  transportMode: TransportMode;
  rssiDbm: number;
  lastHeartbeatSecondsAgo: number;
  lastPacketTimestamp: number;
  powerSource: PowerSource;
  batteryPercent: number;
  mainsVoltage: number;
  uptimeHours: number;
  diagnostics: Esp32Diagnostics;
  warmup: SensorWarmupState;
}

export interface IncidentEvent {
  id: string;
  timestamp: string;
  ppmPeak: number;
  hazardLevel: GasHazardLevel;
  valveResponse: 'TRIPPED_CUTOFF' | 'MAINTAINED_OPEN' | 'MANUAL_OVERRIDE' | 'STANDBY';
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  location: string;
  durationSeconds: number;
}

export interface TelemetryDataPoint {
  timestamp: string;
  timeLabel: string;
  ppm: number;
  temperature: number;
  humidity: number;
  valveStatus: ValveStatus;
  pressurePsi?: number;
  hazardLevel?: GasHazardLevel;
}

export type TimeframeSelection = '1m' | '5m' | '15m' | '1h';

export interface SimulatorPreset {
  id: string;
  label: string;
  ppm: number;
  description: string;
  hazardLevel: GasHazardLevel;
}
