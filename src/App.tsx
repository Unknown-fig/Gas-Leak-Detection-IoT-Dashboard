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
  const { gasReading, device } = useIoT();
  const isCritical = gasReading.hazardLevel === 'CRITICAL';

  return (
    <div className={cn(
      "min-h-screen bg-[#F8F7F4] text-[#0A0A0A] flex flex-col font-sans transition-colors duration-200",
      isCritical && "border-t-4 border-[#0A0A0A]"
    )}>
      {/* 1. Critical Alarm Banner */}
      <CriticalAlertBanner />

      {/* 2. Top Header & Hardware Health Bar */}
      <Header />

      {/* 3. Main Dashboard Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        
        {/* Top Split Row: Gas Hero Radial Gauge & Solenoid Valve Actuator Card */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7">
            <GasHeroWidget />
          </div>
          <div className="lg:col-span-5">
            <ValveControlCard />
          </div>
        </section>

        {/* High-Density Hardware Bus Telemetry Strip */}
        <section>
          <EnvironmentalCards />
        </section>

        {/* Real-Time Telemetry Trend Graph */}
        <section>
          <TelemetryChart />
        </section>

        {/* Incident Audit Log Table */}
        <section>
          <IncidentAuditLog />
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E3DD] bg-[#F8F7F4] py-4 text-xs text-neutral-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#0A0A0A]"></span>
            <span className="text-[#0A0A0A] font-medium">{device.deviceId} • Industrial Safety Integrity Level (SIL-2)</span>
          </div>
          <div className="text-neutral-500">
            MQTT v5 TLS 1.3 • {device.firmwareVersion}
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
