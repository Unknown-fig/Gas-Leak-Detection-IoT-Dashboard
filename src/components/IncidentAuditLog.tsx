import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Filter,
  Check,
  Clock,
  MapPin,
  Search,
  X,
  FileCheck2,
} from 'lucide-react';
import { useIoT } from '@/context/IoTContext';
import { exportIncidentsToCSV } from '@/utils/mockData';
import type { GasHazardLevel } from '@/types/iot';
import { cn } from '@/lib/utils';

export const IncidentAuditLog: React.FC = () => {
  const { incidents, acknowledgeIncident, device, gasReading, valve } = useIoT();
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredIncidents = incidents.filter((item) => {
    const matchesLevel = filterLevel === 'ALL' || item.hazardLevel === filterLevel;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.id.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      (item.acknowledgedBy && item.acknowledgedBy.toLowerCase().includes(q));

    return matchesLevel && matchesSearch;
  });

  const handleExportCSV = () => {
    exportIncidentsToCSV(filteredIncidents);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const getHazardBadge = (level: GasHazardLevel) => {
    switch (level) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#0A0A0A] text-white border border-[#0A0A0A] font-mono">
            <ShieldAlert className="w-3 h-3" />
            CRITICAL
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-[#F3F2EE] text-[#0A0A0A] border border-[#0A0A0A] font-mono">
            <AlertTriangle className="w-3 h-3" />
            WARNING
          </span>
        );
      case 'SAFE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#F8F7F4] text-neutral-700 border border-[#E5E3DD] font-mono">
            <CheckCircle className="w-3 h-3" />
            SAFE
          </span>
        );
    }
  };

  const getValveBadge = (response: string) => {
    switch (response) {
      case 'TRIPPED_CUTOFF':
        return (
          <span className="inline-block whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#F3F2EE] text-[#0A0A0A] border border-[#0A0A0A]">
            TRIPPED (Cutoff)
          </span>
        );
      case 'MAINTAINED_OPEN':
        return (
          <span className="inline-block whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#F8F7F4] text-neutral-700 border border-[#E5E3DD]">
            MAINTAINED OPEN
          </span>
        );
      case 'MANUAL_OVERRIDE':
        return (
          <span className="inline-block whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#F3F2EE] text-[#0A0A0A] border border-[#D8D5CE]">
            MANUAL OVERRIDE
          </span>
        );
      default:
        return (
          <span className="inline-block whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-mono text-neutral-500 bg-[#F8F7F4] border border-[#E5E3DD]">
            STANDBY
          </span>
        );
    }
  };

  return (
    <div className="scada-panel rounded-xl p-5 border border-[#E5E3DD] bg-white">
      
      {/* Official Print Header */}
      <div className="hidden print:block pb-6 mb-6 border-b-2 border-black text-black">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">
              INDUSTRIAL GAS SENTINEL • SAFETY &amp; INCIDENT AUDIT REPORT
            </h1>
            <p className="text-xs text-neutral-600 mt-1">
              Standard: SIL-2 (IEC 61508) • NFPA 54 Fuel Gas Code • OSHA 1910.119
            </p>
          </div>
          <div className="text-right font-mono text-xs">
            <span className="font-bold block">FACILITY INSPECTION RECORD</span>
            <span>Inspection Log</span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 mt-4 pt-3 border-t border-neutral-300 text-xs font-mono">
          <div>
            <span className="text-neutral-500 block">Hardware Node:</span>
            <strong>{device.deviceId}</strong>
          </div>
          <div>
            <span className="text-neutral-500 block">Monitored Location:</span>
            <strong>{device.location}</strong>
          </div>
          <div>
            <span className="text-neutral-500 block">Current Reading:</span>
            <strong>{gasReading.ppm} PPM ({gasReading.hazardLevel})</strong>
          </div>
          <div>
            <span className="text-neutral-500 block">Solenoid State:</span>
            <strong>{valve.status} ({valve.pressureLinePsi} PSI)</strong>
          </div>
        </div>
      </div>

      {/* Table Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#E5E3DD] no-print">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-[#F8F7F4] border border-[#E5E3DD] text-[#0A0A0A]">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-mono font-bold text-[#0A0A0A] text-sm sm:text-base flex items-center gap-2">
              INCIDENT AUDIT &amp; COMPLIANCE LOG
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#F3F2EE] border border-[#E5E3DD] text-neutral-700">
                {filteredIncidents.length} / {incidents.length}
              </span>
            </h3>
            <p className="text-[11px] font-mono text-neutral-500">
              Timestamped safety events and autonomous mitigation actions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, location..."
              className="bg-[#F8F7F4] border border-[#E5E3DD] text-[#0A0A0A] placeholder-neutral-400 text-xs rounded-lg pl-8 pr-7 py-1.5 focus:outline-none focus:border-[#0A0A0A] transition-colors w-44 sm:w-52 font-mono"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#0A0A0A]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Severity Filter Pills */}
          <div className="flex items-center gap-1 p-1 bg-[#F8F7F4] border border-[#E5E3DD] rounded-lg text-xs font-mono">
            <Filter className="w-3.5 h-3.5 text-neutral-500 ml-1.5" />
            {(['ALL', 'CRITICAL', 'WARNING', 'SAFE'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setFilterLevel(lvl)}
                className={cn(
                  "px-2.5 py-1 rounded transition-colors",
                  filterLevel === lvl
                    ? "bg-[#0A0A0A] text-white font-bold"
                    : "text-neutral-600 hover:text-[#0A0A0A]"
                )}
              >
                {lvl}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A0A0A] hover:bg-neutral-800 text-white font-mono font-bold text-xs border border-[#0A0A0A] transition-colors"
            title="Download CSV compliance log"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F3F2EE] text-[#0A0A0A] font-mono font-medium text-xs border border-[#D8D5CE] transition-colors print-include"
            title="Generate printable inspection report or PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E3DD]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#F8F7F4] border-b border-[#E5E3DD] text-neutral-500 font-mono uppercase tracking-wider text-[11px]">
              <th className="py-2.5 px-3">Event &amp; Timestamp</th>
              <th className="py-2.5 px-3">Location</th>
              <th className="py-2.5 px-3 text-center">Peak PPM</th>
              <th className="py-2.5 px-3">Hazard Level</th>
              <th className="py-2.5 px-3">Valve Action</th>
              <th className="py-2.5 px-3 text-center">User Ack</th>
              <th className="py-2.5 px-3 text-right no-print">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E3DD] font-mono">
            {filteredIncidents.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-neutral-500">
                  No incident logs found matching &ldquo;{searchQuery || filterLevel}&rdquo;.
                </td>
              </tr>
            ) : (
              filteredIncidents.map((incident) => {
                const date = new Date(incident.timestamp);
                const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                const formattedDate = date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

                return (
                  <tr
                    key={incident.id}
                    className="hover:bg-[#F8F7F4] transition-colors"
                  >
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-bold text-[#0A0A0A] flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3 h-3 text-neutral-400" />
                        {formattedTime}
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">
                        {formattedDate} • <span className="text-neutral-700">{incident.id}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-neutral-700 font-sans">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{incident.location}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center tabular-nums whitespace-nowrap">
                      <span className={cn(
                        "font-bold text-sm",
                        incident.ppmPeak >= 650 ? "text-[#0A0A0A] underline" : "text-[#0A0A0A]"
                      )}>
                        {incident.ppmPeak}
                      </span>
                      <span className="text-[10px] text-neutral-500 ml-1">PPM</span>
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getHazardBadge(incident.hazardLevel)}
                    </td>

                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getValveBadge(incident.valveResponse)}
                    </td>

                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      {incident.acknowledged ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#F8F7F4] text-neutral-700 border border-[#E5E3DD]"
                          title={`Acknowledged by: ${incident.acknowledgedBy || 'Operator'}`}
                        >
                          <Check className="w-3 h-3" />
                          Ack
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#0A0A0A] text-white border border-[#0A0A0A]">
                          Pending
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right no-print whitespace-nowrap">
                      {!incident.acknowledged ? (
                        <button
                          onClick={() => acknowledgeIncident(incident.id)}
                          className="px-2.5 py-1 rounded bg-[#0A0A0A] hover:bg-neutral-800 text-white font-bold text-[11px] transition-colors"
                        >
                          Acknowledge
                        </button>
                      ) : (
                        <span className="text-[10px] text-neutral-500 flex items-center justify-end gap-1">
                          <FileCheck2 className="w-3 h-3 text-neutral-500" /> Verified
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Print Signature Block */}
      <div className="hidden print:grid grid-cols-2 gap-8 pt-8 mt-8 border-t-2 border-neutral-300 text-black text-xs">
        <div>
          <span className="block font-bold uppercase mb-6">Certified Safety Officer Verification:</span>
          <div className="border-b border-neutral-400 h-6 mb-1"></div>
          <div className="flex justify-between font-mono text-[10px] text-neutral-600">
            <span>Signature &amp; Employee ID</span>
            <span>Date: ____________________</span>
          </div>
        </div>

        <div>
          <span className="block font-bold uppercase mb-6">Operations Shift Supervisor Sign-off:</span>
          <div className="border-b border-neutral-400 h-6 mb-1"></div>
          <div className="flex justify-between font-mono text-[10px] text-neutral-600">
            <span>Signature &amp; Authorization Stamp</span>
            <span>Date: ____________________</span>
          </div>
        </div>
      </div>

    </div>
  );
};
