import type { IncidentEvent, TelemetryDataPoint } from '../types/iot';

export const INITIAL_INCIDENT_LOGS: IncidentEvent[] = [
  {
    id: 'INC-2026-0891',
    timestamp: new Date(Date.now() - 1000 * 60 * 42).toISOString(), // 42 mins ago
    ppmPeak: 785,
    hazardLevel: 'CRITICAL',
    valveResponse: 'TRIPPED_CUTOFF',
    acknowledged: true,
    acknowledgedAt: new Date(Date.now() - 1000 * 60 * 38).toISOString(),
    acknowledgedBy: 'Safety Officer (Console #2)',
    location: 'Main Commercial Kitchen - Burner Bay 3',
    durationSeconds: 145,
  },
  {
    id: 'INC-2026-0890',
    timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(), // 3 hours ago
    ppmPeak: 420,
    hazardLevel: 'WARNING',
    valveResponse: 'MAINTAINED_OPEN',
    acknowledged: true,
    acknowledgedAt: new Date(Date.now() - 1000 * 60 * 175).toISOString(),
    acknowledgedBy: 'System Auto-Cleared',
    location: 'LPG Manifold Regulator Station',
    durationSeconds: 82,
  },
  {
    id: 'INC-2026-0889',
    timestamp: new Date(Date.now() - 1000 * 60 * 540).toISOString(), // 9 hours ago
    ppmPeak: 145,
    hazardLevel: 'SAFE',
    valveResponse: 'STANDBY',
    acknowledged: true,
    acknowledgedAt: new Date(Date.now() - 1000 * 60 * 539).toISOString(),
    acknowledgedBy: 'Scheduled Auto-Diagnostic',
    location: 'Main Gas Line - Ingress Flange',
    durationSeconds: 30,
  },
  {
    id: 'INC-2026-0888',
    timestamp: new Date(Date.now() - 1000 * 60 * 1120).toISOString(), // ~18 hours ago
    ppmPeak: 580,
    hazardLevel: 'WARNING',
    valveResponse: 'MAINTAINED_OPEN',
    acknowledged: true,
    acknowledgedAt: new Date(Date.now() - 1000 * 60 * 1110).toISOString(),
    acknowledgedBy: 'Site Ops Shift Lead',
    location: 'Boiler Feed Header',
    durationSeconds: 190,
  },
];

export function generateInitialTelemetryHistory(): {
  live1m: TelemetryDataPoint[];
  min5: TelemetryDataPoint[];
  min15: TelemetryDataPoint[];
  hour1: TelemetryDataPoint[];
} {
  const now = Date.now();

  // 1. Live 1m (last 60 seconds - 30 points, every 2s)
  const live1m: TelemetryDataPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const t = new Date(now - i * 2000);
    const basePpm = 118 + Math.sin(i * 0.4) * 12 + (Math.random() * 6 - 3);
    const temp = 24.2 + Math.sin(i * 0.2) * 0.4;
    const humidity = 48.5 + Math.cos(i * 0.2) * 0.5;

    live1m.push({
      timestamp: t.toISOString(),
      timeLabel: t.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' }),
      ppm: Math.round(basePpm),
      temperature: parseFloat(temp.toFixed(1)),
      humidity: parseFloat(humidity.toFixed(1)),
      valveStatus: 'OPEN',
    });
  }

  // 2. 5 Minutes (30 points, every 10s)
  const min5: TelemetryDataPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const t = new Date(now - i * 10 * 1000);
    const ppm = 120 + Math.sin(i * 0.35) * 18 + (Math.random() * 8 - 4);
    const temp = 24.1 + Math.sin(i * 0.15) * 0.3;
    const humidity = 48.8 + Math.cos(i * 0.15) * 0.4;

    min5.push({
      timestamp: t.toISOString(),
      timeLabel: t.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' }),
      ppm: Math.round(ppm),
      temperature: parseFloat(temp.toFixed(1)),
      humidity: parseFloat(humidity.toFixed(1)),
      valveStatus: 'OPEN',
    });
  }

  // 3. 15 Minutes (30 points, every 30s)
  const min15: TelemetryDataPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const t = new Date(now - i * 30 * 1000);
    let ppm = 116 + Math.sin(i * 0.25) * 22 + (Math.random() * 10 - 5);
    // Transient spike 6 mins ago
    if (i >= 10 && i <= 14) {
      ppm += 95; // bump to ~230 PPM
    }
    const temp = 24.0 + Math.sin(i * 0.1) * 0.5;
    const humidity = 49.2 - Math.cos(i * 0.1) * 0.6;

    min15.push({
      timestamp: t.toISOString(),
      timeLabel: t.toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' }),
      ppm: Math.round(ppm),
      temperature: parseFloat(temp.toFixed(1)),
      humidity: parseFloat(humidity.toFixed(1)),
      valveStatus: 'OPEN',
    });
  }

  // 4. 1 Hour (last 60 minutes - 30 points, every 2 mins)
  const hour1: TelemetryDataPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const t = new Date(now - i * 2 * 60 * 1000);
    let ppm = 115 + Math.sin(i * 0.3) * 25 + (Math.random() * 10 - 5);
    // Minor warning bump ~40 mins ago
    if (i >= 18 && i <= 22) {
      ppm += 180; // reaches ~320 Warning
    }
    const temp = 23.8 + (30 - i) * 0.03 + (Math.random() * 0.4 - 0.2);
    const humidity = 49.0 - (30 - i) * 0.04;

    hour1.push({
      timestamp: t.toISOString(),
      timeLabel: t.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' }),
      ppm: Math.round(ppm),
      temperature: parseFloat(temp.toFixed(1)),
      humidity: parseFloat(humidity.toFixed(1)),
      valveStatus: ppm > 650 ? 'CLOSED' : 'OPEN',
    });
  }

  return { live1m, min5, min15, hour1 };
}

// Download Incident Logs as formatted CSV
export function exportIncidentsToCSV(incidents: IncidentEvent[]) {
  const headers = [
    'Incident ID',
    'Timestamp (UTC)',
    'Location',
    'Hazard Level',
    'Peak PPM',
    'Valve Response',
    'Duration (Seconds)',
    'Acknowledged',
    'Acknowledged At',
    'Acknowledged By',
  ];

  const rows = incidents.map((inc) => [
    `"${inc.id}"`,
    `"${inc.timestamp}"`,
    `"${inc.location}"`,
    `"${inc.hazardLevel}"`,
    inc.ppmPeak,
    `"${inc.valveResponse}"`,
    inc.durationSeconds,
    inc.acknowledged ? 'YES' : 'NO',
    `"${inc.acknowledgedAt || 'N/A'}"`,
    `"${inc.acknowledgedBy || 'Unacknowledged'}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `ESP32_Gas_Incident_Audit_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Download Continuous Telemetry Time-Series Buffer as CSV
export function exportTelemetryHistoryToCSV(history: TelemetryDataPoint[]) {
  const headers = [
    'Timestamp (ISO)',
    'Time Label',
    'Gas Concentration (PPM)',
    'Hazard Status',
    'Valve State',
    'Ambient Temp (C)',
    'Humidity (%)',
  ];

  const rows = history.map((pt) => [
    `"${pt.timestamp}"`,
    `"${pt.timeLabel}"`,
    pt.ppm,
    `"${pt.ppm >= 650 ? 'CRITICAL' : pt.ppm >= 250 ? 'WARNING' : 'SAFE'}"`,
    `"${pt.valveStatus}"`,
    pt.temperature,
    pt.humidity,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('href', url);
  link.setAttribute('download', `ESP32_Gas_Telemetry_History_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
