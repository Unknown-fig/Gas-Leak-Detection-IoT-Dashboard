import React from 'react';
import { IoTProvider, useIoT } from '@/context/IoTContext';
import { Header } from '@/components/Header';
import { CriticalAlertBanner } from '@/components/CriticalAlertBanner';
import { GasHeroWidget } from '@/components/GasHeroWidget';
import { ValveControlCard } from '@/components/ValveControlCard';
import { EnvironmentalCards } from '@/components/EnvironmentalCards';
import { TelemetryChart } from '@/components/TelemetryChart';
import { IncidentAuditLog } from '@/components/IncidentAuditLog';
import { SecurityPinModal } from '@/components/SecurityPinModal';
import { HardwareSimulatorPanel } from '@/components/HardwareSimulatorPanel';
import { DiagnosticsModal } from '@/components/DiagnosticsModal';
import { cn } from '@/lib/utils';

const DashboardContent: React.FC = () => {
  const { gasReading } = useIoT();
  const isCritical = gasReading.hazardLevel === 'CRITICAL';

  return (
    <div className={cn(
      "min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors duration-500",
      isCritical && "border-t-4 border-rose-500"
    )}>
      {/* 1. Critical Alarm Banner */}
      <CriticalAlertBanner />

      {/* 2. Top Header & Hardware Health Bar */}
      <Header />

      {/* 3. Main Dashboard Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Top Split Row: Gas Hero Radial Gauge & Solenoid Valve Actuator Card */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <GasHeroWidget />
          </div>
          <div className="lg:col-span-5">
            <ValveControlCard />
          </div>
        </section>

        {/* Environmental Telemetry (DHT22 Temp, Humidity, Rs/Ro Ratio, HVAC Exhaust Fan) */}
        <section>
          <EnvironmentalCards />
        </section>

        {/* Real-Time Telemetry Trend Graph (recharts dual-axis with 650 PPM cutoff threshold) */}
        <section>
          <TelemetryChart />
        </section>

        {/* Incident Audit Log Table with CSV Export */}
        <section>
          <IncidentAuditLog />
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>ESP32 Hardware Node #01 • Industrial Safety Integrity Level (SIL-2 Rated Protocol)</span>
          </div>
          <div className="font-mono text-slate-400">
            MQTT v5 TLS 1.3 • AES-256 Payload • Firmware v2.4.1-ota
          </div>
        </div>
      </footer>

      {/* 4. Modals & Collapsible Overlays */}
      <SecurityPinModal />
      <DiagnosticsModal />
      <HardwareSimulatorPanel />
    </div>
  );
};

export default function App() {
  return (
    <IoTProvider>
      <DashboardContent />
    </IoTProvider>
  );
}
